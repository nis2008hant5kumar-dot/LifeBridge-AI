import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import multer from 'multer';
import { ZodError } from 'zod';
import { UploadValidationError, getMaxUploadBytes } from '../services/extraction.service.js';
import { GeminiServiceError } from '../services/gemini.service.js';

declare global {
  namespace Express {
    interface Request {
      requestId?: string;
    }
  }
}

export function attachRequestId(req: Request, res: Response, next: NextFunction): void {
  const id = crypto.randomUUID();
  req.requestId = id;
  res.setHeader('X-Request-Id', id);
  next();
}

export function createSecurityHeadersMiddleware() {
  const isProd = process.env.NODE_ENV === 'production';
  const configuredAncestors = process.env.FRAME_ANCESTORS
    ?.split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const frameAncestors =
    configuredAncestors && configuredAncestors.length > 0
      ? configuredAncestors
      : [
          "'self'",
          'https://aistudio.google.com',
          'https://*.google.com',
          'https://*.googleusercontent.com',
          'https://*.run.app',
        ];

  return helmet({
    // Do not set X-Frame-Options so AI Studio preview iframe works cleanly
    frameguard: false,
    crossOriginEmbedderPolicy: false,
    crossOriginOpenerPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    hsts: isProd ? { maxAge: 31536000, includeSubDomains: true } : false,
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: isProd
          ? ["'self'", "'unsafe-inline'", 'https://apis.google.com']
          : ["'self'", "'unsafe-inline'", "'unsafe-eval'", 'https://apis.google.com'],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        imgSrc: ["'self'", 'data:', 'blob:', 'https://lh3.googleusercontent.com'],
        connectSrc: isProd
          ? [
              "'self'",
              'https://identitytoolkit.googleapis.com',
              'https://securetoken.googleapis.com',
              'https://www.googleapis.com',
              'https://firestore.googleapis.com',
              'https://apis.google.com',
              'wss://*.firebaseio.com',
            ]
          : [
              "'self'",
              'ws:',
              'wss:',
              'https://identitytoolkit.googleapis.com',
              'https://securetoken.googleapis.com',
              'https://www.googleapis.com',
              'https://firestore.googleapis.com',
              'https://apis.google.com',
              'wss://*.firebaseio.com',
            ],
        frameSrc: ["'self'", 'https://*.firebaseapp.com', 'https://accounts.google.com'],
        frameAncestors,
        upgradeInsecureRequests: isProd ? [] : null,
      },
    },
  });
}

export function createCorsMiddleware() {
  return (req: Request, res: Response, next: NextFunction): void => {
    const origin = req.headers.origin;
    if (!origin) {
      next();
      return;
    }

    const appUrl = process.env.APP_URL?.trim();
    const rawHost = req.headers['x-forwarded-host'] || req.headers.host;
    const forwardedHost = Array.isArray(rawHost)
      ? rawHost[0]
      : typeof rawHost === 'string'
      ? rawHost.split(',')[0].trim()
      : '';

    const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    let isAllowed = false;

    try {
      const originUrl = new URL(origin);
      if (forwardedHost && originUrl.host === forwardedHost) {
        isAllowed = true;
      } else if (allowedOrigins.includes(originUrl.origin)) {
        isAllowed = true;
      } else if (appUrl && appUrl !== 'MY_APP_URL') {
        const configured = new URL(appUrl);
        if (originUrl.origin === configured.origin) {
          isAllowed = true;
        }
      }

      const vercelHosts = [
        process.env.VERCEL_URL?.trim(),
        process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim(),
      ].filter((h): h is string => Boolean(h));

      // Allow Google AI Studio preview origins (.run.app / aistudio.google.com), Vercel hosts, and localhost in dev
      if (!isAllowed) {
        if (originUrl.protocol === 'https:' && vercelHosts.includes(originUrl.host)) {
          isAllowed = true;
        } else if (
          originUrl.protocol === 'https:' &&
          (originUrl.hostname.endsWith('.run.app') || originUrl.hostname === 'aistudio.google.com')
        ) {
          isAllowed = true;
        } else if (
          process.env.NODE_ENV !== 'production' &&
          (originUrl.hostname === 'localhost' || originUrl.hostname === '127.0.0.1')
        ) {
          isAllowed = true;
        }
      }
    } catch {
      isAllowed = false;
    }

    if (isAllowed) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, PUT, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
      }
      next();
      return;
    }

    res.status(403).json({
      error: 'Cross-origin request denied by server CORS policy.',
      code: 'CORS_FORBIDDEN',
      requestId: req.requestId || 'unknown',
    });
  };
}

function getClientIpKey(req: Request): string {
  const directIp = typeof req.ip === 'string' ? req.ip.trim() : '';
  if (directIp) return directIp;

  const xff = req.headers['x-forwarded-for'];
  const firstForwarded = Array.isArray(xff)
    ? xff[0]
    : typeof xff === 'string'
    ? xff.split(',')[0]
    : '';
  if (firstForwarded && firstForwarded.trim()) {
    return firstForwarded.trim();
  }

  const forwardedHeader = req.headers.forwarded;
  if (typeof forwardedHeader === 'string') {
    const match = /for="?\[?([^;,"\]]+)/i.exec(forwardedHeader);
    if (match?.[1]) return match[1].trim();
  }

  return req.socket?.remoteAddress || 'anonymous';
}

export function createApiRateLimiter() {
  return rateLimit({
    windowMs: 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: getClientIpKey,
    validate: false,
    handler: (req, res) => {
      res.status(429).json({
        error: 'Too many requests. Please wait a minute before submitting another request.',
        code: 'RATE_LIMITED',
        requestId: req.requestId || 'unknown',
      });
    },
  });
}

export function createAuthAccountRateLimiter() {
  return rateLimit({
    windowMs: 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: getClientIpKey,
    validate: false,
    handler: (req, res) => {
      res.status(429).json({
        error: 'Too many account requests. Please wait briefly before trying again.',
        code: 'AUTH_RATE_LIMITED',
        requestId: req.requestId || 'unknown',
      });
    },
  });
}

export const apiRateLimiter = createApiRateLimiter();
export const authAccountRateLimiter = createAuthAccountRateLimiter();

export const memoryUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: getMaxUploadBytes(),
    files: 1,
  },
});

function logStructuredApiError(params: {
  requestId: string;
  req: Request;
  category: string;
  statusCode: number;
  code: string;
  rawMessage?: string;
}): void {
  const safeMessage = (params.rawMessage || '')
    .replace(/AIza[0-9A-Za-z_-]{10,}|AQ\.[0-9A-Za-z_-]{10,}|Bearer\s+\S+/gi, '[REDACTED]')
    .slice(0, 400);
  console.error('[LifeBridge API Error]', {
    requestId: params.requestId,
    method: params.req.method,
    path: params.req.path,
    category: params.category,
    statusCode: params.statusCode,
    code: params.code,
    ...(safeMessage ? { message: safeMessage } : {}),
  });
}

export function apiErrorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  const requestId = req.requestId || 'unknown';

  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      logStructuredApiError({
        requestId,
        req,
        category: 'upload_validation',
        statusCode: 413,
        code: 'FILE_TOO_LARGE',
      });
      res.status(413).json({
        error: `Uploaded file exceeds the maximum allowed limit of ${Math.round(
          getMaxUploadBytes() / (1024 * 1024),
        )} MB.`,
        code: 'FILE_TOO_LARGE',
        requestId,
      });
      return;
    }
    logStructuredApiError({
      requestId,
      req,
      category: 'upload_validation',
      statusCode: 400,
      code: 'UPLOAD_ERROR',
      rawMessage: err.code,
    });
    res.status(400).json({
      error: 'Invalid file upload request.',
      code: 'UPLOAD_ERROR',
      requestId,
    });
    return;
  }

  if (err instanceof UploadValidationError) {
    logStructuredApiError({
      requestId,
      req,
      category: 'upload_validation',
      statusCode: err.statusCode,
      code: err.code,
    });
    res.status(err.statusCode).json({
      error: err.message,
      code: err.code,
      requestId,
    });
    return;
  }

  if (
    err instanceof SyntaxError &&
    ((err as { status?: unknown }).status === 400 ||
      (err as { type?: unknown }).type === 'entity.parse.failed')
  ) {
    logStructuredApiError({
      requestId,
      req,
      category: 'request_parsing',
      statusCode: 400,
      code: 'INVALID_JSON',
    });
    res.status(400).json({
      error: 'Invalid JSON request body.',
      code: 'INVALID_JSON',
      requestId,
    });
    return;
  }

  if (err instanceof ZodError) {
    logStructuredApiError({
      requestId,
      req,
      category: 'request_validation',
      statusCode: 400,
      code: 'INVALID_INPUT',
      rawMessage: err.issues[0]?.message,
    });
    res.status(400).json({
      error: err.issues[0]?.message || 'Request validation failed.',
      code: 'INVALID_INPUT',
      requestId,
    });
    return;
  }

  if (err instanceof GeminiServiceError) {
    logStructuredApiError({
      requestId,
      req,
      category: 'gemini_service',
      statusCode: err.statusCode,
      code: err.code,
      rawMessage: err.message,
    });
    res.status(err.statusCode).json({
      error: err.message,
      code: err.code,
      requestId,
    });
    return;
  }

  logStructuredApiError({
    requestId,
    req,
    category: 'unhandled_server_error',
    statusCode: 500,
    code: 'INTERNAL_SERVER_ERROR',
    rawMessage: err instanceof Error ? `${err.name}: ${err.message}` : String(err),
  });

  // Never leak stack traces, internal errors, or user input in production responses
  res.status(500).json({
    error: 'An unexpected server error occurred while processing your request.',
    code: 'INTERNAL_SERVER_ERROR',
    requestId,
  });
}

import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type express from 'express';
import { createApiApp } from './app.js';

// Disable Vercel's default body parser so Express json/urlencoded and Multer multipart streams work identically
export const config = {
  api: {
    bodyParser: false,
  },
};

let cachedApp: express.Express | null = null;

function getApiApp(): express.Express {
  if (!cachedApp) {
    cachedApp = createApiApp();
  }
  return cachedApp;
}

function redactDiagnosticText(value: string): string {
  return value.replace(/AIza[0-9A-Za-z_-]{10,}|AQ\.[0-9A-Za-z_-]{10,}|Bearer\s+\S+/gi, '[REDACTED]');
}

function normalizeVercelRewrittenUrl(req: IncomingMessage): void {
  const rawUrl = req.url || '/';
  let parsed: URL;
  try {
    parsed = new URL(rawUrl, 'http://localhost');
  } catch {
    return;
  }

  const routeParam = parsed.searchParams.get('__route');
  if (routeParam !== null && (parsed.pathname === '/api/index' || parsed.pathname === '/api/index.mjs')) {
    parsed.searchParams.delete('__route');
    const cleanRoute = routeParam.replace(/^\/+/, '');
    const remainingSearch = parsed.searchParams.toString();
    req.url = `/api/${cleanRoute}${remainingSearch ? `?${remainingSearch}` : ''}`;
  }
}

function sendFallbackJsonError(
  res: ServerResponse,
  statusCode: number,
  error: string,
  code: string,
  requestId: string,
): void {
  if (res.writableEnded || res.headersSent) {
    if (!res.writableEnded) {
      res.end();
    }
    return;
  }
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-Request-Id', requestId);
  res.end(
    JSON.stringify({
      error,
      code,
      requestId,
    }),
  );
}

export default function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const requestId =
    (typeof req.headers['x-request-id'] === 'string' && req.headers['x-request-id']) ||
    crypto.randomUUID();

  normalizeVercelRewrittenUrl(req);

  let app: express.Express;
  try {
    app = getApiApp();
  } catch (initError) {
    const safeMsg =
      initError instanceof Error ? redactDiagnosticText(initError.message) : 'Unknown initialization error';
    console.error('[LifeBridge Vercel Init Error]', {
      requestId,
      category: 'vercel_app_init',
      message: safeMsg,
    });
    sendFallbackJsonError(
      res,
      500,
      'Server initialization failed. Please check deployment configuration and try again.',
      'SERVER_INIT_ERROR',
      requestId,
    );
    return Promise.resolve();
  }

  return new Promise<void>((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      res.off('finish', finish);
      res.off('close', finish);
      resolve();
    };

    res.once('finish', finish);
    res.once('close', finish);

    try {
      const dispatch = app as unknown as (
        req: IncomingMessage,
        res: ServerResponse,
        next: (err?: unknown) => void,
      ) => void;

      dispatch(req, res, (err?: unknown) => {
        if (err) {
          const safeMsg =
            err instanceof Error ? redactDiagnosticText(err.message) : redactDiagnosticText(String(err));
          console.error('[LifeBridge Vercel Dispatch Error]', {
            requestId,
            category: 'vercel_dispatch',
            url: req.url,
            message: safeMsg,
          });
          sendFallbackJsonError(
            res,
            500,
            'An unexpected server error occurred while processing your request.',
            'INTERNAL_SERVER_ERROR',
            requestId,
          );
        } else if (!res.writableEnded) {
          sendFallbackJsonError(res, 404, 'API endpoint not found.', 'NOT_FOUND', requestId);
        }
        finish();
      });
    } catch (syncError) {
      const safeMsg =
        syncError instanceof Error
          ? redactDiagnosticText(syncError.message)
          : redactDiagnosticText(String(syncError));
      console.error('[LifeBridge Vercel Sync Error]', {
        requestId,
        category: 'vercel_sync',
        url: req.url,
        message: safeMsg,
      });
      sendFallbackJsonError(
        res,
        500,
        'An unexpected server error occurred while processing your request.',
        'INTERNAL_SERVER_ERROR',
        requestId,
      );
      finish();
    }
  });
}

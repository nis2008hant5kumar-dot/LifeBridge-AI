import type { NextFunction, Request, Response } from 'express';
import {
  getFirebaseProjectId,
  verifyFirebaseIdToken,
  type VerifiedTokenIdentity,
} from '../lib/firebaseAdmin.js';

declare global {
  namespace Express {
    interface Request {
      authUser?: VerifiedTokenIdentity;
    }
  }
}

export async function requireFirebaseAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const requestId = req.requestId || 'unknown';
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      error: 'Authentication is required. Please sign in to continue.',
      code: 'AUTH_REQUIRED',
      requestId,
    });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token || token.length > 8192) {
    res.status(401).json({
      error: 'Missing or invalid authentication token.',
      code: 'AUTH_INVALID_TOKEN',
      requestId,
    });
    return;
  }

  if (!getFirebaseProjectId()) {
    res.status(503).json({
      error: 'Server authentication is not configured.',
      code: 'AUTH_NOT_CONFIGURED',
      requestId,
    });
    return;
  }

  try {
    const verified = await verifyFirebaseIdToken(token);
    req.authUser = verified;
    next();
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    const isExpired = code === 'auth/id-token-expired' || /expired/i.test(String(err));
    res.status(401).json({
      error: isExpired
        ? 'Your session has expired. Please refresh or sign in again.'
        : 'Invalid authentication token. Please sign in again.',
      code: isExpired ? 'AUTH_TOKEN_EXPIRED' : 'AUTH_INVALID_TOKEN',
      requestId,
    });
  }
}

export function requireVerifiedEmail(req: Request, res: Response, next: NextFunction): void {
  const requestId = req.requestId || 'unknown';
  if (!req.authUser) {
    res.status(401).json({
      error: 'Authentication is required.',
      code: 'AUTH_REQUIRED',
      requestId,
    });
    return;
  }

  if (!req.authUser.emailVerified) {
    res.status(403).json({
      error: 'Please verify your email address before accessing this resource.',
      code: 'EMAIL_NOT_VERIFIED',
      requestId,
    });
    return;
  }

  next();
}

import express from 'express';
import {
  apiErrorHandler,
  attachRequestId,
  createApiRateLimiter,
  createAuthAccountRateLimiter,
  createCorsMiddleware,
  createSecurityHeadersMiddleware,
} from './middleware/security.js';
import { accountRouter } from './routes/account.routes.js';
import { analyzeRouter } from './routes/analyze.routes.js';
import { healthRouter } from './routes/health.routes.js';

export function createApiApp(): express.Express {
  const app = express();

  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(attachRequestId);
  app.use(createSecurityHeadersMiddleware());
  app.use('/api', createCorsMiddleware());

  app.use((req, res, next) => {
    const reqWithBody = req as express.Request & { _body?: boolean; body?: unknown };
    if (reqWithBody._body || reqWithBody.body === undefined || !req.readableEnded) {
      next();
      return;
    }

    const contentType = (req.headers['content-type'] || '').toLowerCase();
    if (contentType.includes('application/json')) {
      if (typeof reqWithBody.body === 'string') {
        try {
          reqWithBody.body = reqWithBody.body ? JSON.parse(reqWithBody.body) : {};
        } catch {
          res.status(400).json({
            error: 'Invalid JSON request body.',
            code: 'INVALID_JSON',
            requestId: req.requestId || 'unknown',
          });
          return;
        }
      } else if (Buffer.isBuffer(reqWithBody.body)) {
        try {
          const text = reqWithBody.body.toString('utf8');
          reqWithBody.body = text ? JSON.parse(text) : {};
        } catch {
          res.status(400).json({
            error: 'Invalid JSON request body.',
            code: 'INVALID_JSON',
            requestId: req.requestId || 'unknown',
          });
          return;
        }
      }
      reqWithBody._body = true;
    }
    next();
  });

  app.use(express.json({ limit: '512kb' }));
  app.use(express.urlencoded({ extended: false, limit: '256kb' }));

  app.use('/api', healthRouter);
  app.use(['/api/account', '/api/reports'], createAuthAccountRateLimiter());
  app.use(['/api/analyze', '/api/verify', '/api/translate'], createApiRateLimiter());
  app.use('/api', accountRouter);
  app.use('/api', analyzeRouter);

  app.use('/api', (req, res) => {
    res.status(404).json({
      error: 'API endpoint not found.',
      code: 'NOT_FOUND',
      requestId: req.requestId || 'unknown',
    });
  });

  app.use(apiErrorHandler);

  return app;
}

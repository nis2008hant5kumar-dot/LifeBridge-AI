import express from 'express';
import {
  apiErrorHandler,
  apiRateLimiter,
  attachRequestId,
  authAccountRateLimiter,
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

  app.use(express.json({ limit: '512kb' }));
  app.use(express.urlencoded({ extended: false, limit: '256kb' }));

  app.use('/api', healthRouter);
  app.use('/api', authAccountRateLimiter, accountRouter);
  app.use('/api', apiRateLimiter, analyzeRouter);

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

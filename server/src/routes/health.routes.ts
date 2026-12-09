import { Router } from 'express';
import { getConfiguredModel } from '../services/gemini.service.js';

export const healthRouter = Router();

healthRouter.get('/health', (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const modelConfigured = Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY');

  res.status(200).json({
    status: 'ok',
    service: 'lifebridge-ai',
    model: getConfiguredModel(),
    modelConfigured,
    externalVerificationAvailable: process.env.ENABLE_EXTERNAL_VERIFICATION === 'true',
    timestamp: new Date().toISOString(),
    requestId: req.requestId || 'unknown',
  });
});

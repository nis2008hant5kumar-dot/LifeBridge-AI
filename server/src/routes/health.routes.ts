import { Router } from 'express';
import { getConfiguredModel } from '../services/gemini.service.js';

export const healthRouter = Router();

function cleanEnvValue(value: string | undefined, placeholders: string[]): string {
  const trimmed = (value || '').trim();
  if (!trimmed || placeholders.includes(trimmed)) {
    return '';
  }
  return trimmed;
}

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

// Returns only public Firebase Web SDK identifiers (never GEMINI_API_KEY or private credentials)
// so Cloud Run / Docker deployments using runtime env vars work without rebuilding dist/.
healthRouter.get('/auth/config', (req, res) => {
  const config = {
    apiKey: cleanEnvValue(process.env.VITE_FIREBASE_API_KEY, ['MY_FIREBASE_API_KEY']),
    authDomain: cleanEnvValue(process.env.VITE_FIREBASE_AUTH_DOMAIN, [
      'MY_FIREBASE_PROJECT_ID.firebaseapp.com',
    ]),
    projectId: cleanEnvValue(process.env.VITE_FIREBASE_PROJECT_ID || process.env.FIREBASE_PROJECT_ID, [
      'MY_FIREBASE_PROJECT_ID',
    ]),
    storageBucket: cleanEnvValue(process.env.VITE_FIREBASE_STORAGE_BUCKET, [
      'MY_FIREBASE_PROJECT_ID.firebasestorage.app',
    ]),
    messagingSenderId: cleanEnvValue(process.env.VITE_FIREBASE_MESSAGING_SENDER_ID, [
      'MY_FIREBASE_MESSAGING_SENDER_ID',
    ]),
    appId: cleanEnvValue(process.env.VITE_FIREBASE_APP_ID, ['MY_FIREBASE_APP_ID']),
    databaseId: cleanEnvValue(process.env.VITE_FIREBASE_DATABASE_ID, []),
  };

  const missingKeys: string[] = [];
  if (!config.apiKey) missingKeys.push('VITE_FIREBASE_API_KEY');
  if (!config.authDomain) missingKeys.push('VITE_FIREBASE_AUTH_DOMAIN');
  if (!config.projectId) missingKeys.push('VITE_FIREBASE_PROJECT_ID');
  if (!config.storageBucket) missingKeys.push('VITE_FIREBASE_STORAGE_BUCKET');
  if (!config.messagingSenderId) missingKeys.push('VITE_FIREBASE_MESSAGING_SENDER_ID');
  if (!config.appId) missingKeys.push('VITE_FIREBASE_APP_ID');

  res.status(200).json({
    configured: missingKeys.length === 0,
    missingKeys,
    config,
    requestId: req.requestId || 'unknown',
  });
});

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
// so Cloud Run / Vercel / Shared Preview deployments work seamlessly with env var overrides.
healthRouter.get('/auth/config', (req, res) => {
  const config = {
    apiKey:
      cleanEnvValue(process.env.VITE_FIREBASE_API_KEY, [
        'MY_FIREBASE_API_KEY',
        'YOUR_FIREBASE_WEB_API_KEY',
      ]) || 'AIzaSyCIappbYe_835nIlY-oZLrlKsnQVjpt94Q',
    authDomain:
      cleanEnvValue(process.env.VITE_FIREBASE_AUTH_DOMAIN, [
        'MY_FIREBASE_PROJECT_ID.firebaseapp.com',
      ]) || 'lifebridge-ai-27945.firebaseapp.com',
    projectId:
      cleanEnvValue(process.env.VITE_FIREBASE_PROJECT_ID || process.env.FIREBASE_PROJECT_ID, [
        'MY_FIREBASE_PROJECT_ID',
      ]) || 'lifebridge-ai-27945',
    storageBucket:
      cleanEnvValue(process.env.VITE_FIREBASE_STORAGE_BUCKET, [
        'MY_FIREBASE_PROJECT_ID.firebasestorage.app',
      ]) || 'lifebridge-ai-27945.firebasestorage.app',
    messagingSenderId:
      cleanEnvValue(process.env.VITE_FIREBASE_MESSAGING_SENDER_ID, [
        'MY_FIREBASE_MESSAGING_SENDER_ID',
      ]) || '435156544047',
    appId:
      cleanEnvValue(process.env.VITE_FIREBASE_APP_ID, ['MY_FIREBASE_APP_ID']) ||
      '1:435156544047:web:79cc36e75581972bc7b4da',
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

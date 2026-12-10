import { getApps } from 'firebase/app';
import { describe, expect, it } from 'vitest';
import {
  getFirebaseApp,
  getFirebaseAuth,
  getMissingEnvKeys,
  getMissingFirebaseEnvVars,
  initializeFirebaseWithConfig,
  isFirebaseReady,
} from '../src/lib/firebase.js';

describe('Firebase Web SDK configuration and singleton initialization', () => {
  it('detects missing or placeholder VITE_FIREBASE_* keys accurately', () => {
    const missing = getMissingFirebaseEnvVars({
      apiKey: '',
      authDomain: 'lifebridge-ai-27945.firebaseapp.com',
      projectId: '',
      storageBucket: 'lifebridge-ai-27945.firebasestorage.app',
      messagingSenderId: '',
      appId: '',
    });

    expect(missing).toEqual([
      'VITE_FIREBASE_API_KEY',
      'VITE_FIREBASE_PROJECT_ID',
      'VITE_FIREBASE_MESSAGING_SENDER_ID',
      'VITE_FIREBASE_APP_ID',
    ]);
  });

  it('loads real VITE_FIREBASE_* env config from .env.local and initializes Firebase once', () => {
    expect(isFirebaseReady()).toBe(true);
    expect(getMissingEnvKeys()).toEqual([]);

    const app = getFirebaseApp();
    const auth = getFirebaseAuth();
    expect(app).not.toBeNull();
    expect(auth).not.toBeNull();
    expect(getApps()).toHaveLength(1);
    expect(app?.options.projectId).toBe('lifebridge-ai-27945');
    expect(app?.options.authDomain).toBe('lifebridge-ai-27945.firebaseapp.com');

    // Calling initializeFirebaseWithConfig again must reuse the existing singleton app
    const secondInit = initializeFirebaseWithConfig({
      apiKey: app?.options.apiKey || '',
      authDomain: app?.options.authDomain || '',
      projectId: app?.options.projectId || '',
      storageBucket: app?.options.storageBucket || '',
      messagingSenderId: app?.options.messagingSenderId || '',
      appId: app?.options.appId || '',
    });
    expect(secondInit).toBe(true);
    expect(getApps()).toHaveLength(1);
  });
});

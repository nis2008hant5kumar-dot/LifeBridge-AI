import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  browserLocalPersistence,
  getAuth,
  setPersistence,
  type Auth,
} from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';

export interface FirebaseClientConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  databaseId?: string;
}

function cleanConfigValue(raw: unknown, placeholders: string[]): string {
  const value = typeof raw === 'string' ? raw.trim() : '';
  if (!value || placeholders.includes(value)) {
    return '';
  }
  return value;
}

// Public Firebase Web SDK identifiers for lifebridge-ai-27945 (overrideable via VITE_FIREBASE_* env vars)
const PUBLIC_FIREBASE_FALLBACK: FirebaseClientConfig = {
  apiKey: 'AIzaSyCIappbYe_835nIlY-oZLrlKsnQVjpt94Q',
  authDomain: 'lifebridge-ai-27945.firebaseapp.com',
  projectId: 'lifebridge-ai-27945',
  storageBucket: 'lifebridge-ai-27945.firebasestorage.app',
  messagingSenderId: '435156544047',
  appId: '1:435156544047:web:79cc36e75581972bc7b4da',
  databaseId: '',
};

// Direct static import.meta.env accesses guarantee Vite inlines overrides when configured
const buildTimeConfig: FirebaseClientConfig = {
  apiKey:
    cleanConfigValue(import.meta.env.VITE_FIREBASE_API_KEY, ['MY_FIREBASE_API_KEY', 'YOUR_FIREBASE_WEB_API_KEY']) ||
    PUBLIC_FIREBASE_FALLBACK.apiKey,
  authDomain:
    cleanConfigValue(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN, [
      'MY_FIREBASE_PROJECT_ID.firebaseapp.com',
    ]) || PUBLIC_FIREBASE_FALLBACK.authDomain,
  projectId:
    cleanConfigValue(import.meta.env.VITE_FIREBASE_PROJECT_ID, ['MY_FIREBASE_PROJECT_ID']) ||
    PUBLIC_FIREBASE_FALLBACK.projectId,
  storageBucket:
    cleanConfigValue(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET, [
      'MY_FIREBASE_PROJECT_ID.firebasestorage.app',
    ]) || PUBLIC_FIREBASE_FALLBACK.storageBucket,
  messagingSenderId:
    cleanConfigValue(import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID, [
      'MY_FIREBASE_MESSAGING_SENDER_ID',
    ]) || PUBLIC_FIREBASE_FALLBACK.messagingSenderId,
  appId:
    cleanConfigValue(import.meta.env.VITE_FIREBASE_APP_ID, ['MY_FIREBASE_APP_ID']) ||
    PUBLIC_FIREBASE_FALLBACK.appId,
  databaseId:
    cleanConfigValue(import.meta.env.VITE_FIREBASE_DATABASE_ID, []) ||
    PUBLIC_FIREBASE_FALLBACK.databaseId,
};

export function getMissingFirebaseEnvVars(cfg: Partial<FirebaseClientConfig>): string[] {
  const missing: string[] = [];
  if (!cfg.apiKey) missing.push('VITE_FIREBASE_API_KEY');
  if (!cfg.authDomain) missing.push('VITE_FIREBASE_AUTH_DOMAIN');
  if (!cfg.projectId) missing.push('VITE_FIREBASE_PROJECT_ID');
  if (!cfg.storageBucket) missing.push('VITE_FIREBASE_STORAGE_BUCKET');
  if (!cfg.messagingSenderId) missing.push('VITE_FIREBASE_MESSAGING_SENDER_ID');
  if (!cfg.appId) missing.push('VITE_FIREBASE_APP_ID');
  return missing;
}

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;
let persistencePromise: Promise<void> | null = null;
let missingEnvKeys: string[] = getMissingFirebaseEnvVars(buildTimeConfig);

export function initializeFirebaseWithConfig(cfg: FirebaseClientConfig): boolean {
  const sanitized: FirebaseClientConfig = {
    apiKey: cleanConfigValue(cfg.apiKey, ['MY_FIREBASE_API_KEY']),
    authDomain: cleanConfigValue(cfg.authDomain, ['MY_FIREBASE_PROJECT_ID.firebaseapp.com']),
    projectId: cleanConfigValue(cfg.projectId, ['MY_FIREBASE_PROJECT_ID']),
    storageBucket: cleanConfigValue(cfg.storageBucket, ['MY_FIREBASE_PROJECT_ID.firebasestorage.app']),
    messagingSenderId: cleanConfigValue(cfg.messagingSenderId, ['MY_FIREBASE_MESSAGING_SENDER_ID']),
    appId: cleanConfigValue(cfg.appId, ['MY_FIREBASE_APP_ID']),
    databaseId: cleanConfigValue(cfg.databaseId, []),
  };

  missingEnvKeys = getMissingFirebaseEnvVars(sanitized);
  if (missingEnvKeys.length > 0) {
    return false;
  }

  if (!appInstance) {
    appInstance =
      getApps().length > 0
        ? getApp()
        : initializeApp({
            apiKey: sanitized.apiKey,
            authDomain: sanitized.authDomain,
            projectId: sanitized.projectId,
            storageBucket: sanitized.storageBucket,
            messagingSenderId: sanitized.messagingSenderId,
            appId: sanitized.appId,
          });
  }

  if (!authInstance) {
    authInstance = getAuth(appInstance);
  }

  if (!dbInstance) {
    dbInstance =
      sanitized.databaseId && sanitized.databaseId !== '(default)'
        ? getFirestore(appInstance, sanitized.databaseId)
        : getFirestore(appInstance);
  }

  return true;
}

// Initialize once immediately when Vite env vars are available
initializeFirebaseWithConfig(buildTimeConfig);

export function isFirebaseReady(): boolean {
  return Boolean(appInstance && authInstance);
}

export function getFirebaseApp(): FirebaseApp | null {
  return appInstance;
}

export function getFirebaseAuth(): Auth | null {
  return authInstance;
}

export function getFirestoreDb(): Firestore | null {
  return dbInstance;
}

export function getMissingEnvKeys(): string[] {
  return [...missingEnvKeys];
}

export const isFirebaseConfigured: boolean = isFirebaseReady();
export const firebaseApp: FirebaseApp | null = appInstance;
export const firebaseAuth: Auth | null = authInstance;
export const firestoreDb: Firestore | null = dbInstance;

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export function ensureAuthPersistence(): Promise<void> {
  if (!authInstance) return Promise.resolve();
  if (!persistencePromise) {
    persistencePromise = setPersistence(authInstance, browserLocalPersistence).catch(() => {
      // Fall back cleanly if browser storage is restricted
    });
  }
  return persistencePromise;
}

export function mapFirebaseAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code || '';
  switch (code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Contact support if you need assistance.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Invalid email or password. Please check your credentials and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in or resetting your password.';
    case 'auth/weak-password':
      return 'Password is too weak. Use at least 8 characters with uppercase, lowercase, and a number.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few minutes before trying again.';
    case 'auth/network-request-failed':
      return 'Network error communicating with authentication services. Check your connection and retry.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in was cancelled before completion.';
    case 'auth/popup-blocked':
      return 'The sign-in popup was blocked by your browser. Allow popups for this site and try again.';
    case 'auth/unauthorized-domain': {
      const host =
        typeof window !== 'undefined' && window.location?.hostname
          ? window.location.hostname
          : 'this domain';
      return `The domain "${host}" is not yet authorized in Firebase Authentication. Add "${host}" under Firebase Console > Authentication > Settings > Authorized domains.`;
    }
    case 'auth/requires-recent-login':
      return 'For your security, please confirm your recent sign-in before completing this sensitive action.';
    case 'auth/expired-action-code':
      return 'This verification or password-reset link has expired. Please request a new one.';
    case 'auth/invalid-action-code':
      return 'This verification or password-reset link is invalid or has already been used.';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled in Firebase Authentication. Enable it in Firebase Console > Authentication > Sign-in method.';
    case 'auth/invalid-api-key':
      return 'The configured VITE_FIREBASE_API_KEY is invalid. Check your Firebase project Web App configuration.';
    default:
      return 'Authentication could not be completed. Please try again.';
  }
}

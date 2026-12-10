import type { App } from 'firebase-admin/app';
import type { DecodedIdToken } from 'firebase-admin/auth';
import type { Firestore } from 'firebase-admin/firestore';

export interface VerifiedTokenIdentity {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  name: string | null;
  signInProvider: string | null;
  authTime: number;
}

export class FirebaseAdminInitError extends Error {
  public readonly code = 'AUTH_SERVICE_UNAVAILABLE';

  constructor(message: string) {
    super(message);
    this.name = 'FirebaseAdminInitError';
  }
}

export function getFirebaseProjectId(): string {
  const candidate =
    process.env.FIREBASE_PROJECT_ID?.trim() ||
    process.env.VITE_FIREBASE_PROJECT_ID?.trim() ||
    process.env.GOOGLE_CLOUD_PROJECT?.trim();

  if (!candidate || candidate === 'MY_FIREBASE_PROJECT_ID') {
    return 'lifebridge-ai-27945';
  }
  return candidate;
}

export async function getFirebaseAdminApp(): Promise<App> {
  const projectId = getFirebaseProjectId();
  if (!projectId) {
    throw new FirebaseAdminInitError(
      'FIREBASE_PROJECT_ID is not configured on the server. Set FIREBASE_PROJECT_ID in environment variables.',
    );
  }

  try {
    const { getApp, getApps, initializeApp } = await import('firebase-admin/app');
    if (getApps().length > 0) {
      return getApp();
    }
    return initializeApp({ projectId });
  } catch (err) {
    const safeMsg = err instanceof Error ? err.message : String(err);
    throw new FirebaseAdminInitError(`Firebase Admin initialization failed: ${safeMsg}`);
  }
}

export async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedTokenIdentity> {
  const app = await getFirebaseAdminApp();
  let getAuthFn: (app?: App) => import('firebase-admin/auth').Auth;
  try {
    const authMod = await import('firebase-admin/auth');
    getAuthFn = authMod.getAuth;
  } catch (err) {
    const safeMsg = err instanceof Error ? err.message : String(err);
    throw new FirebaseAdminInitError(`Firebase Auth module failed to load: ${safeMsg}`);
  }

  const decoded: DecodedIdToken = await getAuthFn(app).verifyIdToken(idToken);
  const firebaseMeta = decoded.firebase as { sign_in_provider?: string } | undefined;

  return {
    uid: decoded.uid,
    email: typeof decoded.email === 'string' ? decoded.email : null,
    emailVerified: decoded.email_verified === true,
    name: typeof decoded.name === 'string' ? decoded.name : null,
    signInProvider:
      typeof firebaseMeta?.sign_in_provider === 'string'
        ? firebaseMeta.sign_in_provider
        : null,
    authTime: typeof decoded.auth_time === 'number' ? decoded.auth_time : 0,
  };
}

export async function getOptionalAdminFirestore(): Promise<Firestore | null> {
  try {
    const app = await getFirebaseAdminApp();
    const { getFirestore } = await import('firebase-admin/firestore');
    const databaseId = process.env.VITE_FIREBASE_DATABASE_ID?.trim();
    return databaseId && databaseId !== '(default)'
      ? getFirestore(app, databaseId)
      : getFirestore(app);
  } catch {
    return null;
  }
}

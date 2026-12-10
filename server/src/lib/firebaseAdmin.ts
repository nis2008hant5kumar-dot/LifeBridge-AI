import { getApp, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';

export interface VerifiedTokenIdentity {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  name: string | null;
  signInProvider: string | null;
  authTime: number;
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

export function getFirebaseAdminApp(): App {
  if (getApps().length > 0) {
    return getApp();
  }
  const projectId = getFirebaseProjectId();
  if (!projectId) {
    throw new Error(
      'FIREBASE_PROJECT_ID is not configured on the server. Set FIREBASE_PROJECT_ID in environment variables.',
    );
  }
  return initializeApp({ projectId });
}

export async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedTokenIdentity> {
  const app = getFirebaseAdminApp();
  const decoded: DecodedIdToken = await getAuth(app).verifyIdToken(idToken);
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

export function getOptionalAdminFirestore(): Firestore | null {
  try {
    const app = getFirebaseAdminApp();
    const databaseId = process.env.VITE_FIREBASE_DATABASE_ID?.trim();
    return databaseId && databaseId !== '(default)'
      ? getFirestore(app, databaseId)
      : getFirestore(app);
  } catch {
    return null;
  }
}

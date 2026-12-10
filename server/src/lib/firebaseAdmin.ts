import crypto from 'node:crypto';
import type { App } from 'firebase-admin/app';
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

export class FirebaseTokenError extends Error {
  public readonly code: string;

  constructor(message: string, code = 'auth/invalid-id-token') {
    super(message);
    this.name = 'FirebaseTokenError';
    this.code = code;
  }
}

const GOOGLE_SECURETOKEN_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

interface CertCacheEntry {
  certs: Record<string, string>;
  expiresAtMs: number;
  fetchedAtMs: number;
}

let certCache: CertCacheEntry | null = null;

export function clearFirebaseCertCacheForTests(): void {
  certCache = null;
}

function parseMaxAgeMs(cacheControlHeader: string | null): number {
  const match = cacheControlHeader?.match(/max-age=(\d+)/i);
  if (!match) return 5 * 60 * 1000;
  const seconds = Number(match[1]);
  if (!Number.isFinite(seconds) || seconds <= 0) return 5 * 60 * 1000;
  return Math.min(Math.max(seconds * 1000, 60 * 1000), 6 * 60 * 60 * 1000);
}

async function fetchGooglePublicCerts(forceRefresh = false): Promise<Record<string, string>> {
  const now = Date.now();
  if (!forceRefresh && certCache && now < certCache.expiresAtMs) {
    return certCache.certs;
  }
  if (forceRefresh && certCache && now - certCache.fetchedAtMs < 30_000) {
    return certCache.certs;
  }

  let response: Response;
  try {
    response = await fetch(GOOGLE_SECURETOKEN_CERTS_URL, {
      method: 'GET',
      signal: AbortSignal.timeout(8000),
    });
  } catch (err) {
    if (certCache && now < certCache.expiresAtMs) {
      return certCache.certs;
    }
    const safeMsg = err instanceof Error ? err.message : String(err);
    throw new FirebaseAdminInitError(`Unable to reach Google signing keys endpoint: ${safeMsg}`);
  }

  if (!response.ok) {
    if (certCache && now < certCache.expiresAtMs) {
      return certCache.certs;
    }
    throw new FirebaseAdminInitError(
      `Google signing keys endpoint returned HTTP ${response.status}.`,
    );
  }

  let json: unknown;
  try {
    json = await response.json();
  } catch {
    throw new FirebaseAdminInitError('Google signing keys response was not valid JSON.');
  }

  if (!json || typeof json !== 'object' || Array.isArray(json)) {
    throw new FirebaseAdminInitError('Google signing keys response format was invalid.');
  }

  const certs: Record<string, string> = {};
  for (const [kid, pem] of Object.entries(json as Record<string, unknown>)) {
    if (typeof kid === 'string' && typeof pem === 'string' && pem.includes('BEGIN')) {
      certs[kid] = pem;
    }
  }

  if (Object.keys(certs).length === 0) {
    throw new FirebaseAdminInitError('No valid signing certificates returned by Google.');
  }

  const ttlMs = parseMaxAgeMs(response.headers.get('cache-control'));
  certCache = {
    certs,
    fetchedAtMs: now,
    expiresAtMs: now + ttlMs,
  };
  return certs;
}

function decodeBase64UrlJson(segment: string, label: string): Record<string, unknown> {
  try {
    const raw = Buffer.from(segment, 'base64url').toString('utf8');
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Not a JSON object');
    }
    return parsed as Record<string, unknown>;
  } catch {
    throw new FirebaseTokenError(`Invalid Firebase ID token ${label}.`, 'auth/argument-error');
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

// Verify Firebase ID tokens directly using Node.js native crypto + Google's official X.509 certificates
// per https://firebase.google.com/docs/auth/admin/verify-id-tokens#verify_id_tokens_using_a_third-party_jwt_library
// so serverless verification never depends on firebase-admin/jwks-rsa/jose CJS/ESM interop.
export async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedTokenIdentity> {
  const projectId = getFirebaseProjectId();
  if (!projectId) {
    throw new FirebaseAdminInitError(
      'FIREBASE_PROJECT_ID is not configured on the server. Set FIREBASE_PROJECT_ID in environment variables.',
    );
  }

  const parts = idToken.split('.');
  if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) {
    throw new FirebaseTokenError('Invalid Firebase ID token format.', 'auth/argument-error');
  }

  const [headerB64, payloadB64, signatureB64] = parts;
  const header = decodeBase64UrlJson(headerB64, 'header');

  if (header.alg !== 'RS256') {
    throw new FirebaseTokenError('Firebase ID token must use RS256 algorithm.', 'auth/invalid-id-token');
  }
  if (typeof header.kid !== 'string' || !header.kid.trim()) {
    throw new FirebaseTokenError('Firebase ID token header is missing key ID.', 'auth/invalid-id-token');
  }

  let certs = await fetchGooglePublicCerts(false);
  let certPem = certs[header.kid];
  if (!certPem) {
    certs = await fetchGooglePublicCerts(true);
    certPem = certs[header.kid];
  }
  if (!certPem) {
    throw new FirebaseTokenError(
      'Firebase ID token key ID did not match any current Google signing certificate.',
      'auth/invalid-id-token',
    );
  }

  let signatureBuffer: Buffer;
  try {
    signatureBuffer = Buffer.from(signatureB64, 'base64url');
  } catch {
    throw new FirebaseTokenError('Invalid Firebase ID token signature encoding.', 'auth/argument-error');
  }

  let signatureValid = false;
  try {
    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${headerB64}.${payloadB64}`);
    verifier.end();
    signatureValid = verifier.verify(certPem, signatureBuffer);
  } catch {
    signatureValid = false;
  }

  if (!signatureValid) {
    throw new FirebaseTokenError('Firebase ID token signature verification failed.', 'auth/invalid-id-token');
  }

  const payload = decodeBase64UrlJson(payloadB64, 'payload');
  const nowSec = Math.floor(Date.now() / 1000);

  if (typeof payload.exp !== 'number' || payload.exp <= nowSec - 5) {
    throw new FirebaseTokenError('Firebase ID token has expired.', 'auth/id-token-expired');
  }
  if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) {
    throw new FirebaseTokenError('Firebase ID token issued-at claim is invalid.', 'auth/invalid-id-token');
  }
  if (payload.aud !== projectId) {
    throw new FirebaseTokenError('Firebase ID token audience does not match project.', 'auth/invalid-id-token');
  }
  if (payload.iss !== `https://securetoken.google.com/${projectId}`) {
    throw new FirebaseTokenError('Firebase ID token issuer is invalid.', 'auth/invalid-id-token');
  }
  if (typeof payload.sub !== 'string' || payload.sub.length === 0 || payload.sub.length > 128) {
    throw new FirebaseTokenError('Firebase ID token subject is invalid.', 'auth/invalid-id-token');
  }
  if (typeof payload.auth_time !== 'number' || payload.auth_time > nowSec + 300) {
    throw new FirebaseTokenError('Firebase ID token auth_time claim is invalid.', 'auth/invalid-id-token');
  }

  const firebaseMeta =
    payload.firebase && typeof payload.firebase === 'object'
      ? (payload.firebase as { sign_in_provider?: unknown })
      : undefined;

  return {
    uid: payload.sub,
    email: typeof payload.email === 'string' ? payload.email : null,
    emailVerified: payload.email_verified === true,
    name: typeof payload.name === 'string' ? payload.name : null,
    signInProvider:
      typeof firebaseMeta?.sign_in_provider === 'string'
        ? firebaseMeta.sign_in_provider
        : null,
    authTime: payload.auth_time,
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

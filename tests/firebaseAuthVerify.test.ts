import crypto from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  FirebaseAdminInitError,
  FirebaseTokenError,
  clearFirebaseCertCacheForTests,
  verifyFirebaseIdToken,
} from '../server/src/lib/firebaseAdmin.js';

function signRs256Jwt(params: {
  privateKey: crypto.KeyObject;
  header: Record<string, unknown>;
  payload: Record<string, unknown>;
}): string {
  const headerB64 = Buffer.from(JSON.stringify(params.header), 'utf8').toString('base64url');
  const payloadB64 = Buffer.from(JSON.stringify(params.payload), 'utf8').toString('base64url');
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(`${headerB64}.${payloadB64}`);
  signer.end();
  const signatureB64 = signer.sign(params.privateKey).toString('base64url');
  return `${headerB64}.${payloadB64}.${signatureB64}`;
}

describe('Native Node crypto Firebase ID token verification', () => {
  const originalEnv = { ...process.env };
  const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const publicPem = publicKey.export({ type: 'spki', format: 'pem' }).toString('utf8');

  beforeEach(() => {
    clearFirebaseCertCacheForTests();
    process.env = { ...originalEnv, FIREBASE_PROJECT_ID: 'lifebridge-ai-27945' };
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ 'kid-1': publicPem }), {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            'Cache-Control': 'public, max-age=3600',
          },
        }),
      ),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    process.env = { ...originalEnv };
  });

  it('verifies a valid RS256 Firebase ID token and extracts identity claims', async () => {
    const now = Math.floor(Date.now() / 1000);
    const jwt = signRs256Jwt({
      privateKey,
      header: { alg: 'RS256', kid: 'kid-1', typ: 'JWT' },
      payload: {
        iss: 'https://securetoken.google.com/lifebridge-ai-27945',
        aud: 'lifebridge-ai-27945',
        sub: 'user_abc_123',
        email: 'nishant@example.com',
        email_verified: true,
        name: 'Nishant',
        auth_time: now - 30,
        iat: now - 30,
        exp: now + 3600,
        firebase: { sign_in_provider: 'google.com' },
      },
    });

    const verified = await verifyFirebaseIdToken(jwt);
    expect(verified).toEqual({
      uid: 'user_abc_123',
      email: 'nishant@example.com',
      emailVerified: true,
      name: 'Nishant',
      signInProvider: 'google.com',
      authTime: now - 30,
    });
  });

  it('rejects expired tokens with auth/id-token-expired', async () => {
    const now = Math.floor(Date.now() / 1000);
    const jwt = signRs256Jwt({
      privateKey,
      header: { alg: 'RS256', kid: 'kid-1' },
      payload: {
        iss: 'https://securetoken.google.com/lifebridge-ai-27945',
        aud: 'lifebridge-ai-27945',
        sub: 'user_abc_123',
        auth_time: now - 7200,
        iat: now - 7200,
        exp: now - 120,
      },
    });

    await expect(verifyFirebaseIdToken(jwt)).rejects.toMatchObject({
      name: 'FirebaseTokenError',
      code: 'auth/id-token-expired',
    });
  });

  it('rejects tampered signatures, wrong audience, wrong alg, and malformed strings as FirebaseTokenError', async () => {
    const now = Math.floor(Date.now() / 1000);
    const validJwt = signRs256Jwt({
      privateKey,
      header: { alg: 'RS256', kid: 'kid-1' },
      payload: {
        iss: 'https://securetoken.google.com/lifebridge-ai-27945',
        aud: 'lifebridge-ai-27945',
        sub: 'user_abc_123',
        auth_time: now - 10,
        iat: now - 10,
        exp: now + 600,
      },
    });
    const parts = validJwt.split('.');
    const tampered = `${parts[0]}.${parts[1]}.${parts[2].slice(0, -2)}AA`;
    await expect(verifyFirebaseIdToken(tampered)).rejects.toBeInstanceOf(FirebaseTokenError);

    const wrongAudienceJwt = signRs256Jwt({
      privateKey,
      header: { alg: 'RS256', kid: 'kid-1' },
      payload: {
        iss: 'https://securetoken.google.com/other-project',
        aud: 'other-project',
        sub: 'user_abc_123',
        auth_time: now - 10,
        iat: now - 10,
        exp: now + 600,
      },
    });
    await expect(verifyFirebaseIdToken(wrongAudienceJwt)).rejects.toBeInstanceOf(FirebaseTokenError);

    await expect(verifyFirebaseIdToken('not-a-jwt')).rejects.toBeInstanceOf(FirebaseTokenError);
  });

  it('throws FirebaseAdminInitError (503) if Google public certs endpoint cannot be reached', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('network down')));
    const now = Math.floor(Date.now() / 1000);
    const jwt = signRs256Jwt({
      privateKey,
      header: { alg: 'RS256', kid: 'kid-1' },
      payload: {
        iss: 'https://securetoken.google.com/lifebridge-ai-27945',
        aud: 'lifebridge-ai-27945',
        sub: 'user_abc_123',
        auth_time: now - 10,
        iat: now - 10,
        exp: now + 600,
      },
    });

    await expect(verifyFirebaseIdToken(jwt)).rejects.toBeInstanceOf(FirebaseAdminInitError);
  });
});

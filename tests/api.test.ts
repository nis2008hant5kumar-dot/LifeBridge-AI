import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApiApp } from '../server/src/app.js';
import * as firebaseAdminLib from '../server/src/lib/firebaseAdmin.js';
import { GeminiServiceError, analyzeTextWithGemini } from '../server/src/services/gemini.service.js';

vi.mock('../server/src/services/gemini.service.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../server/src/services/gemini.service.js')>();
  return {
    ...actual,
    analyzeTextWithGemini: vi.fn(),
    translateAnalysisWithGemini: vi.fn(),
  };
});

vi.mock('../server/src/lib/firebaseAdmin.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../server/src/lib/firebaseAdmin.js')>();
  return {
    ...actual,
    getFirebaseProjectId: vi.fn(() => 'lifebridge-ai-test'),
    verifyFirebaseIdToken: vi.fn(),
    getOptionalAdminFirestore: vi.fn(async () => null),
  };
});

const mockedAnalyze = vi.mocked(analyzeTextWithGemini);
const mockedVerifyToken = vi.mocked(firebaseAdminLib.verifyFirebaseIdToken);

function mockVerifiedUser(overrides: Partial<firebaseAdminLib.VerifiedTokenIdentity> = {}) {
  mockedVerifyToken.mockResolvedValue({
    uid: 'user_123',
    email: 'alex@example.com',
    emailVerified: true,
    name: 'Alex Rivera',
    signInProvider: 'password',
    authTime: Math.floor(Date.now() / 1000),
    ...overrides,
  });
}

describe('LifeBridge AI Express API', () => {
  const app = createApiApp();

  beforeEach(() => {
    mockedAnalyze.mockReset();
    mockedVerifyToken.mockReset();
  });

  it('GET /api/health returns public status, iframe-safe CSP, and requestId without leaking secrets', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.service).toBe('lifebridge-ai');
    expect(res.body.requestId).toBeTruthy();
    expect(res.headers['x-frame-options']).toBeUndefined();
    expect(res.headers['content-security-policy']).toContain('https://aistudio.google.com');
    expect(res.headers['content-security-policy']).toContain('https://identitytoolkit.googleapis.com');
    expect(JSON.stringify(res.body)).not.toContain('GEMINI_API_KEY');
  });

  it('GET /api/auth/config returns structured Firebase client config status without server secrets', async () => {
    const res = await request(app).get('/api/auth/config');
    expect(res.status).toBe(200);
    expect(typeof res.body.configured).toBe('boolean');
    expect(Array.isArray(res.body.missingKeys)).toBe(true);
    expect(res.body.config).toHaveProperty('apiKey');
    expect(res.body.config).toHaveProperty('authDomain');
    expect(res.body.config).toHaveProperty('projectId');
    expect(res.body.config).toHaveProperty('storageBucket');
    expect(res.body.config).toHaveProperty('messagingSenderId');
    expect(res.body.config).toHaveProperty('appId');
    expect(JSON.stringify(res.body)).not.toContain('GEMINI_API_KEY');
  });

  it('rejects unauthenticated requests to protected endpoints with 401 AUTH_REQUIRED', async () => {
    const analyzeRes = await request(app)
      .post('/api/analyze')
      .send({ text: 'Valid notice text that needs authentication.', inputType: 'text' });
    expect(analyzeRes.status).toBe(401);
    expect(analyzeRes.body.code).toBe('AUTH_REQUIRED');

    const accountRes = await request(app).get('/api/account/me');
    expect(accountRes.status).toBe(401);
    expect(accountRes.body.code).toBe('AUTH_REQUIRED');

    const reportsRes = await request(app).get('/api/reports');
    expect(reportsRes.status).toBe(401);
    expect(reportsRes.body.code).toBe('AUTH_REQUIRED');
  });

  it('rejects invalid and expired tokens with 401', async () => {
    mockedVerifyToken.mockRejectedValueOnce(new Error('invalid signature'));
    const invalidRes = await request(app)
      .get('/api/account/me')
      .set('Authorization', 'Bearer bad-token-value');
    expect(invalidRes.status).toBe(401);
    expect(invalidRes.body.code).toBe('AUTH_INVALID_TOKEN');

    mockedVerifyToken.mockRejectedValueOnce(
      Object.assign(new Error('Token expired'), { code: 'auth/id-token-expired' }),
    );
    const expiredRes = await request(app)
      .get('/api/account/me')
      .set('Authorization', 'Bearer expired-token-value');
    expect(expiredRes.status).toBe(401);
    expect(expiredRes.body.code).toBe('AUTH_TOKEN_EXPIRED');

    mockedVerifyToken.mockRejectedValueOnce(
      new firebaseAdminLib.FirebaseAdminInitError('Firebase Admin module failed to load'),
    );
    const initErrRes = await request(app)
      .get('/api/account/me')
      .set('Authorization', 'Bearer valid-token');
    expect(initErrRes.status).toBe(503);
    expect(initErrRes.body.code).toBe('AUTH_SERVICE_UNAVAILABLE');
  });

  it('blocks unverified email users from analysis and report endpoints with 403 EMAIL_NOT_VERIFIED', async () => {
    mockVerifiedUser({ emailVerified: false });

    const res = await request(app)
      .post('/api/analyze')
      .set('Authorization', 'Bearer valid-unverified-token')
      .send({ text: 'Public notice text for unverified check.', inputType: 'text' });

    expect(res.status).toBe(403);
    expect(res.body.code).toBe('EMAIL_NOT_VERIFIED');
  });

  it('POST /api/analyze rejects too-short text input with 400 and requestId when authenticated', async () => {
    mockVerifiedUser();
    const res = await request(app)
      .post('/api/analyze')
      .set('Authorization', 'Bearer valid-token')
      .send({ text: 'short', inputType: 'text', language: 'en' });

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('INVALID_INPUT');
    expect(res.body.requestId).toBeTruthy();
  });

  it('POST /api/analyze completes end-to-end analysis with verified auth and mocked Gemini response', async () => {
    mockVerifiedUser();
    const sampleNotice =
      'Horizon Valley College Notice: Bring your Government-issued Photo ID to Block B, Room 204 before May 6, 2026.';

    mockedAnalyze.mockResolvedValueOnce({
      reportTitle: 'Horizon Valley College ID Submission Notice',
      category: 'public_notice',
      summary: 'Bring a government-issued photo ID to Block B, Room 204 before May 6, 2026.',
      sourceFacts: [
        {
          claim: 'Bring Government-issued Photo ID to Block B, Room 204',
          sourceEvidence: 'Bring your Government-issued Photo ID to Block B, Room 204',
          status: 'extracted',
          isInterpretation: false,
        },
      ],
      importantDates: [
        {
          label: 'Submission deadline',
          dateText: 'May 6, 2026',
          isoDate: '2026-05-06',
          sourceEvidence: 'before May 6, 2026',
        },
      ],
      locations: [
        {
          name: 'Block B, Room 204',
          context: 'Submission desk',
          sourceEvidence: 'Block B, Room 204',
        },
      ],
      organizations: [
        {
          name: 'Horizon Valley College',
          role: 'Issuing institution',
          contactInfo: null,
        },
      ],
      potentialRisks: [],
      verificationResults: [],
      actionItems: [
        {
          id: 'step-1',
          title: 'Bring Photo ID to Block B, Room 204',
          description: 'Visit the submission desk before May 6, 2026.',
          priority: 'high',
          bucket: 'do_now',
          reason: 'Required by the notice deadline',
          supportingEvidence: 'Bring your Government-issued Photo ID to Block B, Room 204',
          deadline: 'May 6, 2026',
          status: 'pending',
          verificationStatus: 'verified',
          safetyNote: null,
        },
      ],
      missingInformation: ['Office opening hours not specified'],
      recommendedOfficialSources: [
        {
          name: 'Horizon Valley College Registrar',
          guidance: 'Confirm desk hours before traveling.',
          officialDomainHint: '.edu',
        },
      ],
      safetyDisclaimer: 'This is an AI assistance tool, not an official emergency service.',
      overallConfidence: 'high',
    });

    const res = await request(app)
      .post('/api/analyze')
      .set('Authorization', 'Bearer valid-token')
      .send({ text: sampleNotice, inputType: 'text', language: 'en' });

    expect(res.status).toBe(200);
    expect(res.body.requestId).toBeTruthy();
    expect(res.body.analysis.reportTitle).toBe('Horizon Valley College ID Submission Notice');
    // Since external verification was not enabled, action must NOT remain labeled 'verified'
    expect(res.body.analysis.actionItems[0].verificationStatus).toBe('partially_verified');
    expect(res.body.verificationSummary.verifiedCount).toBe(0);
    expect(res.body.verificationSummary.partiallyVerifiedCount).toBe(1);
  });

  it('POST /api/analyze propagates Gemini timeouts (504) and malformed output (502) safely', async () => {
    mockVerifiedUser();
    mockedAnalyze.mockRejectedValueOnce(
      new GeminiServiceError('Gemini analysis timed out.', 504, 'GEMINI_TIMEOUT'),
    );

    const timeoutRes = await request(app)
      .post('/api/analyze')
      .set('Authorization', 'Bearer valid-token')
      .send({ text: 'Valid length notice for testing timeout behavior in Express.', inputType: 'text' });

    expect(timeoutRes.status).toBe(504);
    expect(timeoutRes.body.code).toBe('GEMINI_TIMEOUT');
    expect(timeoutRes.body.requestId).toBeTruthy();

    mockVerifiedUser();
    mockedAnalyze.mockRejectedValueOnce(
      new GeminiServiceError('Gemini returned malformed JSON.', 502, 'GEMINI_MALFORMED_JSON'),
    );

    const malformedRes = await request(app)
      .post('/api/analyze')
      .set('Authorization', 'Bearer valid-token')
      .send({ text: 'Valid length notice for testing malformed JSON error response.', inputType: 'text' });

    expect(malformedRes.status).toBe(502);
    expect(malformedRes.body.code).toBe('GEMINI_MALFORMED_JSON');
  });

  it('POST /api/analyze rejects unsupported binary uploads with 415', async () => {
    mockVerifiedUser();
    const badBinary = Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00]); // MZ executable header
    const res = await request(app)
      .post('/api/analyze')
      .set('Authorization', 'Bearer valid-token')
      .field('inputType', 'image')
      .attach('file', badBinary, { filename: 'payload.png', contentType: 'image/png' });

    expect(res.status).toBe(415);
    expect(res.body.code).toBe('UNSUPPORTED_FILE_TYPE');
    expect(res.body.requestId).toBeTruthy();
  });

  it('POST /api/verify checks claims and returns deterministic verification summary', async () => {
    mockVerifiedUser();
    const res = await request(app)
      .post('/api/verify')
      .set('Authorization', 'Bearer valid-token')
      .send({
        sourceText: 'Road closed on Oakridge Underpass after heavy rain.',
        enableExternalVerification: false,
        analysis: {
          reportTitle: 'Road closure report',
          category: 'community_issue',
          summary: 'Oakridge Underpass reported closed.',
          sourceFacts: [
            {
              claim: 'Oakridge Underpass closed after heavy rain',
              sourceEvidence: 'Road closed on Oakridge Underpass after heavy rain',
              status: 'extracted',
              isInterpretation: false,
            },
          ],
          importantDates: [],
          locations: [{ name: 'Oakridge Underpass', context: 'Reported closure', sourceEvidence: null }],
          organizations: [],
          potentialRisks: [],
          verificationResults: [],
          actionItems: [],
          missingInformation: ['Official city confirmation'],
          recommendedOfficialSources: [],
          safetyDisclaimer: 'AI tool only.',
          overallConfidence: 'high',
        },
      });

    expect(res.status).toBe(200);
    expect(res.body.verificationSummary.verifiedCount).toBe(0);
    expect(res.body.analysis.overallConfidence).toBe('medium');
  });

  it('enforces server-side ownership checks and recent-login gate on account & report endpoints', async () => {
    mockVerifiedUser({ uid: 'user_123' });
    const meRes = await request(app)
      .get('/api/account/me')
      .set('Authorization', 'Bearer valid-token');
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.uid).toBe('user_123');

    mockVerifiedUser({ uid: 'user_123' });
    const crossProfileRes = await request(app)
      .patch('/api/account/profile')
      .set('Authorization', 'Bearer valid-token')
      .send({ uid: 'another_user', displayName: 'Spoofed Name', preferredLanguage: 'en' });
    expect(crossProfileRes.status).toBe(403);
    expect(crossProfileRes.body.code).toBe('FORBIDDEN');

    mockVerifiedUser({ uid: 'user_123' });
    const crossReportRes = await request(app)
      .get('/api/reports?userId=another_user')
      .set('Authorization', 'Bearer valid-token');
    expect(crossReportRes.status).toBe(403);
    expect(crossReportRes.body.code).toBe('FORBIDDEN');

    // Stale authTime should require recent login before account deletion
    mockVerifiedUser({ uid: 'user_123', authTime: Math.floor(Date.now() / 1000) - 900 });
    const staleDeleteRes = await request(app)
      .delete('/api/account/me')
      .set('Authorization', 'Bearer valid-token');
    expect(staleDeleteRes.status).toBe(403);
    expect(staleDeleteRes.body.code).toBe('RECENT_LOGIN_REQUIRED');

    // Fresh authTime succeeds for owner
    mockVerifiedUser({ uid: 'user_123', authTime: Math.floor(Date.now() / 1000) });
    const freshDeleteRes = await request(app)
      .delete('/api/account/me')
      .set('Authorization', 'Bearer valid-token');
    expect(freshDeleteRes.status).toBe(200);
    expect(freshDeleteRes.body.uid).toBe('user_123');
  });

  it('allows AI Studio .run.app preview origins, Vercel host origins, and blocks untrusted third-party CORS origins', async () => {
    const devRes = await request(app)
      .get('/api/health')
      .set('Origin', 'https://ais-dev-example.asia-southeast1.run.app');
    expect(devRes.status).toBe(200);
    expect(devRes.headers['access-control-allow-origin']).toBe(
      'https://ais-dev-example.asia-southeast1.run.app',
    );

    const preRes = await request(app)
      .get('/api/health')
      .set('Origin', 'https://ais-pre-example.asia-southeast1.run.app');
    expect(preRes.status).toBe(200);
    expect(preRes.headers['access-control-allow-origin']).toBe(
      'https://ais-pre-example.asia-southeast1.run.app',
    );

    const vercelRes = await request(app)
      .get('/api/health')
      .set('Host', 'lifebridge-eight.vercel.app')
      .set('Origin', 'https://lifebridge-eight.vercel.app');
    expect(vercelRes.status).toBe(200);
    expect(vercelRes.headers['access-control-allow-origin']).toBe(
      'https://lifebridge-eight.vercel.app',
    );

    const blockedRes = await request(app)
      .get('/api/health')
      .set('Origin', 'https://untrusted.example.com');
    expect(blockedRes.status).toBe(403);
    expect(blockedRes.body.code).toBe('CORS_FORBIDDEN');
  });

  it('POST /api/analyze propagates missing Gemini API key (503) and rate limit (429) safely', async () => {
    mockVerifiedUser();
    mockedAnalyze.mockRejectedValueOnce(
      new GeminiServiceError(
        'Gemini API key is not configured on the server.',
        503,
        'GEMINI_API_KEY_MISSING',
      ),
    );

    const missingKeyRes = await request(app)
      .post('/api/analyze')
      .set('Authorization', 'Bearer valid-token')
      .send({ text: 'Valid length notice for testing missing API key.', inputType: 'text' });

    expect(missingKeyRes.status).toBe(503);
    expect(missingKeyRes.body.code).toBe('GEMINI_API_KEY_MISSING');

    mockVerifiedUser();
    mockedAnalyze.mockRejectedValueOnce(
      new GeminiServiceError('AI analysis is temporarily busy.', 429, 'GEMINI_RATE_LIMIT'),
    );

    const rateLimitRes = await request(app)
      .post('/api/analyze')
      .set('Authorization', 'Bearer valid-token')
      .send({ text: 'Valid length notice for testing rate limit error.', inputType: 'text' });

    expect(rateLimitRes.status).toBe(429);
    expect(rateLimitRes.body.code).toBe('GEMINI_RATE_LIMIT');
  });

  it('rejects malformed JSON request bodies with 400 INVALID_JSON instead of 500', async () => {
    const res = await request(app)
      .post('/api/analyze')
      .set('Authorization', 'Bearer valid-token')
      .set('Content-Type', 'application/json')
      .send('{"text": "broken json');

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('INVALID_JSON');
  });

  it('handles Vercel Forwarded proxy headers cleanly without express-rate-limit ValidationError', async () => {
    mockVerifiedUser();
    const res = await request(app)
      .post('/api/analyze')
      .set('Authorization', 'Bearer valid-token')
      .set('Forwarded', 'for=203.0.113.195;proto=https;host=lifebridge-eight.vercel.app')
      .set('X-Forwarded-For', '203.0.113.195')
      .send({ text: 'short', inputType: 'text', language: 'en' });

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('INVALID_INPUT');
  });

  it('routes Vercel serverless handler requests, supports rewritten __route URLs, and handles pre-parsed req.body', async () => {
    const { default: vercelHandler } = await import('../server/src/vercelHandler.js');
    const healthRes = await request(vercelHandler as never).get('/api/health');
    expect(healthRes.status).toBe(200);
    expect(healthRes.body.service).toBe('lifebridge-ai');

    const rewrittenAuthConfig = await request(vercelHandler as never).get(
      '/api/index?__route=auth/config',
    );
    expect(rewrittenAuthConfig.status).toBe(200);
    expect(rewrittenAuthConfig.body.config).toHaveProperty('projectId');

    const unauthAnalyze = await request(vercelHandler as never)
      .post('/api/index?__route=analyze')
      .send({ text: 'Valid length notice for Vercel auth check.', inputType: 'text' });
    expect(unauthAnalyze.status).toBe(401);
    expect(unauthAnalyze.body.code).toBe('AUTH_REQUIRED');

    // Simulate Vercel passing an already-ended stream with pre-parsed req.body object
    mockVerifiedUser();
    const { EventEmitter } = await import('node:events');
    const fakeReq = Object.assign(new EventEmitter(), {
      method: 'POST',
      url: '/api/index?__route=analyze',
      headers: {
        authorization: 'Bearer valid-token',
        'content-type': 'application/json',
        forwarded: 'for=198.51.100.1;proto=https',
      },
      readableEnded: true,
      body: { text: 'short', inputType: 'text', language: 'en' },
      socket: { remoteAddress: '198.51.100.1' },
    });

    const headers: Record<string, string | string[]> = {};
    let bodyText = '';
    const fakeRes = Object.assign(new EventEmitter(), {
      statusCode: 200,
      writableEnded: false,
      headersSent: false,
      setHeader(name: string, val: string | string[]) {
        headers[name.toLowerCase()] = val;
      },
      getHeader(name: string) {
        return headers[name.toLowerCase()];
      },
      removeHeader(name: string) {
        delete headers[name.toLowerCase()];
      },
      writeHead(code: number) {
        fakeRes.statusCode = code;
        return fakeRes;
      },
      write(chunk: unknown) {
        bodyText += Buffer.isBuffer(chunk) ? chunk.toString('utf8') : String(chunk);
        return true;
      },
      end(chunk?: unknown) {
        if (chunk) {
          bodyText += Buffer.isBuffer(chunk) ? chunk.toString('utf8') : String(chunk);
        }
        fakeRes.writableEnded = true;
        fakeRes.headersSent = true;
        fakeRes.emit('finish');
        return fakeRes;
      },
    });

    await vercelHandler(fakeReq as never, fakeRes as never);
    const parsedBody = JSON.parse(bodyText) as { code: string; requestId: string };
    expect(fakeRes.statusCode).toBe(400);
    expect(parsedBody.code).toBe('INVALID_INPUT');
    expect(parsedBody.requestId).toBeTruthy();
  });
});

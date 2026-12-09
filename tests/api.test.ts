import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApiApp } from '../server/src/app.js';
import { GeminiServiceError, analyzeTextWithGemini } from '../server/src/services/gemini.service.js';

vi.mock('../server/src/services/gemini.service.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../server/src/services/gemini.service.js')>();
  return {
    ...actual,
    analyzeTextWithGemini: vi.fn(),
    translateAnalysisWithGemini: vi.fn(),
  };
});

const mockedAnalyze = vi.mocked(analyzeTextWithGemini);

describe('LifeBridge AI Express API', () => {
  const app = createApiApp();

  beforeEach(() => {
    mockedAnalyze.mockReset();
  });

  it('GET /api/health returns service status, iframe-safe CSP, and requestId without leaking secrets', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.service).toBe('lifebridge-ai');
    expect(res.body.requestId).toBeTruthy();
    expect(res.headers['x-frame-options']).toBeUndefined();
    expect(res.headers['content-security-policy']).toContain('https://aistudio.google.com');
    expect(JSON.stringify(res.body)).not.toContain('GEMINI_API_KEY');
  });

  it('POST /api/analyze rejects too-short text input with 400 and requestId', async () => {
    const res = await request(app)
      .post('/api/analyze')
      .send({ text: 'short', inputType: 'text', language: 'en' });

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('INVALID_INPUT');
    expect(res.body.requestId).toBeTruthy();
  });

  it('POST /api/analyze completes end-to-end analysis with mocked Gemini response', async () => {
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
    mockedAnalyze.mockRejectedValueOnce(
      new GeminiServiceError('Gemini analysis timed out.', 504, 'GEMINI_TIMEOUT'),
    );

    const timeoutRes = await request(app)
      .post('/api/analyze')
      .send({ text: 'Valid length notice for testing timeout behavior in Express.', inputType: 'text' });

    expect(timeoutRes.status).toBe(504);
    expect(timeoutRes.body.code).toBe('GEMINI_TIMEOUT');
    expect(timeoutRes.body.requestId).toBeTruthy();

    mockedAnalyze.mockRejectedValueOnce(
      new GeminiServiceError('Gemini returned malformed JSON.', 502, 'GEMINI_MALFORMED_JSON'),
    );

    const malformedRes = await request(app)
      .post('/api/analyze')
      .send({ text: 'Valid length notice for testing malformed JSON error response.', inputType: 'text' });

    expect(malformedRes.status).toBe(502);
    expect(malformedRes.body.code).toBe('GEMINI_MALFORMED_JSON');
  });

  it('POST /api/analyze rejects unsupported binary uploads with 415', async () => {
    const badBinary = Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00]); // MZ executable header
    const res = await request(app)
      .post('/api/analyze')
      .field('inputType', 'image')
      .attach('file', badBinary, { filename: 'payload.png', contentType: 'image/png' });

    expect(res.status).toBe(415);
    expect(res.body.code).toBe('UNSUPPORTED_FILE_TYPE');
    expect(res.body.requestId).toBeTruthy();
  });

  it('POST /api/verify checks claims and returns deterministic verification summary', async () => {
    const res = await request(app)
      .post('/api/verify')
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

  it('allows AI Studio .run.app preview origins and blocks untrusted third-party CORS origins', async () => {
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

    const blockedRes = await request(app)
      .get('/api/health')
      .set('Origin', 'https://untrusted.example.com');
    expect(blockedRes.status).toBe(403);
    expect(blockedRes.body.code).toBe('CORS_FORBIDDEN');
  });
});

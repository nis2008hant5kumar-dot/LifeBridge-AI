import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  GeminiServiceError,
  analyzeTextWithGemini,
  translateAnalysisWithGemini,
} from '../server/src/services/gemini.service.js';
import type { GeminiAnalysis } from '../server/src/schemas/analysis.schema.js';

const mockGenerateContent = vi.fn();

vi.mock('@google/genai', () => {
  class GoogleGenAI {
    public models = {
      generateContent: mockGenerateContent,
    };
  }
  return {
    GoogleGenAI,
    ThinkingLevel: { LOW: 'LOW' },
    Type: {
      OBJECT: 'OBJECT',
      STRING: 'STRING',
      ARRAY: 'ARRAY',
      BOOLEAN: 'BOOLEAN',
    },
  };
});

function buildValidAnalysisJson(): GeminiAnalysis {
  return {
    reportTitle: 'Municipal Water Maintenance Notice',
    category: 'public_notice',
    summary: 'Water supply in Ward 4 will pause on Tuesday from 9 AM to 2 PM for valve replacement.',
    sourceFacts: [
      {
        claim: 'Water supply pause on Tuesday 9 AM to 2 PM in Ward 4',
        sourceEvidence: 'Water supply in Ward 4 will pause on Tuesday from 9 AM to 2 PM',
        status: 'extracted',
        isInterpretation: false,
      },
    ],
    importantDates: [
      {
        label: 'Maintenance window',
        dateText: 'Tuesday, 9 AM to 2 PM',
        isoDate: null,
        sourceEvidence: 'Tuesday from 9 AM to 2 PM',
      },
    ],
    locations: [
      {
        name: 'Ward 4',
        context: 'Affected service area',
        sourceEvidence: 'Ward 4',
      },
    ],
    organizations: [
      {
        name: 'Municipal Water Board',
        role: 'Utility operator',
        contactInfo: null,
      },
    ],
    potentialRisks: [],
    verificationResults: [
      {
        claim: 'Water supply pause on Tuesday 9 AM to 2 PM in Ward 4',
        status: 'partially_verified',
        method: 'source_comparison',
        evidence: 'Explicitly stated in the submitted notice.',
        sourceReference: 'Submitted notice',
        sourceUrl: null,
        retrievedAt: null,
        confidenceNote: 'Matched submitted source text.',
      },
    ],
    actionItems: [
      {
        id: 'action-1',
        title: 'Store drinking water before Tuesday 9 AM',
        description: 'Keep sufficient water stored for the five-hour maintenance window.',
        priority: 'medium',
        bucket: 'do_now',
        reason: 'Maintenance pauses Ward 4 water supply.',
        supportingEvidence: 'Tuesday from 9 AM to 2 PM',
        deadline: 'Tuesday 9 AM',
        status: 'pending',
        verificationStatus: 'partially_verified',
        safetyNote: null,
      },
    ],
    missingInformation: ['Exact calendar date for Tuesday'],
    recommendedOfficialSources: [
      {
        name: 'Municipal Water Board',
        guidance: 'Confirm maintenance schedule on the city utility portal.',
        officialDomainHint: '.gov',
      },
    ],
    safetyDisclaimer: 'AI assistance summary only; verify official municipal bulletins.',
    overallConfidence: 'medium',
  };
}

describe('LifeBridge AI Gemini Service (mocked @google/genai)', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = {
      ...originalEnv,
      GEMINI_API_KEY: 'test-server-key',
      GEMINI_MODEL: 'gemini-2.5-flash',
    };
  });

  afterEach(() => {
    vi.useRealTimers();
    process.env = { ...originalEnv };
  });

  it('throws 503 GEMINI_API_KEY_MISSING when GEMINI_API_KEY is missing or placeholder', async () => {
    delete process.env.GEMINI_API_KEY;
    await expect(
      analyzeTextWithGemini({
        text: 'Official maintenance notice for Sector 12 residents.',
        language: 'en',
      }),
    ).rejects.toMatchObject({
      name: 'GeminiServiceError',
      statusCode: 503,
      code: 'GEMINI_API_KEY_MISSING',
    });

    process.env.GEMINI_API_KEY = 'MY_GEMINI_API_KEY';
    await expect(
      analyzeTextWithGemini({
        text: 'Official maintenance notice for Sector 12 residents.',
        language: 'en',
      }),
    ).rejects.toMatchObject({
      statusCode: 503,
      code: 'GEMINI_API_KEY_MISSING',
    });
  });

  it('parses valid structured JSON and markdown-fenced JSON from Gemini', async () => {
    const payload = buildValidAnalysisJson();
    mockGenerateContent.mockResolvedValueOnce({
      text: `\`\`\`json\n${JSON.stringify(payload)}\n\`\`\``,
      candidates: [{ finishReason: 'STOP' }],
    });

    const result = await analyzeTextWithGemini({
      text: 'Water supply in Ward 4 will pause on Tuesday from 9 AM to 2 PM for valve replacement.',
      language: 'en',
    });

    expect(result.reportTitle).toBe('Municipal Water Maintenance Notice');
    expect(result.actionItems).toHaveLength(1);
    expect(mockGenerateContent).toHaveBeenCalledTimes(1);
  });

  it('parses fenced JSON safely in translateAnalysisWithGemini while preserving verification statuses', async () => {
    const original = buildValidAnalysisJson();
    const translatedPayload = {
      ...original,
      reportTitle: 'नगर निगम जल रखरखाव सूचना',
      overallConfidence: 'high', // Must be overridden back to original 'medium'
    };

    mockGenerateContent.mockResolvedValueOnce({
      text: `\`\`\`json\n${JSON.stringify(translatedPayload)}\n\`\`\``,
      candidates: [{ finishReason: 'STOP' }],
    });

    const translated = await translateAnalysisWithGemini(original, 'hi');
    expect(translated.reportTitle).toBe('नगर निगम जल रखरखाव सूचना');
    expect(translated.overallConfidence).toBe('medium');
  });

  it('maps 429 rate limits and daily quota exhaustion separately', async () => {
    vi.useFakeTimers();

    mockGenerateContent.mockRejectedValue(
      Object.assign(new Error('429 RESOURCE_EXHAUSTED "quotaId":"GenerateRequestsPerMinute"'), {
        status: 429,
      }),
    );

    const ratePromise = analyzeTextWithGemini({
      text: 'Notice for Ward 4 water maintenance.',
      language: 'en',
    });
    const rateExpectation = expect(ratePromise).rejects.toMatchObject({
      statusCode: 429,
      code: 'GEMINI_RATE_LIMIT',
    });
    await vi.advanceTimersByTimeAsync(5000);
    await rateExpectation;

    mockGenerateContent.mockReset();
    mockGenerateContent.mockRejectedValueOnce(
      Object.assign(
        new Error('429 RESOURCE_EXHAUSTED "quotaId":"GenerateRequestsPerDayPerProjectPerModel"'),
        { status: 429 },
      ),
    );

    await expect(
      analyzeTextWithGemini({
        text: 'Notice for Ward 4 water maintenance.',
        language: 'en',
      }),
    ).rejects.toMatchObject({
      statusCode: 429,
      code: 'GEMINI_QUOTA_EXHAUSTED',
    });
  });

  it('maps Gemini auth (401/403), missing model (404), and invalid request (400) errors cleanly', async () => {
    mockGenerateContent.mockRejectedValueOnce(
      Object.assign(new Error('API key not valid. Please pass a valid API key.'), { status: 400 }),
    );
    await expect(
      analyzeTextWithGemini({ text: 'Notice for Ward 4 water maintenance.', language: 'en' }),
    ).rejects.toMatchObject({
      statusCode: 502,
      code: 'GEMINI_AUTH_ERROR',
    });

    mockGenerateContent.mockRejectedValueOnce(
      Object.assign(new Error('Requested entity was not found'), { status: 404 }),
    );
    await expect(
      analyzeTextWithGemini({ text: 'Notice for Ward 4 water maintenance.', language: 'en' }),
    ).rejects.toMatchObject({
      statusCode: 502,
      code: 'GEMINI_MODEL_NOT_FOUND',
    });

    mockGenerateContent.mockRejectedValueOnce(
      Object.assign(new Error('INVALID_ARGUMENT: schema mismatch'), { status: 400 }),
    );
    await expect(
      analyzeTextWithGemini({ text: 'Notice for Ward 4 water maintenance.', language: 'en' }),
    ).rejects.toMatchObject({
      statusCode: 502,
      code: 'GEMINI_BAD_REQUEST',
    });
  });

  it('maps safety blocks (422) and malformed JSON outputs (502)', async () => {
    mockGenerateContent.mockResolvedValueOnce({
      text: '',
      candidates: [{ finishReason: 'SAFETY' }],
    });
    await expect(
      analyzeTextWithGemini({ text: 'Notice for Ward 4 water maintenance.', language: 'en' }),
    ).rejects.toMatchObject({
      statusCode: 422,
      code: 'GEMINI_SAFETY_BLOCKED',
    });

    vi.useFakeTimers();
    mockGenerateContent.mockResolvedValue({
      text: '{not valid json',
      candidates: [{ finishReason: 'STOP' }],
    });
    const malformedPromise = analyzeTextWithGemini({
      text: 'Notice for Ward 4 water maintenance.',
      language: 'en',
    });
    const malformedExpectation = expect(malformedPromise).rejects.toMatchObject({
      statusCode: 502,
      code: 'GEMINI_MALFORMED_JSON',
    });
    await vi.advanceTimersByTimeAsync(5000);
    await malformedExpectation;
  });

  it('enforces Vercel timeout limit with 504 GEMINI_TIMEOUT', async () => {
    vi.useFakeTimers();
    process.env.VERCEL = '1';
    process.env.REQUEST_TIMEOUT_MS = '90000';

    mockGenerateContent.mockImplementation(() => new Promise(() => {}));

    const promise = analyzeTextWithGemini({
      text: 'Notice for Ward 4 water maintenance.',
      language: 'en',
    });
    const assertion = expect(promise).rejects.toBeInstanceOf(GeminiServiceError);
    const codeAssertion = expect(promise).rejects.toMatchObject({
      statusCode: 504,
      code: 'GEMINI_TIMEOUT',
    });

    await vi.advanceTimersByTimeAsync(50000);
    await assertion;
    await codeAssertion;
  });
});

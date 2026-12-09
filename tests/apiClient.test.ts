import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ApiClientError,
  analyzeTextRequest,
  buildApiUrl,
  fetchAccountSession,
  fetchHealth,
  setAuthTokenProvider,
} from '../src/utils/apiClient.js';

describe('LifeBridge AI frontend apiClient', () => {
  afterEach(() => {
    setAuthTokenProvider(null);
    vi.unstubAllGlobals();
  });

  it('defaults to relative /api/* paths when VITE_API_BASE_URL is not configured', () => {
    expect(buildApiUrl('/api/analyze')).toBe('/api/analyze');
    expect(buildApiUrl('api/health')).toBe('/api/health');
  });

  it('parses valid JSON responses from /api/health without attaching auth tokens', async () => {
    const tokenSpy = vi.fn().mockResolvedValue('secret-id-token');
    setAuthTokenProvider(tokenSpy);

    const mockFetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          status: 'ok',
          service: 'lifebridge-ai',
          model: 'gemini-4-hydrogen',
          modelConfigured: true,
          externalVerificationAvailable: false,
          timestamp: '2026-12-09T00:00:00.000Z',
          requestId: 'req-123',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    vi.stubGlobal('fetch', mockFetch);

    const health = await fetchHealth();
    expect(health.status).toBe('ok');
    expect(health.modelConfigured).toBe(true);
    expect(tokenSpy).not.toHaveBeenCalled();
    expect(mockFetch).toHaveBeenCalledWith('/api/health', expect.objectContaining({ method: 'GET' }));
  });

  it('attaches Bearer ID token from auth provider on protected endpoints', async () => {
    setAuthTokenProvider(async () => 'firebase-jwt-token');
    const mockFetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          requestId: 'req-acct',
          user: {
            uid: 'user_1',
            email: 'alex@example.com',
            emailVerified: true,
            displayName: 'Alex',
            authProvider: 'password',
            preferredLanguage: 'en',
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    vi.stubGlobal('fetch', mockFetch);

    const session = await fetchAccountSession();
    expect(session.user.uid).toBe('user_1');

    const [, initArg] = mockFetch.mock.calls[0] as [string, RequestInit];
    const headers = initArg.headers as Headers;
    expect(headers.get('Authorization')).toBe('Bearer firebase-jwt-token');
  });

  it('handles non-JSON 502/504 gateway HTML pages with clear ApiClientError messages', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response('<html><body>504 Gateway Timeout</body></html>', {
          status: 504,
          headers: { 'Content-Type': 'text/html' },
        }),
      ),
    );

    await expect(
      analyzeTextRequest({
        text: 'Sample notice text',
        inputType: 'text',
        language: 'en',
        enableExternalVerification: false,
      }),
    ).rejects.toMatchObject({
      name: 'ApiClientError',
      status: 504,
      code: 'HTTP_504',
    });
  });

  it('propagates structured server JSON error details and requestId', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            error: 'Gemini API rate limit or quota exceeded.',
            code: 'GEMINI_RATE_LIMIT',
            requestId: 'req-999',
          }),
          { status: 429, headers: { 'Content-Type': 'application/json' } },
        ),
      ),
    );

    let caught: unknown;
    try {
      await analyzeTextRequest({
        text: 'Sample notice text',
        inputType: 'text',
        language: 'en',
        enableExternalVerification: false,
      });
    } catch (err) {
      caught = err;
    }

    expect(caught).toBeInstanceOf(ApiClientError);
    expect((caught as ApiClientError).status).toBe(429);
    expect((caught as ApiClientError).code).toBe('GEMINI_RATE_LIMIT');
    expect((caught as ApiClientError).requestId).toBe('req-999');
  });

  it('maps aborted requests to CLIENT_TIMEOUT and transport failures to NETWORK_UNREACHABLE', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValueOnce(new DOMException('Aborted', 'AbortError')),
    );

    await expect(fetchHealth()).rejects.toMatchObject({
      code: 'CLIENT_TIMEOUT',
      status: 504,
    });

    vi.stubGlobal('fetch', vi.fn().mockRejectedValueOnce(new TypeError('Failed to fetch')));

    await expect(fetchHealth()).rejects.toMatchObject({
      code: 'NETWORK_UNREACHABLE',
      status: 0,
    });
  });
});

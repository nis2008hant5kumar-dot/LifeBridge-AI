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

  it('turns non-JSON HTTP 500 pages into a clear, safe error message without generic fallback or HTML leakage', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response('<html><body>FUNCTION_INVOCATION_FAILED stack trace</body></html>', {
          status: 500,
          headers: { 'Content-Type': 'text/html' },
        }),
      ),
    );

    let caught: unknown;
    try {
      await analyzeTextRequest({
        text: 'Sample notice text for 500 check',
        inputType: 'text',
        language: 'en',
        enableExternalVerification: false,
      });
    } catch (err) {
      caught = err;
    }

    expect(caught).toBeInstanceOf(ApiClientError);
    const apiErr = caught as ApiClientError;
    expect(apiErr.status).toBe(500);
    expect(apiErr.code).toBe('HTTP_500');
    expect(apiErr.message).not.toContain('Request failed (HTTP 500)');
    expect(apiErr.message).not.toContain('<html>');
    expect(apiErr.message).toContain('HTTP 500');
  });

  it('rejects non-JSON HTTP 200 responses with INVALID_JSON_RESPONSE', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response('<!doctype html><html><body>SPA fallback</body></html>', {
          status: 200,
          headers: { 'Content-Type': 'text/html' },
        }),
      ),
    );

    await expect(fetchHealth()).rejects.toMatchObject({
      name: 'ApiClientError',
      status: 200,
      code: 'INVALID_JSON_RESPONSE',
    });
  });

  it('retries once with a force-refreshed auth token when a protected endpoint returns 401', async () => {
    const tokenProvider = vi
      .fn<(forceRefresh?: boolean) => Promise<string | null>>()
      .mockResolvedValueOnce('stale-jwt-token')
      .mockResolvedValueOnce('fresh-jwt-token');
    setAuthTokenProvider(tokenProvider);

    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: 'Your authentication session expired.',
            code: 'AUTH_TOKEN_EXPIRED',
          }),
          { status: 401, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            requestId: 'req-refreshed',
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
    expect(session.requestId).toBe('req-refreshed');
    expect(tokenProvider).toHaveBeenNthCalledWith(1, false);
    expect(tokenProvider).toHaveBeenNthCalledWith(2, true);
    expect(mockFetch).toHaveBeenCalledTimes(2);
    const secondHeaders = (mockFetch.mock.calls[1] as [string, RequestInit])[1].headers as Headers;
    expect(secondHeaders.get('Authorization')).toBe('Bearer fresh-jwt-token');
  });
});

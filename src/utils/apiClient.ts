import type {
  GeminiAnalysis,
  HealthStatus,
  SupportedLanguage,
  VerifiedAnalysisReport,
} from '../types/lifebridge';

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly requestId?: string;

  constructor(message: string, status = 0, code = 'NETWORK_ERROR', requestId?: string) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.requestId = requestId;
  }
}

type AuthTokenProvider = (forceRefresh?: boolean) => Promise<string | null>;

let authTokenProvider: AuthTokenProvider | null = null;

export function setAuthTokenProvider(provider: AuthTokenProvider | null): void {
  authTokenProvider = provider;
}

export function getApiBaseUrl(): string {
  const env = (import.meta as unknown as { env?: Record<string, unknown> }).env;
  const configured = env?.VITE_API_BASE_URL;
  if (typeof configured === 'string' && configured.trim().length > 0) {
    return configured.trim().replace(/\/+$/, '');
  }
  return '';
}

export function buildApiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${getApiBaseUrl()}${normalizedPath}`;
}

function getFallbackHttpMessage(status: number): string {
  switch (status) {
    case 400:
      return 'The submitted request was invalid. Please review your input and try again.';
    case 401:
      return 'Your session expired or you are not signed in. Please sign in and try again.';
    case 403:
      return 'You do not have permission for this action, or your email is not yet verified.';
    case 413:
      return 'The uploaded file exceeds the server size limit (10 MB).';
    case 429:
      return 'The service is temporarily busy or has reached its rate limit. Please wait a moment and try again.';
    case 500:
      return 'The LifeBridge AI analysis server could not complete this request (HTTP 500). Verify server environment configuration or try again shortly.';
    case 502:
    case 503:
      return 'The LifeBridge AI service is temporarily unavailable. Please try again in a moment.';
    case 504:
      return 'The request timed out at the server gateway. Try a shorter input or retry shortly.';
    default:
      return `Unable to complete the request (HTTP ${status}). Please try again.`;
  }
}

async function requestJson<T>(
  path: string,
  init: RequestInit & { timeoutMs?: number; requiresAuth?: boolean } = {},
): Promise<T> {
  const { timeoutMs = 70000, requiresAuth = true, headers: customHeaders, ...fetchInit } = init;
  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), timeoutMs);

  const buildHeaders = (bearerToken: string | null): Headers => {
    const nextHeaders = new Headers(customHeaders);
    if (bearerToken && !nextHeaders.has('Authorization')) {
      nextHeaders.set('Authorization', `Bearer ${bearerToken}`);
    }
    return nextHeaders;
  };

  let initialToken: string | null = null;
  let usedAuthProvider = false;
  if (requiresAuth && authTokenProvider && !new Headers(customHeaders).has('Authorization')) {
    usedAuthProvider = true;
    initialToken = await authTokenProvider(false);
  }

  const executeFetch = async (headers: Headers) =>
    fetch(buildApiUrl(path), {
      ...fetchInit,
      headers,
      signal: controller.signal,
    });

  try {
    let response = await executeFetch(buildHeaders(initialToken));

    // Retry once with a force-refreshed Firebase ID token if the initial token was rejected
    if (response.status === 401 && usedAuthProvider && authTokenProvider) {
      const refreshedToken = await authTokenProvider(true);
      if (refreshedToken && refreshedToken !== initialToken) {
        response = await executeFetch(buildHeaders(refreshedToken));
      }
    }

    const rawText = await response.text();
    let parsed: Record<string, unknown> | null = null;
    if (rawText) {
      try {
        const candidate = JSON.parse(rawText) as unknown;
        if (candidate && typeof candidate === 'object' && !Array.isArray(candidate)) {
          parsed = candidate as Record<string, unknown>;
        }
      } catch {
        parsed = null;
      }
    }

    if (!response.ok) {
      const rawServerError =
        parsed && typeof parsed.error === 'string' && parsed.error.trim().length > 0
          ? parsed.error.trim()
          : '';
      const serverMessage = rawServerError || getFallbackHttpMessage(response.status);

      const code =
        parsed && typeof parsed.code === 'string' ? parsed.code : `HTTP_${response.status}`;
      const requestId =
        parsed && typeof parsed.requestId === 'string' ? parsed.requestId : undefined;

      throw new ApiClientError(serverMessage, response.status, code, requestId);
    }

    if (!parsed) {
      throw new ApiClientError(
        'Received an unexpected non-JSON response from the server.',
        response.status,
        'INVALID_JSON_RESPONSE',
      );
    }

    return parsed as unknown as T;
  } catch (error) {
    if (error instanceof ApiClientError) {
      throw error;
    }
    if ((error instanceof DOMException || error instanceof Error) && error.name === 'AbortError') {
      throw new ApiClientError(
        'The request took too long and timed out. Please try again.',
        504,
        'CLIENT_TIMEOUT',
      );
    }
    throw new ApiClientError(
      'Unable to reach the LifeBridge AI server. Please check your connection or refresh the preview.',
      0,
      'NETWORK_UNREACHABLE',
    );
  } finally {
    globalThis.clearTimeout(timer);
  }
}

export async function fetchHealth(): Promise<HealthStatus> {
  return requestJson<HealthStatus>('/api/health', {
    method: 'GET',
    timeoutMs: 10000,
    requiresAuth: false,
  });
}

export async function fetchPublicFirebaseConfig(): Promise<{
  configured: boolean;
  missingKeys: string[];
  config: {
    apiKey: string;
    authDomain: string;
    projectId: string;
    storageBucket: string;
    messagingSenderId: string;
    appId: string;
    databaseId?: string;
  };
}> {
  return requestJson('/api/auth/config', {
    method: 'GET',
    timeoutMs: 8000,
    requiresAuth: false,
  });
}

export async function analyzeTextRequest(params: {
  text: string;
  inputType: 'text' | 'voice';
  language: SupportedLanguage;
  enableExternalVerification: boolean;
}): Promise<VerifiedAnalysisReport> {
  return requestJson<VerifiedAnalysisReport>('/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
    timeoutMs: 70000,
  });
}

export async function analyzeFileRequest(params: {
  file: File;
  inputType: 'image' | 'document';
  language: SupportedLanguage;
  enableExternalVerification: boolean;
}): Promise<VerifiedAnalysisReport> {
  const formData = new FormData();
  formData.append('file', params.file);
  formData.append('inputType', params.inputType);
  formData.append('language', params.language);
  formData.append('enableExternalVerification', String(params.enableExternalVerification));

  return requestJson<VerifiedAnalysisReport>('/api/analyze', {
    method: 'POST',
    body: formData,
    timeoutMs: 70000,
  });
}

export async function verifyReportRequest(params: {
  analysis: GeminiAnalysis;
  sourceText: string;
  enableExternalVerification: boolean;
}): Promise<{
  emergencyAssessment: VerifiedAnalysisReport['emergencyAssessment'];
  promptInjectionAssessment: VerifiedAnalysisReport['promptInjectionAssessment'];
  verificationSummary: VerifiedAnalysisReport['verificationSummary'];
  analysis: GeminiAnalysis;
}> {
  return requestJson('/api/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
    timeoutMs: 70000,
  });
}

export async function translateReportRequest(params: {
  report: GeminiAnalysis;
  targetLanguage: SupportedLanguage;
}): Promise<{ analysis: GeminiAnalysis }> {
  return requestJson('/api/translate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
    timeoutMs: 70000,
  });
}

export async function fetchAccountSession(): Promise<{
  requestId: string;
  user: {
    uid: string;
    email: string | null;
    emailVerified: boolean;
    displayName: string | null;
    authProvider: string | null;
    preferredLanguage: SupportedLanguage;
  };
}> {
  return requestJson('/api/account/me', {
    method: 'GET',
    timeoutMs: 10000,
  });
}

export async function updateAccountProfileOnServer(params: {
  displayName: string;
  preferredLanguage: SupportedLanguage;
}): Promise<{ syncedToServerStore: boolean }> {
  return requestJson('/api/account/profile', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
    timeoutMs: 15000,
  });
}

export async function deleteAccountOnServer(): Promise<{ serverDataRemoved: boolean }> {
  return requestJson('/api/account/me', {
    method: 'DELETE',
    timeoutMs: 15000,
  });
}

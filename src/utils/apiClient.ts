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

async function requestJson<T>(
  path: string,
  init: RequestInit & { timeoutMs?: number } = {},
): Promise<T> {
  const { timeoutMs = 70000, ...fetchInit } = init;
  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(buildApiUrl(path), {
      ...fetchInit,
      signal: controller.signal,
    });

    const rawText = await response.text();
    let parsed: Record<string, unknown> | null = null;
    if (rawText) {
      try {
        parsed = JSON.parse(rawText) as Record<string, unknown>;
      } catch {
        parsed = null;
      }
    }

    if (!response.ok) {
      const serverMessage =
        parsed && typeof parsed.error === 'string' && parsed.error.trim().length > 0
          ? parsed.error
          : response.status === 504
          ? 'The request timed out at the server gateway. Try a shorter input or retry shortly.'
          : response.status === 502 || response.status === 503
          ? 'The LifeBridge AI service is temporarily unavailable. Please try again in a moment.'
          : response.status === 413
          ? 'The uploaded file exceeds the server size limit (10 MB).'
          : `Request failed (HTTP ${response.status}).`;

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
    if (error instanceof DOMException && error.name === 'AbortError') {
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

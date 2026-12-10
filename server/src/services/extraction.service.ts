import crypto from 'node:crypto';
import { sanitizeUntrustedText } from './safety.service.js';

export type SupportedUploadKind = 'image' | 'pdf' | 'txt';

export interface ValidatedUpload {
  safeId: string;
  kind: SupportedUploadKind;
  detectedMimeType: string;
  sizeBytes: number;
  buffer: Buffer;
}

export interface ExtractedDocumentContent {
  kind: SupportedUploadKind;
  detectedMimeType: string;
  extractedText: string | null;
  requiresMultimodalExtraction: boolean;
  extractionMethod: 'plain_text_utf8' | 'pdf_text_layer' | 'pdf_ocr_gemini' | 'image_vision_gemini';
  pageCount?: number;
}

export class UploadValidationError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(message: string, statusCode = 400, code = 'INVALID_UPLOAD') {
    super(message);
    this.name = 'UploadValidationError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function getMaxUploadBytes(): number {
  const mb = Number(process.env.MAX_UPLOAD_MB || '10');
  const safeMb = Number.isFinite(mb) && mb > 0 && mb <= 25 ? mb : 10;
  return safeMb * 1024 * 1024;
}

function detectMagicMimeType(buffer: Buffer): { kind: SupportedUploadKind; mime: string } | null {
  if (buffer.length >= 4) {
    // PDF: %PDF
    if (buffer[0] === 0x25 && buffer[1] === 0x50 && buffer[2] === 0x44 && buffer[3] === 0x46) {
      return { kind: 'pdf', mime: 'application/pdf' };
    }
    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    ) {
      return { kind: 'image', mime: 'image/png' };
    }
    // JPEG: FF D8 FF
    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
      return { kind: 'image', mime: 'image/jpeg' };
    }
    // WEBP: RIFF....WEBP
    if (
      buffer.length >= 12 &&
      buffer[0] === 0x52 &&
      buffer[1] === 0x49 &&
      buffer[2] === 0x46 &&
      buffer[3] === 0x46 &&
      buffer[8] === 0x57 &&
      buffer[9] === 0x45 &&
      buffer[10] === 0x42 &&
      buffer[11] === 0x50
    ) {
      return { kind: 'image', mime: 'image/webp' };
    }
  }
  return null;
}

function isLikelyPlainText(buffer: Buffer): boolean {
  if (buffer.length === 0) return false;
  // Reject files containing NUL bytes or excessive binary control bytes
  let controlCount = 0;
  const sampleLen = Math.min(buffer.length, 8192);
  for (let i = 0; i < sampleLen; i++) {
    const byte = buffer[i];
    if (byte === 0) return false;
    if (byte < 0x09 || (byte > 0x0d && byte < 0x20 && byte !== 0x1b)) {
      controlCount++;
    }
  }
  if (controlCount / sampleLen > 0.02) {
    return false;
  }
  try {
    const decoder = new TextDecoder('utf-8', { fatal: true });
    decoder.decode(buffer);
    return true;
  } catch {
    return false;
  }
}

export function validateUploadedFile(
  file: { buffer: Buffer; mimetype?: string; originalname?: string; size?: number } | undefined,
  allowedKinds: SupportedUploadKind[],
): ValidatedUpload {
  if (!file || !file.buffer || file.buffer.length === 0) {
    throw new UploadValidationError('No readable file was uploaded.', 400, 'EMPTY_UPLOAD');
  }

  const maxBytes = getMaxUploadBytes();
  if (file.buffer.length > maxBytes) {
    throw new UploadValidationError(
      `Uploaded file exceeds the maximum allowed size of ${Math.round(maxBytes / (1024 * 1024))} MB.`,
      413,
      'FILE_TOO_LARGE',
    );
  }

  const magic = detectMagicMimeType(file.buffer);
  if (magic) {
    if (!allowedKinds.includes(magic.kind)) {
      throw new UploadValidationError(
        `Detected file type (${magic.mime}) is not supported in this upload mode.`,
        415,
        'UNSUPPORTED_FILE_TYPE',
      );
    }
    return {
      safeId: `upload_${crypto.randomUUID()}`,
      kind: magic.kind,
      detectedMimeType: magic.mime,
      sizeBytes: file.buffer.length,
      buffer: file.buffer,
    };
  }

  // Fallback check only for TXT when allowed
  const declaredMime = (file.mimetype || '').toLowerCase();
  const isDeclaredTxt =
    declaredMime === 'text/plain' ||
    declaredMime === 'application/octet-stream' ||
    (file.originalname || '').toLowerCase().endsWith('.txt');

  if (allowedKinds.includes('txt') && isDeclaredTxt && isLikelyPlainText(file.buffer)) {
    return {
      safeId: `upload_${crypto.randomUUID()}`,
      kind: 'txt',
      detectedMimeType: 'text/plain',
      sizeBytes: file.buffer.length,
      buffer: file.buffer,
    };
  }

  throw new UploadValidationError(
    'Unsupported or unreadable file format. Supported formats: PNG, JPEG, WEBP images, PDF, and UTF-8 TXT documents.',
    415,
    'UNSUPPORTED_FILE_TYPE',
  );
}

export async function extractUploadContent(
  validated: ValidatedUpload,
): Promise<ExtractedDocumentContent> {
  if (validated.kind === 'image') {
    return {
      kind: 'image',
      detectedMimeType: validated.detectedMimeType,
      extractedText: null,
      requiresMultimodalExtraction: true,
      extractionMethod: 'image_vision_gemini',
    };
  }

  if (validated.kind === 'txt') {
    const raw = validated.buffer.toString('utf8');
    const clean = sanitizeUntrustedText(raw);
    if (clean.length < 10) {
      throw new UploadValidationError(
        'The uploaded text file contains too little readable content (minimum 10 characters).',
        422,
        'EXTRACTION_TOO_SHORT',
      );
    }
    return {
      kind: 'txt',
      detectedMimeType: 'text/plain',
      extractedText: clean.slice(0, 25000),
      requiresMultimodalExtraction: false,
      extractionMethod: 'plain_text_utf8',
    };
  }

  // PDF extraction using pdf-parse v2 (lazy-loaded so serverless cold starts & non-PDF requests
  // do not depend on pdfjs-dist / @napi-rs/canvas native bindings)
  let parser: { getText: () => Promise<{ text?: string; total?: number; pages?: unknown[] }>; destroy: () => Promise<void> } | null =
    null;
  let pdfModule: typeof import('pdf-parse') | null = null;
  try {
    pdfModule = await import('pdf-parse');
  } catch (importErr) {
    console.warn(
      '[LifeBridge PDF Extraction] pdf-parse runtime unavailable in this environment; routing PDF to Gemini multimodal OCR.',
      importErr instanceof Error ? importErr.message : String(importErr),
    );
    return {
      kind: 'pdf',
      detectedMimeType: 'application/pdf',
      extractedText: null,
      requiresMultimodalExtraction: true,
      extractionMethod: 'pdf_ocr_gemini',
    };
  }

  try {
    const { PDFParse } = pdfModule;
    parser = new PDFParse({ data: validated.buffer });
    const textResult = await parser.getText();
    const cleaned = sanitizeUntrustedText(textResult.text || '');
    const pageCount = textResult.total || textResult.pages?.length || 1;

    if (cleaned.length >= 30) {
      return {
        kind: 'pdf',
        detectedMimeType: 'application/pdf',
        extractedText: cleaned.slice(0, 25000),
        requiresMultimodalExtraction: false,
        extractionMethod: 'pdf_text_layer',
        pageCount,
      };
    }

    // Scanned / image-only PDF: hand off explicitly to Gemini multimodal PDF OCR
    return {
      kind: 'pdf',
      detectedMimeType: 'application/pdf',
      extractedText: null,
      requiresMultimodalExtraction: true,
      extractionMethod: 'pdf_ocr_gemini',
      pageCount,
    };
  } catch (error) {
    const errName = error instanceof Error ? error.name : '';
    const errMessage = error instanceof Error ? error.message : String(error);
    const isPdfFormatOrPasswordError =
      /InvalidPDFException|FormatError|PasswordException|UnknownErrorException/i.test(errName) ||
      /invalid pdf|password|encrypted|corrupt|xref|trailer|header/i.test(errMessage);

    if (isPdfFormatOrPasswordError) {
      throw new UploadValidationError(
        'Unable to parse the uploaded PDF file. The file may be corrupted, encrypted, or password-protected.',
        422,
        'PDF_EXTRACTION_FAILED',
      );
    }

    // Serverless environment errors (e.g., DOMMatrix/canvas/worker constraints) fall back to Gemini PDF OCR
    console.warn(
      '[LifeBridge PDF Extraction] Local PDF text-layer parser failed; falling back to Gemini multimodal OCR.',
      errMessage,
    );
    return {
      kind: 'pdf',
      detectedMimeType: 'application/pdf',
      extractedText: null,
      requiresMultimodalExtraction: true,
      extractionMethod: 'pdf_ocr_gemini',
    };
  } finally {
    if (parser) {
      await parser.destroy().catch(() => {});
    }
  }
}

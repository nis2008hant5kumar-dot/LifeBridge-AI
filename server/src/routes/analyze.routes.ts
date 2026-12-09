import { Router, type NextFunction, type Request, type Response } from 'express';
import { requireFirebaseAuth, requireVerifiedEmail } from '../middleware/auth.js';
import { memoryUpload } from '../middleware/security.js';
import {
  AnalyzeTextRequestSchema,
  LanguageEnum,
  TranslateRequestSchema,
  VerifyRequestSchema,
  type VerifiedAnalysisReport,
} from '../schemas/analysis.schema.js';
import {
  extractUploadContent,
  validateUploadedFile,
  type SupportedUploadKind,
} from '../services/extraction.service.js';
import {
  analyzeTextWithGemini,
  checkClaimsWithGoogleSearchGrounding,
  extractAndAnalyzeBinaryWithGemini,
  translateAnalysisWithGemini,
  type GroundingCheckResult,
} from '../services/gemini.service.js';
import {
  assessEmergencyAndSafety,
  detectPromptInjection,
  sanitizeUntrustedText,
} from '../services/safety.service.js';
import { verifyAnalysisResult } from '../services/verification.service.js';

export const analyzeRouter = Router();

function maybeUploadMiddleware(req: Request, res: Response, next: NextFunction): void {
  const contentType = req.headers['content-type'] || '';
  if (contentType.includes('multipart/form-data')) {
    memoryUpload.single('file')(req, res, next);
    return;
  }
  next();
}

function isExternalVerificationAllowed(requested: boolean): boolean {
  return requested && process.env.ENABLE_EXTERNAL_VERIFICATION === 'true';
}

analyzeRouter.post(
  '/analyze',
  requireFirebaseAuth,
  requireVerifiedEmail,
  maybeUploadMiddleware,
  async (req, res, next) => {
  const requestId = req.requestId || 'unknown';
  try {
    const isMultipart = Boolean(req.file || (req.headers['content-type'] || '').includes('multipart/form-data'));

    if (isMultipart) {
      const mode = String(req.body?.inputType || 'document');
      const allowedKinds: SupportedUploadKind[] =
        mode === 'image' ? ['image'] : ['pdf', 'txt'];

      const languageParsed = LanguageEnum.safeParse(req.body?.language || 'en');
      const language = languageParsed.success ? languageParsed.data : 'en';
      const requestedExternal =
        req.body?.enableExternalVerification === 'true' ||
        req.body?.enableExternalVerification === true;

      const validatedUpload = validateUploadedFile(req.file, allowedKinds);
      const extracted = await extractUploadContent(validatedUpload);

      let sourceText = extracted.extractedText || '';
      let rawAnalysis;

      if (extracted.requiresMultimodalExtraction) {
        const result = await extractAndAnalyzeBinaryWithGemini({
          buffer: validatedUpload.buffer,
          mimeType: extracted.detectedMimeType,
          kind: extracted.kind === 'image' ? 'image' : 'pdf',
          language,
        });
        sourceText = result.extractedText;
        rawAnalysis = result.analysis;
      } else {
        rawAnalysis = await analyzeTextWithGemini({
          text: sourceText,
          language,
        });
      }

      const emergencyAssessment = assessEmergencyAndSafety(sourceText);
      const promptInjectionAssessment = detectPromptInjection(sourceText);

      const externalAllowed = isExternalVerificationAllowed(requestedExternal);
      let groundingResults: GroundingCheckResult[] | undefined;

      if (externalAllowed) {
        const claimsToCheck = rawAnalysis.sourceFacts.slice(0, 3).map((f) => f.claim);
        const locationHint = rawAnalysis.locations[0]?.name;
        groundingResults = await checkClaimsWithGoogleSearchGrounding(claimsToCheck, locationHint);
      }

      const { verifiedAnalysis, verificationSummary } = verifyAnalysisResult({
        rawAnalysis,
        sourceText,
        emergencyAssessment,
        promptInjectionAssessment,
        externalOptions: {
          enabled: requestedExternal,
          available: externalAllowed,
          groundingResults,
        },
      });

      const report: VerifiedAnalysisReport = {
        requestId,
        analyzedAt: new Date().toISOString(),
        inputType: mode === 'image' ? 'image' : 'document',
        language,
        extractedTextPreview: sourceText.slice(0, 2500),
        extractionMethod: extracted.extractionMethod,
        emergencyAssessment,
        promptInjectionAssessment,
        verificationSummary,
        analysis: verifiedAnalysis,
      };

      res.status(200).json(report);
      return;
    }

    // JSON text / voice input flow
    const parsedBody = AnalyzeTextRequestSchema.safeParse(req.body);
    if (!parsedBody.success) {
      res.status(400).json({
        error: parsedBody.error.issues[0]?.message || 'Invalid text analysis payload.',
        code: 'INVALID_INPUT',
        requestId,
      });
      return;
    }

    const cleanText = sanitizeUntrustedText(parsedBody.data.text);
    if (cleanText.length < 10) {
      res.status(400).json({
        error: 'Submitted text must contain at least 10 readable characters.',
        code: 'INPUT_TOO_SHORT',
        requestId,
      });
      return;
    }

    const emergencyAssessment = assessEmergencyAndSafety(cleanText);
    const promptInjectionAssessment = detectPromptInjection(cleanText);

    const rawAnalysis = await analyzeTextWithGemini({
      text: cleanText,
      language: parsedBody.data.language,
    });

    const externalAllowed = isExternalVerificationAllowed(
      parsedBody.data.enableExternalVerification,
    );
    let groundingResults: GroundingCheckResult[] | undefined;

    if (externalAllowed) {
      const claimsToCheck = rawAnalysis.sourceFacts.slice(0, 3).map((f) => f.claim);
      const locationHint = rawAnalysis.locations[0]?.name;
      groundingResults = await checkClaimsWithGoogleSearchGrounding(claimsToCheck, locationHint);
    }

    const { verifiedAnalysis, verificationSummary } = verifyAnalysisResult({
      rawAnalysis,
      sourceText: cleanText,
      emergencyAssessment,
      promptInjectionAssessment,
      externalOptions: {
        enabled: parsedBody.data.enableExternalVerification,
        available: externalAllowed,
        groundingResults,
      },
    });

    const report: VerifiedAnalysisReport = {
      requestId,
      analyzedAt: new Date().toISOString(),
      inputType: parsedBody.data.inputType,
      language: parsedBody.data.language,
      extractedTextPreview: cleanText.slice(0, 2500),
      extractionMethod:
        parsedBody.data.inputType === 'voice' ? 'browser_speech_transcript' : 'direct_text_input',
      emergencyAssessment,
      promptInjectionAssessment,
      verificationSummary,
      analysis: verifiedAnalysis,
    };

    res.status(200).json(report);
  } catch (error) {
    next(error);
  }
});

analyzeRouter.post(
  '/verify',
  requireFirebaseAuth,
  requireVerifiedEmail,
  async (req, res, next) => {
  const requestId = req.requestId || 'unknown';
  try {
    const parsed = VerifyRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid verification request payload.',
        code: 'INVALID_INPUT',
        requestId,
      });
      return;
    }

    const cleanSource = sanitizeUntrustedText(parsed.data.sourceText);
    const emergencyAssessment = assessEmergencyAndSafety(cleanSource);
    const promptInjectionAssessment = detectPromptInjection(cleanSource);

    const externalAllowed = isExternalVerificationAllowed(
      parsed.data.enableExternalVerification,
    );
    let groundingResults: GroundingCheckResult[] | undefined;

    if (externalAllowed) {
      const claimsToCheck = parsed.data.analysis.sourceFacts.slice(0, 3).map((f) => f.claim);
      const locationHint = parsed.data.analysis.locations[0]?.name;
      groundingResults = await checkClaimsWithGoogleSearchGrounding(claimsToCheck, locationHint);
    }

    const { verifiedAnalysis, verificationSummary } = verifyAnalysisResult({
      rawAnalysis: parsed.data.analysis,
      sourceText: cleanSource,
      emergencyAssessment,
      promptInjectionAssessment,
      externalOptions: {
        enabled: parsed.data.enableExternalVerification,
        available: externalAllowed,
        groundingResults,
      },
    });

    res.status(200).json({
      requestId,
      verifiedAt: new Date().toISOString(),
      emergencyAssessment,
      promptInjectionAssessment,
      verificationSummary,
      analysis: verifiedAnalysis,
    });
  } catch (error) {
    next(error);
  }
});

analyzeRouter.post(
  '/translate',
  requireFirebaseAuth,
  requireVerifiedEmail,
  async (req, res, next) => {
  const requestId = req.requestId || 'unknown';
  try {
    const parsed = TranslateRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid translation request payload.',
        code: 'INVALID_INPUT',
        requestId,
      });
      return;
    }

    const translatedAnalysis = await translateAnalysisWithGemini(
      parsed.data.report,
      parsed.data.targetLanguage,
    );

    res.status(200).json({
      requestId,
      translatedAt: new Date().toISOString(),
      targetLanguage: parsed.data.targetLanguage,
      translationNotice:
        'Translated for readability only. Translation does not alter verification status or confirm claims.',
      analysis: translatedAnalysis,
    });
  } catch (error) {
    next(error);
  }
});

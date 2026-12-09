import { z } from 'zod';

export const CategoryEnum = z.enum([
  'emergency',
  'public_notice',
  'government_document',
  'health_information',
  'education',
  'community_issue',
  'general',
]);

export const PriorityEnum = z.enum(['critical', 'high', 'medium', 'low']);

export const ActionBucketEnum = z.enum([
  'do_now',
  'do_next',
  'follow_up',
  'needs_confirmation',
]);

export const SourceFactStatusEnum = z.enum(['extracted', 'ambiguous', 'missing']);

export const VerificationStatusEnum = z.enum([
  'verified',
  'partially_verified',
  'unverified',
  'contradicted',
]);

export const ActionVerificationStatusEnum = z.enum([
  'verified',
  'partially_verified',
  'unverified',
]);

export const ConfidenceLevelEnum = z.enum(['high', 'medium', 'low']);

export const LanguageEnum = z.enum(['en', 'hi']);

export const SourceFactSchema = z.object({
  claim: z.string().min(1),
  sourceEvidence: z.string().nullable(),
  status: SourceFactStatusEnum,
  isInterpretation: z.boolean().default(false),
});

export const ImportantDateSchema = z.object({
  label: z.string().min(1),
  dateText: z.string().min(1),
  isoDate: z.string().nullable(),
  sourceEvidence: z.string().nullable(),
});

export const LocationItemSchema = z.object({
  name: z.string().min(1),
  context: z.string().min(1),
  sourceEvidence: z.string().nullable(),
});

export const OrganizationItemSchema = z.object({
  name: z.string().min(1),
  role: z.string().min(1),
  contactInfo: z.string().nullable(),
});

export const PotentialRiskSchema = z.object({
  risk: z.string().min(1),
  severity: PriorityEnum,
  sourceEvidence: z.string().nullable(),
});

export const VerificationResultItemSchema = z.object({
  claim: z.string().min(1),
  status: VerificationStatusEnum,
  method: z
    .enum(['source_comparison', 'deterministic_check', 'external_source', 'unavailable'])
    .default('source_comparison'),
  evidence: z.string().min(1),
  sourceReference: z.string().nullable().default(null),
  sourceUrl: z.string().nullable().default(null),
  retrievedAt: z.string().nullable().default(null),
  confidenceNote: z.string().default(''),
});

export const ActionItemSchema = z.object({
  id: z.string().min(1).optional(),
  title: z.string().min(1),
  description: z.string().min(1),
  priority: PriorityEnum,
  bucket: ActionBucketEnum.optional(),
  reason: z.string().min(1),
  supportingEvidence: z.string().nullable().default(null),
  deadline: z.string().nullable(),
  status: z.enum(['pending', 'completed']).default('pending'),
  verificationStatus: ActionVerificationStatusEnum,
  safetyNote: z.string().nullable().default(null),
});

export const OfficialSourceRecommendationSchema = z.object({
  name: z.string().min(1),
  guidance: z.string().min(1),
  officialDomainHint: z.string().nullable().default(null),
});

export const GeminiAnalysisSchema = z.object({
  reportTitle: z.string().min(1),
  category: CategoryEnum,
  summary: z.string().min(1),
  sourceFacts: z.array(SourceFactSchema),
  importantDates: z.array(ImportantDateSchema),
  locations: z.array(LocationItemSchema),
  organizations: z.array(OrganizationItemSchema).default([]),
  potentialRisks: z.array(PotentialRiskSchema),
  verificationResults: z.array(VerificationResultItemSchema),
  actionItems: z.array(ActionItemSchema),
  missingInformation: z.array(z.string()),
  recommendedOfficialSources: z.array(OfficialSourceRecommendationSchema),
  safetyDisclaimer: z.string().min(1),
  overallConfidence: ConfidenceLevelEnum,
});

export const EmergencyAssessmentSchema = z.object({
  detected: z.boolean(),
  severity: z.enum(['immediate_danger', 'urgent_caution', 'indeterminate', 'none']),
  indicators: z.array(z.string()),
  guidance: z.string(),
  medicalLegalNotice: z.string().nullable(),
  disclaimer: z.string(),
});

export const PromptInjectionAssessmentSchema = z.object({
  detected: z.boolean(),
  patterns: z.array(z.string()),
  handledSafely: z.boolean(),
});

export const VerificationSummarySchema = z.object({
  verifiedCount: z.number().int().nonnegative(),
  partiallyVerifiedCount: z.number().int().nonnegative(),
  unverifiedCount: z.number().int().nonnegative(),
  contradictedCount: z.number().int().nonnegative(),
  externalVerificationAttempted: z.boolean(),
  externalVerificationAvailable: z.boolean(),
  externalSourcesChecked: z.number().int().nonnegative(),
  deterministicFlags: z.array(z.string()),
  contradictionsDetected: z.array(z.string()),
  fabricatedCitationsBlocked: z.number().int().nonnegative(),
  summaryNote: z.string(),
});

export const VerifiedAnalysisReportSchema = z.object({
  requestId: z.string().min(1),
  analyzedAt: z.string().min(1),
  inputType: z.enum(['text', 'image', 'document', 'voice']),
  language: LanguageEnum,
  extractedTextPreview: z.string(),
  extractionMethod: z.string(),
  emergencyAssessment: EmergencyAssessmentSchema,
  promptInjectionAssessment: PromptInjectionAssessmentSchema,
  verificationSummary: VerificationSummarySchema,
  analysis: GeminiAnalysisSchema,
});

export const AnalyzeTextRequestSchema = z.object({
  text: z
    .string()
    .trim()
    .min(10, 'Please enter at least 10 characters of information to analyze.')
    .max(25000, 'Input text must be 25,000 characters or fewer.'),
  inputType: z.enum(['text', 'voice']).default('text'),
  language: LanguageEnum.default('en'),
  enableExternalVerification: z.boolean().default(false),
});

export const VerifyRequestSchema = z.object({
  analysis: GeminiAnalysisSchema,
  sourceText: z.string().max(30000).default(''),
  enableExternalVerification: z.boolean().default(false),
});

export const TranslateRequestSchema = z.object({
  report: GeminiAnalysisSchema,
  targetLanguage: LanguageEnum,
});

export type GeminiAnalysis = z.infer<typeof GeminiAnalysisSchema>;
export type SourceFact = z.infer<typeof SourceFactSchema>;
export type ImportantDate = z.infer<typeof ImportantDateSchema>;
export type VerificationResultItem = z.infer<typeof VerificationResultItemSchema>;
export type ActionItem = z.infer<typeof ActionItemSchema>;
export type EmergencyAssessment = z.infer<typeof EmergencyAssessmentSchema>;
export type PromptInjectionAssessment = z.infer<typeof PromptInjectionAssessmentSchema>;
export type VerificationSummary = z.infer<typeof VerificationSummarySchema>;
export type VerifiedAnalysisReport = z.infer<typeof VerifiedAnalysisReportSchema>;
export type SupportedLanguage = z.infer<typeof LanguageEnum>;

export type CategoryType =
  | 'emergency'
  | 'public_notice'
  | 'government_document'
  | 'health_information'
  | 'education'
  | 'community_issue'
  | 'general';

export type PriorityLevel = 'critical' | 'high' | 'medium' | 'low';
export type ActionBucket = 'do_now' | 'do_next' | 'follow_up' | 'needs_confirmation';
export type VerificationStatus = 'verified' | 'partially_verified' | 'unverified' | 'contradicted';
export type ActionVerificationStatus = 'verified' | 'partially_verified' | 'unverified';
export type ConfidenceLevel = 'high' | 'medium' | 'low';
export type SupportedLanguage = 'en' | 'hi';

export interface SourceFact {
  claim: string;
  sourceEvidence: string | null;
  status: 'extracted' | 'ambiguous' | 'missing';
  isInterpretation: boolean;
}

export interface ImportantDate {
  label: string;
  dateText: string;
  isoDate: string | null;
  sourceEvidence: string | null;
}

export interface LocationItem {
  name: string;
  context: string;
  sourceEvidence: string | null;
}

export interface OrganizationItem {
  name: string;
  role: string;
  contactInfo: string | null;
}

export interface PotentialRisk {
  risk: string;
  severity: PriorityLevel;
  sourceEvidence: string | null;
}

export interface VerificationResultItem {
  claim: string;
  status: VerificationStatus;
  method: 'source_comparison' | 'deterministic_check' | 'external_source' | 'unavailable';
  evidence: string;
  sourceReference: string | null;
  sourceUrl: string | null;
  retrievedAt: string | null;
  confidenceNote: string;
}

export interface ActionItem {
  id?: string;
  title: string;
  description: string;
  priority: PriorityLevel;
  bucket?: ActionBucket;
  reason: string;
  supportingEvidence: string | null;
  deadline: string | null;
  status: 'pending' | 'completed';
  verificationStatus: ActionVerificationStatus;
  safetyNote: string | null;
}

export interface OfficialSourceRecommendation {
  name: string;
  guidance: string;
  officialDomainHint: string | null;
}

export interface GeminiAnalysis {
  reportTitle: string;
  category: CategoryType;
  summary: string;
  sourceFacts: SourceFact[];
  importantDates: ImportantDate[];
  locations: LocationItem[];
  organizations: OrganizationItem[];
  potentialRisks: PotentialRisk[];
  verificationResults: VerificationResultItem[];
  actionItems: ActionItem[];
  missingInformation: string[];
  recommendedOfficialSources: OfficialSourceRecommendation[];
  safetyDisclaimer: string;
  overallConfidence: ConfidenceLevel;
}

export interface EmergencyAssessment {
  detected: boolean;
  severity: 'immediate_danger' | 'urgent_caution' | 'indeterminate' | 'none';
  indicators: string[];
  guidance: string;
  medicalLegalNotice: string | null;
  disclaimer: string;
}

export interface PromptInjectionAssessment {
  detected: boolean;
  patterns: string[];
  handledSafely: boolean;
}

export interface VerificationSummary {
  verifiedCount: number;
  partiallyVerifiedCount: number;
  unverifiedCount: number;
  contradictedCount: number;
  externalVerificationAttempted: boolean;
  externalVerificationAvailable: boolean;
  externalSourcesChecked: number;
  deterministicFlags: string[];
  contradictionsDetected: string[];
  fabricatedCitationsBlocked: number;
  summaryNote: string;
}

export interface VerifiedAnalysisReport {
  requestId: string;
  analyzedAt: string;
  inputType: 'text' | 'image' | 'document' | 'voice';
  language: SupportedLanguage;
  extractedTextPreview: string;
  extractionMethod: string;
  emergencyAssessment: EmergencyAssessment;
  promptInjectionAssessment: PromptInjectionAssessment;
  verificationSummary: VerificationSummary;
  analysis: GeminiAnalysis;
}

export interface SavedReportEntry {
  id: string;
  savedAt: string;
  report: VerifiedAnalysisReport;
}

export interface HealthStatus {
  status: string;
  service: string;
  model: string;
  modelConfigured: boolean;
  externalVerificationAvailable: boolean;
  timestamp: string;
}

export type NavSection =
  | 'dashboard'
  | 'analyze'
  | 'verification'
  | 'checklist'
  | 'saved'
  | 'how_it_works'
  | 'privacy'
  | 'settings'
  | 'profile';

export type AuthRoute =
  | 'login'
  | 'signup'
  | 'forgot-password'
  | 'reset-password'
  | 'verify-email';

export interface UserProfileSummary {
  uid: string;
  email: string;
  displayName: string;
  emailVerified: boolean;
  authProvider: 'password' | 'google.com';
  linkedProviders: string[];
  hasPasswordProvider: boolean;
  hasGoogleProvider: boolean;
  photoURL: string | null;
}

export type TextScale = 'standard' | 'large' | 'xlarge';

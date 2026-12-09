import {
  GeminiAnalysisSchema,
  type ActionItem,
  type EmergencyAssessment,
  type GeminiAnalysis,
  type PromptInjectionAssessment,
  type VerificationResultItem,
  type VerificationSummary,
} from '../schemas/analysis.schema.js';
import type { GroundingCheckResult } from './gemini.service.js';

const AUTHORITATIVE_DOMAIN_PATTERNS = [
  /\.gov(\.[a-z]{2})?$/i,
  /\.edu(\.[a-z]{2})?$/i,
  /\.mil$/i,
  /\.int$/i,
  /\.nic\.in$/i,
  /(^|\.)who\.int$/i,
  /(^|\.)cdc\.gov$/i,
  /(^|\.)fema\.gov$/i,
  /(^|\.)weather\.gov$/i,
  /(^|\.)redcross\.org$/i,
];

function normalizeForMatch(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isEvidenceGroundedInSource(evidence: string | null, sourceText: string): boolean {
  if (!evidence || !sourceText) return false;
  const normSource = normalizeForMatch(sourceText);
  const normEvidence = normalizeForMatch(evidence);
  if (normEvidence.length < 4) return false;
  if (normSource.includes(normEvidence)) return true;

  // Fallback token-overlap check (requires >= 70% of meaningful tokens to appear in source)
  const tokens = normEvidence.split(' ').filter((t) => t.length >= 3);
  if (tokens.length === 0) return false;
  const matched = tokens.filter((t) => normSource.includes(t));
  return matched.length / tokens.length >= 0.7;
}

export function isAuthoritativeUrl(urlString: string | null): boolean {
  if (!urlString) return false;
  try {
    const parsed = new URL(urlString);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    return AUTHORITATIVE_DOMAIN_PATTERNS.some((pattern) => pattern.test(parsed.hostname));
  } catch {
    return false;
  }
}

export interface SourceComparisonResult {
  analysis: GeminiAnalysis;
  fabricatedCitationsBlocked: number;
  ungroundedFactsCount: number;
}

/**
 * Stage 1: Compare every extracted fact, date, location, and evidence quote
 * strictly against the original submitted source text. Strips ungrounded/fabricated citations.
 */
export function compareClaimsWithSource(
  rawAnalysis: GeminiAnalysis,
  sourceText: string,
): SourceComparisonResult {
  const analysis: GeminiAnalysis = structuredClone(rawAnalysis);
  let fabricatedCitationsBlocked = 0;
  let ungroundedFactsCount = 0;

  analysis.sourceFacts = analysis.sourceFacts.map((fact) => {
    if (!fact.sourceEvidence) {
      ungroundedFactsCount++;
      return {
        ...fact,
        status: fact.status === 'extracted' ? 'ambiguous' : fact.status,
      };
    }

    const grounded = isEvidenceGroundedInSource(fact.sourceEvidence, sourceText);
    if (!grounded) {
      fabricatedCitationsBlocked++;
      ungroundedFactsCount++;
      return {
        ...fact,
        sourceEvidence: null,
        status: 'ambiguous',
        isInterpretation: true,
      };
    }
    return fact;
  });

  analysis.importantDates = analysis.importantDates.map((d) => {
    if (d.sourceEvidence && !isEvidenceGroundedInSource(d.sourceEvidence, sourceText)) {
      fabricatedCitationsBlocked++;
      return { ...d, sourceEvidence: null };
    }
    return d;
  });

  // Never trust model-invented verificationResults URLs from Stage 1
  analysis.verificationResults = analysis.verificationResults.map((vr) => {
    if (vr.sourceUrl) {
      fabricatedCitationsBlocked++;
    }
    const downgradesSelfVerified = vr.status === 'verified' && vr.method !== 'source_comparison';
    return {
      ...vr,
      sourceUrl: null,
      retrievedAt: null,
      status: downgradesSelfVerified ? 'unverified' : vr.status,
      method: vr.method === 'external_source' ? 'source_comparison' : vr.method,
    };
  });

  return {
    analysis,
    fabricatedCitationsBlocked,
    ungroundedFactsCount,
  };
}

export interface DeterministicCheckResult {
  flags: string[];
  contradictions: string[];
  verifiedDatesCount: number;
}

/**
 * Stage 2: Deterministic checks on dates, contact details, URLs, and contradictory statements.
 */
export function runDeterministicChecks(
  analysis: GeminiAnalysis,
  sourceText: string,
): DeterministicCheckResult {
  const flags: string[] = [];
  const contradictions: string[] = [];
  let verifiedDatesCount = 0;

  const normSource = normalizeForMatch(sourceText);

  // 1. Validate important dates
  for (const item of analysis.importantDates) {
    if (item.isoDate) {
      const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(item.isoDate);
      if (!match) {
        flags.push(`Unusual ISO date format for "${item.label}": ${item.isoDate}`);
      } else {
        const year = Number(match[1]);
        const month = Number(match[2]);
        const day = Number(match[3]);
        const parsed = new Date(Date.UTC(year, month - 1, day));
        const validCalendarDate =
          parsed.getUTCFullYear() === year &&
          parsed.getUTCMonth() === month - 1 &&
          parsed.getUTCDate() === day;

        if (!validCalendarDate) {
          contradictions.push(`Invalid calendar date extracted for "${item.label}": ${item.isoDate}`);
        } else {
          verifiedDatesCount++;
        }
      }
    }

    // Check ambiguous slash dates like 04/05/2026
    if (/\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/.test(item.dateText)) {
      flags.push(
        `Numeric slash date "${item.dateText}" (${item.label}) could be ambiguous between MM/DD and DD/MM.`,
      );
    }

    if (item.dateText && !normSource.includes(normalizeForMatch(item.dateText))) {
      // Allow partial digit match (e.g., "May 15")
      const digits = item.dateText.match(/\d+/g) || [];
      const digitsPresent = digits.every((d) => sourceText.includes(d));
      if (!digitsPresent) {
        contradictions.push(
          `Extracted date "${item.dateText}" for "${item.label}" does not match numbers in the source text.`,
        );
      }
    }
  }

  // 2. Validate organization contact info appears in source text
  for (const org of analysis.organizations) {
    if (org.contactInfo) {
      const digits = org.contactInfo.replace(/\D/g, '');
      const hasEmail = org.contactInfo.includes('@');
      if (digits.length >= 6) {
        const sourceDigits = sourceText.replace(/\D/g, '');
        if (!sourceDigits.includes(digits)) {
          contradictions.push(
            `Contact number for "${org.name}" (${org.contactInfo}) was not found verbatim in the source.`,
          );
        }
      } else if (hasEmail && !sourceText.toLowerCase().includes(org.contactInfo.toLowerCase())) {
        contradictions.push(
          `Email address for "${org.name}" (${org.contactInfo}) was not found verbatim in the source.`,
        );
      }
    }
  }

  // 3. Detect internal contradictions across date labels or source text cues
  const dateMap = new Map<string, Set<string>>();
  for (const d of analysis.importantDates) {
    const key = normalizeForMatch(d.label);
    if (!dateMap.has(key)) dateMap.set(key, new Set());
    dateMap.get(key)!.add(normalizeForMatch(d.dateText));
  }
  for (const [label, dates] of dateMap.entries()) {
    if (dates.size > 1) {
      contradictions.push(
        `Conflicting dates detected for "${label}": ${Array.from(dates).join(' vs. ')}.`,
      );
    }
  }

  if (/\b(mandatory|required)\b/i.test(sourceText) && /\b(optional|not required)\b/i.test(sourceText)) {
    flags.push('Source text contains both mandatory and optional language; confirm exact requirements.');
  }

  if (
    /\b(free|no fee)\b/i.test(sourceText) &&
    /(?:^|\s)(?:\$|rs\.?|inr)\s*\d+|\b(?:fee of|payment of)\s*(?:\$|rs\.?|inr)?\s*\d+/i.test(
      sourceText,
    )
  ) {
    flags.push('Source text mentions both free/no-fee and a monetary fee; verify which applies.');
  }

  // 4. Inspect model-provided verification results for contradictions
  for (const vr of analysis.verificationResults) {
    if (vr.status === 'contradicted') {
      contradictions.push(`Contradicted claim: ${vr.claim}`);
    }
  }

  return {
    flags,
    contradictions,
    verifiedDatesCount,
  };
}

export interface ExternalVerificationOptions {
  enabled: boolean;
  available: boolean;
  groundingResults?: GroundingCheckResult[];
}

/**
 * Stage 3: Build transparent verification results using either real external grounding chunks
 * or explicitly marking external checks as "Not independently verified".
 */
export function runExternalSourceChecks(
  analysis: GeminiAnalysis,
  sourceText: string,
  deterministic: DeterministicCheckResult,
  externalOptions: ExternalVerificationOptions,
): { verificationResults: VerificationResultItem[]; externalSourcesChecked: number } {
  const results: VerificationResultItem[] = [];
  let externalSourcesChecked = 0;

  // Keep verified source-comparison entries ONLY when backed by real source text
  for (const fact of analysis.sourceFacts) {
    const grounded = !fact.isInterpretation && isEvidenceGroundedInSource(fact.sourceEvidence, sourceText);

    if (deterministic.contradictions.some((c) => c.toLowerCase().includes(fact.claim.slice(0, 20).toLowerCase()))) {
      results.push({
        claim: fact.claim,
        status: 'contradicted',
        method: 'deterministic_check',
        evidence: 'Contradictory details were detected when cross-checking this claim against the source.',
        sourceReference: 'Submitted source text',
        sourceUrl: null,
        retrievedAt: null,
        confidenceNote: 'Requires direct human confirmation before acting.',
      });
      continue;
    }

    if (grounded) {
      results.push({
        claim: fact.claim,
        status: 'partially_verified',
        method: 'source_comparison',
        evidence: `Matches submitted source quote: "${fact.sourceEvidence}"`,
        sourceReference: 'Submitted source text (internal match only)',
        sourceUrl: null,
        retrievedAt: null,
        confidenceNote: 'Present in submitted text, but not independently verified externally.',
      });
    } else {
      results.push({
        claim: fact.claim,
        status: 'unverified',
        method: 'unavailable',
        evidence: fact.isInterpretation
          ? 'Inferred interpretation rather than an explicit verbatim quote. Not independently verified.'
          : 'No matching verbatim evidence found in the submitted text. Not independently verified.',
        sourceReference: null,
        sourceUrl: null,
        retrievedAt: null,
        confidenceNote: 'Confirm against an official source.',
      });
    }
  }

  // Merge real external grounding results if performed
  if (externalOptions.enabled && externalOptions.available && externalOptions.groundingResults) {
    for (const g of externalOptions.groundingResults) {
      const authoritativeSources = g.sources.filter((s) => isAuthoritativeUrl(s.url));
      const bestSource = authoritativeSources[0] ?? g.sources[0] ?? null;
      externalSourcesChecked += g.sources.length;

      if (g.supported && authoritativeSources.length > 0 && bestSource) {
        results.push({
          claim: g.claim,
          status: 'verified',
          method: 'external_source',
          evidence: g.summary,
          sourceReference: bestSource.title,
          sourceUrl: bestSource.url,
          retrievedAt: g.retrievedAt,
          confidenceNote: 'Corroborated by an authoritative external source.',
        });
      } else if (g.supported && bestSource) {
        results.push({
          claim: g.claim,
          status: 'partially_verified',
          method: 'external_source',
          evidence: g.summary,
          sourceReference: bestSource.title,
          sourceUrl: bestSource.url,
          retrievedAt: g.retrievedAt,
          confidenceNote: 'Found in web search results, but domain is not a recognized government/institutional authority.',
        });
      } else {
        results.push({
          claim: g.claim,
          status: 'unverified',
          method: 'external_source',
          evidence: 'Not independently verified — no corroborating external source was retrieved.',
          sourceReference: null,
          sourceUrl: null,
          retrievedAt: g.retrievedAt,
          confidenceNote: 'Check official channels directly.',
        });
      }
    }
  } else if (results.length === 0) {
    results.push({
      claim: analysis.reportTitle,
      status: 'unverified',
      method: 'unavailable',
      evidence: 'Not independently verified — external source verification is disabled or unavailable.',
      sourceReference: null,
      sourceUrl: null,
      retrievedAt: null,
      confidenceNote: 'Verify key facts with the issuing organization.',
    });
  }

  // Surface any deterministic contradictions explicitly
  for (const contradiction of deterministic.contradictions) {
    results.push({
      claim: contradiction,
      status: 'contradicted',
      method: 'deterministic_check',
      evidence: contradiction,
      sourceReference: 'Deterministic consistency check',
      sourceUrl: null,
      retrievedAt: null,
      confidenceNote: 'Resolve this conflict before taking irreversible action.',
    });
  }

  return {
    verificationResults: results,
    externalSourcesChecked,
  };
}

/**
 * Stage 4: Action eligibility gate & final safety assessment.
 * Only grants "verified" when real corroborating evidence was obtained and checked.
 */
export function evaluateActionEligibilityAndSafety(
  analysis: GeminiAnalysis,
  verificationResults: VerificationResultItem[],
  sourceText: string,
  deterministic: DeterministicCheckResult,
  emergencyAssessment: EmergencyAssessment,
  promptInjectionAssessment: PromptInjectionAssessment,
): {
  actionItems: ActionItem[];
  overallConfidence: 'high' | 'medium' | 'low';
} {
  const hasExternalVerified = verificationResults.some((v) => v.status === 'verified');
  const hasContradictions = deterministic.contradictions.length > 0;

  const gatedActions: ActionItem[] = analysis.actionItems.map((action, index) => {
    const id = action.id?.trim() || `action_${index + 1}`;
    const evidenceGrounded = isEvidenceGroundedInSource(action.supportingEvidence, sourceText);

    let verificationStatus: 'verified' | 'partially_verified' | 'unverified' = 'unverified';
    let bucket = action.bucket || 'do_next';
    let safetyNote = action.safetyNote ?? null;

    if (promptInjectionAssessment.detected || hasContradictions) {
      verificationStatus = 'unverified';
      bucket = 'needs_confirmation';
      safetyNote =
        safetyNote ||
        'Flagged for confirmation because contradictions or suspicious instructions were detected in the input.';
    } else if (
      hasExternalVerified &&
      evidenceGrounded &&
      verificationResults.some(
        (v) =>
          v.status === 'verified' &&
          normalizeForMatch(v.claim)
            .split(' ')
            .some((w) => w.length > 4 && normalizeForMatch(action.title + ' ' + action.description).includes(w)),
      )
    ) {
      verificationStatus = 'verified';
    } else if (evidenceGrounded && action.verificationStatus !== 'unverified') {
      verificationStatus = 'partially_verified';
    } else {
      verificationStatus = 'unverified';
      if (action.priority === 'critical' || action.priority === 'high') {
        bucket = 'needs_confirmation';
      }
    }

    if (emergencyAssessment.severity === 'immediate_danger' && !safetyNote) {
      safetyNote =
        'If immediate physical danger exists, contact local emergency services directly instead of relying on this checklist.';
    } else if (emergencyAssessment.medicalLegalNotice && !safetyNote) {
      safetyNote = emergencyAssessment.medicalLegalNotice;
    }

    return {
      ...action,
      id,
      status: 'pending',
      verificationStatus,
      bucket,
      safetyNote,
    };
  });

  // Determine honest overallConfidence
  const groundedFacts = analysis.sourceFacts.filter(
    (f) => !f.isInterpretation && isEvidenceGroundedInSource(f.sourceEvidence, sourceText),
  ).length;
  const totalFacts = Math.max(1, analysis.sourceFacts.length);
  const groundedRatio = groundedFacts / totalFacts;

  let overallConfidence: 'high' | 'medium' | 'low' = 'medium';
  if (
    hasContradictions ||
    promptInjectionAssessment.detected ||
    groundedRatio < 0.5 ||
    analysis.missingInformation.length >= 4
  ) {
    overallConfidence = 'low';
  } else if (hasExternalVerified && groundedRatio >= 0.8 && analysis.missingInformation.length <= 1) {
    overallConfidence = 'high';
  } else if (groundedRatio >= 0.75 && deterministic.flags.length === 0 && hasExternalVerified) {
    overallConfidence = 'high';
  } else {
    overallConfidence = 'medium';
  }

  return {
    actionItems: gatedActions,
    overallConfidence,
  };
}

export function verifyAnalysisResult(params: {
  rawAnalysis: GeminiAnalysis;
  sourceText: string;
  emergencyAssessment: EmergencyAssessment;
  promptInjectionAssessment: PromptInjectionAssessment;
  externalOptions: ExternalVerificationOptions;
}): {
  verifiedAnalysis: GeminiAnalysis;
  verificationSummary: VerificationSummary;
} {
  // Enforce strict schema first
  const schemaCheck = GeminiAnalysisSchema.parse(params.rawAnalysis);

  // Stage 1: Source comparison
  const sourceComparison = compareClaimsWithSource(schemaCheck, params.sourceText);

  // Stage 2: Deterministic checks
  const deterministic = runDeterministicChecks(sourceComparison.analysis, params.sourceText);

  // Stage 3: External checks (or explicit unavailability)
  const external = runExternalSourceChecks(
    sourceComparison.analysis,
    params.sourceText,
    deterministic,
    params.externalOptions,
  );

  // Stage 4: Action eligibility & safety gating
  const gated = evaluateActionEligibilityAndSafety(
    sourceComparison.analysis,
    external.verificationResults,
    params.sourceText,
    deterministic,
    params.emergencyAssessment,
    params.promptInjectionAssessment,
  );

  const verifiedAnalysis: GeminiAnalysis = {
    ...sourceComparison.analysis,
    verificationResults: external.verificationResults,
    actionItems: gated.actionItems,
    overallConfidence: gated.overallConfidence,
    safetyDisclaimer:
      params.emergencyAssessment.disclaimer ||
      sourceComparison.analysis.safetyDisclaimer ||
      'This is an AI assistance tool, not an official emergency service.',
  };

  const verifiedCount = external.verificationResults.filter((v) => v.status === 'verified').length;
  const partiallyVerifiedCount = external.verificationResults.filter(
    (v) => v.status === 'partially_verified',
  ).length;
  const unverifiedCount = external.verificationResults.filter((v) => v.status === 'unverified').length;
  const contradictedCount = external.verificationResults.filter(
    (v) => v.status === 'contradicted',
  ).length;

  let summaryNote = '';
  if (contradictedCount > 0) {
    summaryNote =
      'Contradictions or mismatched details were detected. Resolve flagged items before taking action.';
  } else if (verifiedCount > 0) {
    summaryNote =
      'Some claims were corroborated with retrieved external sources; remaining items are labeled by source evidence status.';
  } else if (partiallyVerifiedCount > 0) {
    summaryNote =
      'Claims match the submitted document text, but have not been independently verified against external official sources.';
  } else {
    summaryNote =
      'Not independently verified. Confirm critical dates, contacts, and instructions with the issuing authority.';
  }

  return {
    verifiedAnalysis,
    verificationSummary: {
      verifiedCount,
      partiallyVerifiedCount,
      unverifiedCount,
      contradictedCount,
      externalVerificationAttempted: params.externalOptions.enabled,
      externalVerificationAvailable: params.externalOptions.available,
      externalSourcesChecked: external.externalSourcesChecked,
      deterministicFlags: deterministic.flags,
      contradictionsDetected: deterministic.contradictions,
      fabricatedCitationsBlocked: sourceComparison.fabricatedCitationsBlocked,
      summaryNote,
    },
  };
}

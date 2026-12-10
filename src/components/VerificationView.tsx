import {
  AlertCircle,
  AlertTriangle,
  Building2,
  Calendar,
  CheckCircle2,
  ExternalLink,
  FileText,
  HelpCircle,
  Languages,
  MapPin,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import type { TranslationCatalog } from '../i18n/translations';
import type {
  SupportedLanguage,
  VerificationStatus,
  VerifiedAnalysisReport,
} from '../types/lifebridge';

interface VerificationViewProps {
  report: VerifiedAnalysisReport | null;
  language: SupportedLanguage;
  isTranslating: boolean;
  isVerifying: boolean;
  onTranslate: (target: SupportedLanguage) => void;
  onRerunVerification: () => void;
  onGoToChecklist: () => void;
  onGoToAnalyze: () => void;
}

function StatusLabel({
  status,
  labels,
}: {
  status: VerificationStatus;
  labels: TranslationCatalog['verification']['statusLabels'];
}) {
  if (status === 'verified') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
        {labels.verified}
      </span>
    );
  }
  if (status === 'partially_verified') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-amber-400">
        <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
        {labels.partially_verified}
      </span>
    );
  }
  if (status === 'contradicted') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 dark:text-red-400">
        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
        {labels.contradicted}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-400">
      <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
      {labels.unverified}
    </span>
  );
}

export function VerificationView({
  report,
  language,
  isTranslating,
  isVerifying,
  onTranslate,
  onRerunVerification,
  onGoToChecklist,
  onGoToAnalyze,
}: VerificationViewProps) {
  const { t } = useLanguage(language);
  const [showOriginalSource, setShowOriginalSource] = useState(false);

  if (!report) {
    return (
      <section className="rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
        <ShieldCheck className="mx-auto h-10 w-10 text-slate-400 dark:text-slate-500" aria-hidden="true" />
        <h2 className="mt-3 font-display text-lg font-semibold text-slate-900 dark:text-white">
          {t.verification.emptyTitle}
        </h2>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600 dark:text-slate-400">
          {t.verification.emptyDescription}
        </p>
        <button
          type="button"
          onClick={onGoToAnalyze}
          className="mt-5 inline-flex min-h-[40px] items-center rounded-lg bg-sky-700 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800 dark:bg-sky-500 dark:text-slate-950"
        >
          {t.verification.emptyCta}
        </button>
      </section>
    );
  }

  const { analysis, emergencyAssessment, promptInjectionAssessment, verificationSummary } = report;
  const categoryLabel =
    t.verification.categories[analysis.category] ?? analysis.category.replace(/_/g, ' ');
  const confidenceLabel =
    t.verification.confidenceValues[analysis.overallConfidence] ?? analysis.overallConfidence;

  return (
    <div className="space-y-6">
      {/* Emergency & Safety Banner */}
      {emergencyAssessment.severity !== 'none' && (
        <div
          role="alert"
          className={`rounded-xl border p-4 ${
            emergencyAssessment.severity === 'immediate_danger'
              ? 'border-red-300 bg-red-50 text-red-950 dark:border-red-800 dark:bg-red-950/60 dark:text-red-100'
              : 'border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-100'
          }`}
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div className="space-y-1.5 text-sm">
              <p className="font-semibold">
                {emergencyAssessment.severity === 'immediate_danger'
                  ? t.verification.emergencyImmediate
                  : emergencyAssessment.severity === 'urgent_caution'
                  ? t.verification.emergencyUrgent
                  : t.verification.emergencyIndeterminate}
              </p>
              <p>{emergencyAssessment.guidance}</p>
              {emergencyAssessment.indicators.length > 0 && (
                <p className="text-xs">
                  {t.verification.indicatorsLabel} {emergencyAssessment.indicators.join(' · ')}
                </p>
              )}
              {emergencyAssessment.medicalLegalNotice && (
                <p className="text-xs font-medium">{emergencyAssessment.medicalLegalNotice}</p>
              )}
              <p className="text-xs opacity-90">{emergencyAssessment.disclaimer}</p>
            </div>
          </div>
        </div>
      )}

      {/* Prompt Injection Defense Notice */}
      {promptInjectionAssessment.detected && (
        <div
          role="status"
          className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-100"
        >
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">{t.verification.promptInjectionTitle}</p>
              <p className="mt-1 text-xs">
                {t.verification.promptInjectionBody(promptInjectionAssessment.patterns.join(', '))}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Report Header & Controls */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 lg:flex-row lg:items-start lg:justify-between dark:border-slate-800">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-medium text-sky-700 dark:text-sky-400">{categoryLabel}</span>
              <span aria-hidden="true">·</span>
              <span>
                {t.verification.confidenceLabel} {confidenceLabel}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {new Date(report.analyzedAt).toLocaleString()}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-[11px]">
                {t.verification.idLabel} {report.requestId.slice(0, 8)}
              </span>
            </div>
            <h1 className="font-display text-xl font-bold text-slate-900 [text-wrap:balance] sm:text-2xl dark:text-white">
              {analysis.reportTitle}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={isTranslating}
              onClick={() => onTranslate(language === 'en' ? 'hi' : 'en')}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 whitespace-nowrap shrink-0 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              <Languages className="h-3.5 w-3.5" aria-hidden="true" />
              {isTranslating
                ? t.verification.translating
                : language === 'en'
                ? t.verification.translateToHindi
                : t.verification.translateToEnglish}
            </button>

            <button
              type="button"
              disabled={isVerifying}
              onClick={onRerunVerification}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 whitespace-nowrap shrink-0 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isVerifying ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              {isVerifying ? t.verification.checking : t.verification.reverify}
            </button>

            <button
              type="button"
              onClick={onGoToChecklist}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-sky-700 px-3.5 py-1.5 text-xs font-semibold text-white whitespace-nowrap shrink-0 hover:bg-sky-800 dark:bg-sky-500 dark:text-slate-950"
            >
              {t.verification.viewActionChecklist}
            </button>
          </div>
        </div>

        <div className="mt-5 space-y-4">
          <div>
            <h2 className="text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400">
              {t.verification.summaryHeading}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
              {analysis.summary}
            </p>
            {report.language !== 'en' && (
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                {t.verification.translationDisclaimer}
              </p>
            )}
          </div>

          {/* 4-column Verification Metrics */}
          <div className="grid grid-cols-2 gap-4 border-t border-slate-200 pt-4 sm:grid-cols-4 dark:border-slate-800">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.verification.metrics.verified}
              </p>
              <p className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                {verificationSummary.verifiedCount}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.verification.metrics.sourceMatched}
              </p>
              <p className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-amber-700 dark:text-amber-400">
                {verificationSummary.partiallyVerifiedCount}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.verification.metrics.unverified}
              </p>
              <p className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-slate-700 dark:text-slate-300">
                {verificationSummary.unverifiedCount}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.verification.metrics.contradicted}
              </p>
              <p className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-red-700 dark:text-red-400">
                {verificationSummary.contradictedCount}
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
            <p className="font-medium">{verificationSummary.summaryNote}</p>
            {verificationSummary.fabricatedCitationsBlocked > 0 && (
              <p className="mt-1 text-amber-700 dark:text-amber-400">
                {t.verification.fabricatedCitationsBlocked(
                  verificationSummary.fabricatedCitationsBlocked,
                )}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Contradictions & Deterministic Checks */}
      {(verificationSummary.contradictionsDetected.length > 0 ||
        verificationSummary.deterministicFlags.length > 0) && (
        <section className="rounded-xl border border-red-200 bg-white p-6 dark:border-red-900/60 dark:bg-slate-900">
          <h2 className="font-display text-base font-semibold text-red-800 dark:text-red-300">
            {t.verification.contradictionsHeading}
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-slate-800 dark:text-slate-200">
            {verificationSummary.contradictionsDetected.map((c, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" aria-hidden="true" />
                <span>{c}</span>
              </li>
            ))}
            {verificationSummary.deterministicFlags.map((flag, idx) => (
              <li key={`flag-${idx}`} className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                <span>{flag}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Verification Results Table */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            {t.verification.breakdownHeading}
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {t.verification.externalChecksLabel}{' '}
            {verificationSummary.externalVerificationAvailable
              ? t.verification.externalEnabled
              : t.verification.externalNotVerified}
          </span>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {analysis.verificationResults.map((item, idx) => (
            <div key={idx} className="py-4 first:pt-3 last:pb-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <StatusLabel status={item.status} labels={t.verification.statusLabels} />
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                  {t.verification.methodLabel} {item.method.replace(/_/g, ' ')}
                  {item.retrievedAt ? ` · ${new Date(item.retrievedAt).toLocaleTimeString()}` : ''}
                </span>
              </div>
              <p className="mt-1.5 text-sm font-medium text-slate-900 dark:text-slate-100">
                {item.claim}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {item.evidence}
              </p>
              {item.confidenceNote && (
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {item.confidenceNote}
                </p>
              )}
              {item.sourceUrl && (
                <a
                  href={item.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:underline dark:text-sky-400"
                >
                  <span>{item.sourceReference || item.sourceUrl}</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Extracted Facts vs Interpretations */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
          {t.verification.factsVsInterpretationsHeading}
        </h2>
        <div className="mt-3 divide-y divide-slate-200 dark:divide-slate-800">
          {analysis.sourceFacts.length === 0 ? (
            <p className="py-3 text-sm text-slate-500 dark:text-slate-400">
              {t.verification.noDiscreteFacts}
            </p>
          ) : (
            analysis.sourceFacts.map((fact, idx) => (
              <div key={idx} className="py-3.5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span
                    className={`font-semibold ${
                      fact.isInterpretation
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-sky-700 dark:text-sky-400'
                    }`}
                  >
                    {fact.isInterpretation
                      ? t.verification.aiInterpretation
                      : t.verification.directSourceFact}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {t.verification.statusLabel}{' '}
                    {t.verification.factStatusValues[fact.status] ?? fact.status}
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-900 dark:text-slate-100">{fact.claim}</p>
                {fact.sourceEvidence ? (
                  <p className="mt-1 font-mono text-xs text-slate-600 dark:text-slate-400">
                    {t.verification.evidenceLabel} &ldquo;{fact.sourceEvidence}&rdquo;
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {t.verification.noVerbatimQuote}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      </section>

      {/* Structured Entities & Missing Details Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="flex items-center gap-2 font-display text-base font-semibold text-slate-900 dark:text-white">
            <Calendar className="h-4 w-4 text-slate-500" aria-hidden="true" />
            {t.verification.entitiesHeading}
          </h2>

          <div className="mt-4 space-y-4 text-sm">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {t.verification.importantDates}
              </p>
              {analysis.importantDates.length === 0 ? (
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {t.verification.noneExtracted}
                </p>
              ) : (
                <ul className="mt-1.5 space-y-1.5">
                  {analysis.importantDates.map((d, idx) => (
                    <li key={idx} className="flex items-baseline justify-between gap-2 text-xs">
                      <span className="text-slate-800 dark:text-slate-200">{d.label}</span>
                      <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-white">
                        {d.dateText}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                {t.verification.locations}
              </p>
              {analysis.locations.length === 0 ? (
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {t.verification.noneMentioned}
                </p>
              ) : (
                <ul className="mt-1.5 space-y-1.5 text-xs">
                  {analysis.locations.map((loc, idx) => (
                    <li key={idx} className="text-slate-700 dark:text-slate-300">
                      <span className="font-medium text-slate-900 dark:text-white">{loc.name}:</span>{' '}
                      {loc.context}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                {t.verification.organizationsAndContacts}
              </p>
              {analysis.organizations.length === 0 ? (
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {t.verification.noneIdentified}
                </p>
              ) : (
                <ul className="mt-1.5 space-y-1.5 text-xs">
                  {analysis.organizations.map((org, idx) => (
                    <li key={idx} className="text-slate-700 dark:text-slate-300">
                      <span className="font-medium text-slate-900 dark:text-white">{org.name}</span> —{' '}
                      {org.role}
                      {org.contactInfo ? ` (${org.contactInfo})` : ''}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            {t.verification.missingAndVerifyHeading}
          </h2>

          <div className="mt-4 space-y-4 text-sm">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {t.verification.missingOrUnclear}
              </p>
              {analysis.missingInformation.length === 0 ? (
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {t.verification.noMajorGaps}
                </p>
              ) : (
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-slate-700 dark:text-slate-300">
                  {analysis.missingInformation.map((m, idx) => (
                    <li key={idx}>{m}</li>
                  ))}
                </ul>
              )}
            </div>

            <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {t.verification.recommendedOfficialSources}
              </p>
              {analysis.recommendedOfficialSources.length === 0 ? (
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {t.verification.contactIssuingOrg}
                </p>
              ) : (
                <ul className="mt-1.5 space-y-2 text-xs">
                  {analysis.recommendedOfficialSources.map((src, idx) => (
                    <li key={idx} className="text-slate-700 dark:text-slate-300">
                      <span className="font-semibold text-slate-900 dark:text-white">{src.name}</span>:{' '}
                      {src.guidance}
                      {src.officialDomainHint && (
                        <span className="ml-1 font-mono text-slate-500 dark:text-slate-400">
                          ({src.officialDomainHint})
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Original Submitted Text Toggle */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
            <FileText className="h-4 w-4" aria-hidden="true" />
            {t.verification.originalSourcePreview} ({report.extractionMethod.replace(/_/g, ' ')})
          </span>
          <button
            type="button"
            onClick={() => setShowOriginalSource((v) => !v)}
            className="text-xs font-semibold text-sky-700 hover:underline dark:text-sky-400"
          >
            {showOriginalSource
              ? t.verification.hideOriginalText
              : t.verification.showOriginalText}
          </button>
        </div>
        {showOriginalSource && (
          <pre className="mt-3 max-h-72 overflow-auto whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-3.5 font-mono text-xs leading-relaxed text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200">
            {report.extractedTextPreview}
          </pre>
        )}
      </section>
    </div>
  );
}

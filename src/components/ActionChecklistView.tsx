import {
  Bookmark,
  Check,
  CheckSquare,
  Copy,
  Download,
  FilePlus2,
  ShieldCheck,
  Square,
} from 'lucide-react';
import { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import type { TranslationCatalog } from '../i18n/translations';
import type {
  ActionBucket,
  ActionItem,
  SupportedLanguage,
  VerifiedAnalysisReport,
} from '../types/lifebridge';
import { formatChecklistForCopy, formatReportAsMarkdown } from '../utils/clientSafety';

interface ActionChecklistViewProps {
  report: VerifiedAnalysisReport | null;
  language?: SupportedLanguage;
  saveOptIn: boolean;
  onToggleActionStatus: (actionId: string) => void;
  onSaveReport: () => void;
  onEnableOptInAndSave: () => void;
  onGoToVerification: () => void;
  onGoToAnalyze: () => void;
}

const BUCKET_IDS: ActionBucket[] = ['do_now', 'do_next', 'follow_up', 'needs_confirmation'];

function ActionVerificationText({
  status,
  labels,
}: {
  status: ActionItem['verificationStatus'];
  labels: TranslationCatalog['checklist']['verificationStatuses'];
}) {
  if (status === 'verified') {
    return (
      <span className="font-semibold text-emerald-700 dark:text-emerald-400">
        {labels.verified}
      </span>
    );
  }
  if (status === 'partially_verified') {
    return (
      <span className="font-semibold text-amber-700 dark:text-amber-400">
        {labels.partially_verified}
      </span>
    );
  }
  return (
    <span className="font-semibold text-slate-600 dark:text-slate-400">{labels.unverified}</span>
  );
}

export function ActionChecklistView({
  report,
  language,
  saveOptIn,
  onToggleActionStatus,
  onSaveReport,
  onEnableOptInAndSave,
  onGoToVerification,
  onGoToAnalyze,
}: ActionChecklistViewProps) {
  const { t } = useLanguage(language);
  const [copied, setCopied] = useState(false);
  const [showConsentPrompt, setShowConsentPrompt] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  if (!report) {
    return (
      <section className="rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
        <CheckSquare className="mx-auto h-10 w-10 text-slate-400 dark:text-slate-500" aria-hidden="true" />
        <h2 className="mt-3 font-display text-lg font-semibold text-slate-900 dark:text-white">
          {t.checklist.emptyTitle}
        </h2>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600 dark:text-slate-400">
          {t.checklist.emptyDescription}
        </p>
        <button
          type="button"
          onClick={onGoToAnalyze}
          className="mt-5 inline-flex min-h-[40px] items-center rounded-lg bg-sky-700 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800 dark:bg-sky-500 dark:text-slate-950"
        >
          {t.checklist.emptyCta}
        </button>
      </section>
    );
  }

  const items = report.analysis.actionItems;
  const completedCount = items.filter((i) => i.status === 'completed').length;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formatChecklistForCopy(report));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard fallback ignored safely
    }
  };

  const handleDownload = (format: 'md' | 'json') => {
    const content =
      format === 'md' ? formatReportAsMarkdown(report) : JSON.stringify(report, null, 2);
    const mime = format === 'md' ? 'text/markdown;charset=utf-8' : 'application/json;charset=utf-8';
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lifebridge-report-${report.requestId.slice(0, 8)}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveClick = () => {
    if (!saveOptIn) {
      setShowConsentPrompt(true);
      return;
    }
    onSaveReport();
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 lg:flex-row lg:items-center lg:justify-between dark:border-slate-800">
          <div>
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              {t.checklist.actionPlanPrefix} {report.analysis.reportTitle}
            </h1>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-mono tabular-nums font-semibold text-slate-800 dark:text-slate-200">
                {completedCount}/{items.length}
              </span>{' '}
              {t.checklist.actionsCompletedSuffix}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 whitespace-nowrap shrink-0 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {copied ? t.checklist.copied : t.checklist.copyChecklist}
            </button>

            <button
              type="button"
              onClick={() => handleDownload('md')}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 whitespace-nowrap shrink-0 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              {t.checklist.downloadMd}
            </button>

            <button
              type="button"
              onClick={() => handleDownload('json')}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 whitespace-nowrap shrink-0 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              {t.checklist.downloadJson}
            </button>

            <button
              type="button"
              onClick={handleSaveClick}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 whitespace-nowrap shrink-0 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
              {savedNotice ? t.checklist.savedLocally : t.checklist.saveReport}
            </button>

            <button
              type="button"
              onClick={onGoToVerification}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 whitespace-nowrap shrink-0 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {t.checklist.verificationDetails}
            </button>

            <button
              type="button"
              onClick={onGoToAnalyze}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-sky-700 px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap shrink-0 hover:bg-sky-800 dark:bg-sky-500 dark:text-slate-950"
            >
              <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
              {t.checklist.newAnalysis}
            </button>
          </div>
        </div>

        {showConsentPrompt && !saveOptIn && (
          <div className="mt-4 rounded-lg border border-sky-200 bg-sky-50 p-4 text-sm text-slate-900 dark:border-sky-800 dark:bg-sky-950/50 dark:text-slate-100">
            <p className="font-semibold">{t.checklist.optInTitle}</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
              {t.checklist.optInDescription}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  onEnableOptInAndSave();
                  setShowConsentPrompt(false);
                  setSavedNotice(true);
                  setTimeout(() => setSavedNotice(false), 2500);
                }}
                className="min-h-[36px] rounded-lg bg-sky-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-800 dark:bg-sky-500 dark:text-slate-950"
              >
                {t.checklist.enableAndSave}
              </button>
              <button
                type="button"
                onClick={() => setShowConsentPrompt(false)}
                className="min-h-[36px] rounded-lg border border-slate-300 px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                {t.checklist.keepTransientOnly}
              </button>
            </div>
          </div>
        )}
      </section>

      {BUCKET_IDS.map((bucketId) => {
        const bucketItems = items.filter((item) => (item.bucket || 'do_next') === bucketId);
        if (bucketItems.length === 0) return null;
        const bucketCopy = t.checklist.buckets[bucketId];

        return (
          <section
            key={bucketId}
            className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="border-b border-slate-200 pb-3 dark:border-slate-800">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  {bucketCopy.title}
                </h2>
                <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                  {bucketItems.length}{' '}
                  {bucketItems.length === 1 ? t.checklist.itemSingular : t.checklist.itemPlural}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {bucketCopy.subtitle}
              </p>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {bucketItems.map((item, idx) => {
                const actionId = item.id || `${bucketId}_${idx}`;
                const done = item.status === 'completed';
                const priorityLabel = t.checklist.priorities[item.priority] ?? item.priority;

                return (
                  <div key={actionId} className="py-4 last:pb-0">
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => onToggleActionStatus(actionId)}
                        aria-label={
                          done
                            ? t.checklist.reopenAria(item.title)
                            : t.checklist.markCompleteAria(item.title)
                        }
                        className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded text-slate-600 hover:text-sky-700 dark:text-slate-300 dark:hover:text-sky-400"
                      >
                        {done ? (
                          <CheckSquare className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <Square className="h-5 w-5" />
                        )}
                      </button>

                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {t.checklist.priorityLabel} {priorityLabel}
                          </span>
                          <span aria-hidden="true">·</span>
                          <ActionVerificationText
                            status={item.verificationStatus}
                            labels={t.checklist.verificationStatuses}
                          />
                          {item.deadline && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                                {t.checklist.deadlineLabel} {item.deadline}
                              </span>
                            </>
                          )}
                        </div>

                        <h3
                          className={`font-display text-sm font-semibold ${
                            done
                              ? 'line-through text-slate-400 dark:text-slate-500'
                              : 'text-slate-900 dark:text-white'
                          }`}
                        >
                          {item.title}
                        </h3>

                        <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                          {item.description}
                        </p>

                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          <span className="font-semibold">{t.checklist.whyRecommended}</span>{' '}
                          {item.reason}
                        </p>

                        {item.supportingEvidence && (
                          <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                            {t.checklist.evidenceLabel} &ldquo;{item.supportingEvidence}&rdquo;
                          </p>
                        )}

                        {item.safetyNote && (
                          <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
                            {t.checklist.safetyNoteLabel} {item.safetyNote}
                          </p>
                        )}

                        <div className="pt-1">
                          <button
                            type="button"
                            onClick={() => onToggleActionStatus(actionId)}
                            className="text-xs font-semibold text-sky-700 hover:underline dark:text-sky-400"
                          >
                            {done ? t.checklist.reopenAction : t.checklist.markComplete}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}

import { Bookmark, ExternalLink, Trash2 } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import type { SavedReportEntry, SupportedLanguage } from '../types/lifebridge';

interface SavedReportsViewProps {
  language?: SupportedLanguage;
  saveOptIn: boolean;
  savedReports: SavedReportEntry[];
  onToggleOptIn: (enabled: boolean) => void;
  onOpenReport: (entry: SavedReportEntry) => void;
  onDeleteReport: (id: string) => void;
  onClearAll: () => void;
  onGoToAnalyze: () => void;
}

export function SavedReportsView({
  language,
  saveOptIn,
  savedReports,
  onToggleOptIn,
  onOpenReport,
  onDeleteReport,
  onClearAll,
  onGoToAnalyze,
}: SavedReportsViewProps) {
  const { t } = useLanguage(language);

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              {t.saved.title}
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              {t.saved.description}
            </p>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100">
            <input
              type="checkbox"
              checked={saveOptIn}
              onChange={(e) => onToggleOptIn(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-sky-700"
            />
            <span>{saveOptIn ? t.saved.localSavingEnabled : t.saved.enableLocalSaving}</span>
          </label>
        </div>
      </section>

      {savedReports.length === 0 ? (
        <section className="rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
          <Bookmark className="mx-auto h-10 w-10 text-slate-400 dark:text-slate-500" aria-hidden="true" />
          <h2 className="mt-3 font-display text-base font-semibold text-slate-900 dark:text-white">
            {t.saved.emptyTitle}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-600 dark:text-slate-400">
            {saveOptIn ? t.saved.emptyEnabledDesc : t.saved.emptyDisabledDesc}
          </p>
          <button
            type="button"
            onClick={onGoToAnalyze}
            className="mt-4 inline-flex min-h-[40px] items-center rounded-lg bg-sky-700 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800 dark:bg-sky-500 dark:text-slate-950"
          >
            {t.saved.goToAnalyze}
          </button>
        </section>
      ) : (
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              {t.saved.storedReportsTitle(savedReports.length)}
            </h2>
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950/50"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              {t.saved.deleteAll}
            </button>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {savedReports.map((entry) => {
              const categoryLabel =
                t.verification.categories[entry.report.analysis.category] ??
                entry.report.analysis.category.replace(/_/g, ' ');
              const confidenceLabel =
                t.verification.confidenceValues[entry.report.analysis.overallConfidence] ??
                entry.report.analysis.overallConfidence;

              return (
                <div
                  key={entry.id}
                  className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span>{categoryLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {t.saved.savedPrefix} {new Date(entry.savedAt).toLocaleString()}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {t.saved.confidenceLabel} {confidenceLabel}
                      </span>
                    </div>
                    <h3 className="mt-1 truncate font-display text-sm font-semibold text-slate-900 dark:text-white">
                      {entry.report.analysis.reportTitle}
                    </h3>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenReport(entry)}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      {t.saved.open}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteReport(entry.id)}
                      aria-label={t.saved.deleteAria(entry.report.analysis.reportTitle)}
                      className="inline-flex min-h-[36px] items-center rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-red-700 hover:bg-red-50 dark:border-slate-700 dark:text-red-400 dark:hover:bg-red-950/50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

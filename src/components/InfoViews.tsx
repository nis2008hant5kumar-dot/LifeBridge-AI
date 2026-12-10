import { useLanguage } from '../context/LanguageContext';
import type { HealthStatus, SupportedLanguage, TextScale } from '../types/lifebridge';
import { LanguageSelector } from './LanguageSelector';

export function HowItWorksView({ language }: { language?: SupportedLanguage }) {
  const { t } = useLanguage(language);

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
      <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
        {t.info.howItWorksTitle}
      </h1>
      <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
        {t.info.howItWorksSubtitle}
      </p>

      <div className="mt-6 divide-y divide-slate-200 dark:divide-slate-800">
        {t.info.howItWorksSteps.map((step) => (
          <div key={step.num} className="flex gap-4 py-4 first:pt-0 last:pb-0">
            <span className="font-mono text-sm font-semibold tabular-nums text-sky-700 dark:text-sky-400">
              {step.num}
            </span>
            <div>
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                {step.title}
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {step.detail}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function PrivacyAndSafetyView({ language }: { language?: SupportedLanguage }) {
  const { t } = useLanguage(language);

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          {t.info.privacyTitle}
        </h1>
        <div className="mt-4 space-y-4 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          {t.info.privacySections.map((sec) => (
            <div key={sec.title}>
              <h2 className="font-display font-semibold text-slate-900 dark:text-white">
                {sec.title}
              </h2>
              <p className="mt-1">{sec.body}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

interface SettingsViewProps {
  theme: 'light' | 'dark';
  onSetTheme: (t: 'light' | 'dark') => void;
  language: SupportedLanguage;
  onSetLanguage: (l: SupportedLanguage) => void;
  textScale: TextScale;
  onSetTextScale: (s: TextScale) => void;
  highContrast: boolean;
  onSetHighContrast: (v: boolean) => void;
  enableExternalVerification: boolean;
  onSetExternalVerification: (v: boolean) => void;
  health: HealthStatus | null;
}

export function SettingsAndAccessibilityView({
  theme,
  onSetTheme,
  language,
  onSetLanguage,
  textScale,
  onSetTextScale,
  highContrast,
  onSetHighContrast,
  enableExternalVerification,
  onSetExternalVerification,
  health,
}: SettingsViewProps) {
  const { t } = useLanguage(language);

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
      <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
        {t.info.settingsTitle}
      </h1>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
        {t.info.settingsSubtitle}
      </p>

      <div className="mt-6 divide-y divide-slate-200 dark:divide-slate-800">
        <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              {t.info.colorThemeTitle}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.info.colorThemeDesc}
            </p>
          </div>
          <div className="inline-flex gap-1 rounded-lg border border-slate-300 bg-slate-200/80 p-1 shadow-inner dark:border-slate-700 dark:bg-slate-900">
            {(
              [
                { id: 'light', label: t.info.themeLight },
                { id: 'dark', label: t.info.themeDark },
              ] as const
            ).map((opt) => {
              const active = theme === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSetTheme(opt.id)}
                  className={`min-h-[38px] rounded-md border px-3 py-1 text-xs transition-colors ${
                    active
                      ? 'border-sky-600/80 bg-white font-semibold text-slate-950 shadow-[inset_0_-2px_0_0_#0284c7,0_1px_2px_rgba(15,23,42,0.08)] dark:border-sky-400/80 dark:bg-sky-500/20 dark:text-sky-100 dark:shadow-[inset_0_-2px_0_0_#38bdf8]'
                      : 'border-transparent bg-transparent font-medium text-slate-700 hover:bg-slate-100/90 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              {t.info.languageTitle}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.info.languageDesc}
            </p>
          </div>
          <LanguageSelector language={language} onChangeLanguage={onSetLanguage} fullLabels />
        </div>

        <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              {t.info.textScaleTitle}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.info.textScaleDesc}
            </p>
          </div>
          <div className="inline-flex gap-1 rounded-lg border border-slate-300 bg-slate-200/80 p-1 shadow-inner dark:border-slate-700 dark:bg-slate-900">
            {(
              [
                { id: 'standard', label: t.info.textScaleOptions.standard },
                { id: 'large', label: t.info.textScaleOptions.large },
                { id: 'xlarge', label: t.info.textScaleOptions.xlarge },
              ] as const
            ).map((opt) => {
              const active = textScale === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSetTextScale(opt.id)}
                  className={`min-h-[38px] rounded-md border px-3 py-1 text-xs whitespace-nowrap transition-colors ${
                    active
                      ? 'border-sky-600/80 bg-white font-semibold text-slate-950 shadow-[inset_0_-2px_0_0_#0284c7,0_1px_2px_rgba(15,23,42,0.08)] dark:border-sky-400/80 dark:bg-sky-500/20 dark:text-sky-100 dark:shadow-[inset_0_-2px_0_0_#38bdf8]'
                      : 'border-transparent bg-transparent font-medium text-slate-700 hover:bg-slate-100/90 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 py-4">
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              {t.info.highContrastTitle}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.info.highContrastDesc}
            </p>
          </div>
          <input
            type="checkbox"
            checked={highContrast}
            onChange={(e) => onSetHighContrast(e.target.checked)}
            aria-label={t.info.highContrastAria}
            className="h-5 w-5 rounded border-slate-300 text-sky-700"
          />
        </div>

        <div className="flex items-center justify-between gap-4 py-4">
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              {t.info.externalVerificationTitle}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {health?.externalVerificationAvailable
                ? t.info.externalVerificationDescOn
                : t.info.externalVerificationDescOff}
            </p>
          </div>
          <input
            type="checkbox"
            checked={enableExternalVerification}
            onChange={(e) => onSetExternalVerification(e.target.checked)}
            aria-label={t.info.externalVerificationAria}
            className="h-5 w-5 rounded border-slate-300 text-sky-700"
          />
        </div>
      </div>
    </section>
  );
}

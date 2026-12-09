import type { HealthStatus, SupportedLanguage, TextScale } from '../types/lifebridge';

export function HowItWorksView() {
  const steps = [
    {
      num: '01',
      title: 'Input Validation & Safety Pre-Screening',
      detail:
        'Before any AI model runs, LifeBridge AI validates text bounds or file magic-byte signatures (PNG, JPEG, WEBP, PDF, TXT), checks for immediate danger signals so emergency guidance is never delayed, and flags prompt-injection patterns.',
    },
    {
      num: '02',
      title: 'Secure Content Extraction',
      detail:
        'Plain-text files decode as UTF-8, digital PDFs extract text server-side via pdf-parse, and images or scanned PDFs route explicitly through Gemini multimodal extraction—returning a clear error if unreadable.',
    },
    {
      num: '03',
      title: 'Gemini Structured Analysis',
      detail:
        'Using the official @google/genai SDK on the server, Gemini summarizes the source in plain language and outputs schema-validated JSON separating direct source quotes from inferred interpretations.',
    },
    {
      num: '04',
      title: 'Multi-Stage Evidence Verification',
      detail:
        'A separate verification engine checks every quote verbatim against the submitted source, validates dates and contact details deterministically, detects contradictions, and optionally runs Google Search grounding—never trusting AI confidence alone.',
    },
    {
      num: '05',
      title: 'Action Eligibility & Safety Gate',
      detail:
        'Suggested next steps are organized into Do Now, Do Next, Follow Up, and Needs Confirmation. Actions relying on unverified or contradictory claims cannot display a Verified badge.',
    },
  ];

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
      <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
        How LifeBridge AI Works
      </h1>
      <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
        Designed around a strict separation between AI extraction and deterministic verification.
      </p>

      <div className="mt-6 divide-y divide-slate-200 dark:divide-slate-800">
        {steps.map((step) => (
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

export function PrivacyAndSafetyView() {
  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          Privacy, Retention & Safety Commitments
        </h1>
        <div className="mt-4 space-y-4 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          <div>
            <h2 className="font-display font-semibold text-slate-900 dark:text-white">
              Transient Processing by Default
            </h2>
            <p className="mt-1">
              Submitted messages, uploaded images, and documents are processed in server memory only for the duration of your request and are not saved to any server database or disk.
            </p>
          </div>
          <div>
            <h2 className="font-display font-semibold text-slate-900 dark:text-white">
              Opt-In Account & Browser Persistence & Deletion
            </h2>
            <p className="mt-1">
              Authentication uses Firebase Authentication with verified email access. Minimal profile data (name, email, language preference) is stored per account. Saved Reports are strictly opt-in, scoped to your verified user ID, and wiped locally on sign-out. You can delete individual reports or permanently delete your account at any time.
            </p>
          </div>
          <div>
            <h2 className="font-display font-semibold text-slate-900 dark:text-white">
              External Processing Disclosure
            </h2>
            <p className="mt-1">
              Text or documents you submit are sent from our backend server to the Google Gemini API to generate structured analysis. If you enable external verification (and it is configured on the server), short extracted claims are checked via Google Search grounding. Do not submit classified or regulated sensitive records unless your deployment environment permits it.
            </p>
          </div>
          <div>
            <h2 className="font-display font-semibold text-slate-900 dark:text-white">
              Emergency, Medical & Legal Boundaries
            </h2>
            <p className="mt-1">
              LifeBridge AI is an AI assistance tool, not an official emergency service, healthcare provider, or legal advisor. It never automatically dials emergency numbers, files legal documents, or contacts third parties on your behalf.
            </p>
          </div>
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
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
      <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
        Settings & Accessibility
      </h1>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
        Customize appearance, typography scale, language, and verification behavior. Preferences persist locally in your browser.
      </p>

      <div className="mt-6 divide-y divide-slate-200 dark:divide-slate-800">
        <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">Color Theme</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Switch between high-legibility light mode and low-glare dark mode.
            </p>
          </div>
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-950">
            {(['light', 'dark'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => onSetTheme(t)}
                className={`min-h-[36px] rounded-md px-3 py-1 text-xs font-medium capitalize ${
                  theme === t
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">Interface & Output Language</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Choose English or Hindi (हिन्दी). Dates, numbers, and verification statuses stay preserved.
            </p>
          </div>
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-950">
            <button
              type="button"
              onClick={() => onSetLanguage('en')}
              className={`min-h-[36px] rounded-md px-3 py-1 text-xs font-medium ${
                language === 'en'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => onSetLanguage('hi')}
              className={`min-h-[36px] rounded-md px-3 py-1 text-xs font-medium ${
                language === 'hi'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              हिन्दी (Hindi)
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">Text Size Scaling</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Scale readable body and checklist text without breaking layout.
            </p>
          </div>
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-950">
            {(
              [
                { id: 'standard', label: 'Standard' },
                { id: 'large', label: 'Large' },
                { id: 'xlarge', label: 'Extra Large' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSetTextScale(opt.id)}
                className={`min-h-[36px] rounded-md px-3 py-1 text-xs font-medium whitespace-nowrap ${
                  textScale === opt.id
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 py-4">
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">Enhanced Border Contrast</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Increase visual distinction on borders and focus indicators.
            </p>
          </div>
          <input
            type="checkbox"
            checked={highContrast}
            onChange={(e) => onSetHighContrast(e.target.checked)}
            aria-label="Enable enhanced border contrast"
            className="h-5 w-5 rounded border-slate-300 text-sky-700"
          />
        </div>

        <div className="flex items-center justify-between gap-4 py-4">
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              External Web Verification Preference
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {health?.externalVerificationAvailable
                ? 'Server supports Google Search grounding when requested.'
                : 'Server external search grounding is off; internal verification still runs.'}
            </p>
          </div>
          <input
            type="checkbox"
            checked={enableExternalVerification}
            onChange={(e) => onSetExternalVerification(e.target.checked)}
            aria-label="Attempt external web verification when available"
            className="h-5 w-5 rounded border-slate-300 text-sky-700"
          />
        </div>
      </div>
    </section>
  );
}

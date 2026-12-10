import { useRef, type KeyboardEvent } from 'react';
import { useLanguage } from '../context/LanguageContext';
import type { SupportedLanguage } from '../types/lifebridge';

interface LanguageSelectorProps {
  language: SupportedLanguage;
  onChangeLanguage: (lang: SupportedLanguage) => void;
  disabled?: boolean;
  fullLabels?: boolean;
  className?: string;
}

const LANGUAGE_OPTIONS: Array<{ code: SupportedLanguage; short: string }> = [
  { code: 'en', short: 'EN' },
  { code: 'hi', short: 'हिंदी' },
];

export function LanguageSelector({
  language,
  onChangeLanguage,
  disabled = false,
  fullLabels = false,
  className = '',
}: LanguageSelectorProps) {
  const { t } = useLanguage(language);
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (index: number, event: KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;

    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = (index + 1) % LANGUAGE_OPTIONS.length;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = (index - 1 + LANGUAGE_OPTIONS.length) % LANGUAGE_OPTIONS.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = LANGUAGE_OPTIONS.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const targetOption = LANGUAGE_OPTIONS[nextIndex];
      buttonRefs.current[nextIndex]?.focus();
      if (targetOption.code !== language) {
        onChangeLanguage(targetOption.code);
      }
    }
  };

  return (
    <div
      className={`inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-200/80 p-1 shadow-inner dark:border-slate-700 dark:bg-slate-900 ${className}`}
      role="group"
      aria-label={t.common.languageSelectorLabel}
    >
      {LANGUAGE_OPTIONS.map((opt, idx) => {
        const isSelected = language === opt.code;
        const label = fullLabels
          ? opt.code === 'en'
            ? t.common.englishOptionLabel
            : t.common.hindiOptionLabel
          : opt.code === 'en'
          ? t.common.englishShort
          : t.common.hindiShort;

        return (
          <button
            key={opt.code}
            ref={(el) => {
              buttonRefs.current[idx] = el;
            }}
            type="button"
            lang={opt.code}
            data-language-option={opt.code}
            aria-pressed={isSelected}
            disabled={disabled}
            onClick={() => {
              if (!disabled && opt.code !== language) {
                onChangeLanguage(opt.code);
              }
            }}
            onKeyDown={(e) => handleKeyDown(idx, e)}
            className={`inline-flex min-h-[38px] min-w-[46px] items-center justify-center rounded-md border px-3 py-1.5 text-xs leading-none whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 disabled:cursor-not-allowed disabled:opacity-60 dark:focus-visible:outline-sky-400 ${
              isSelected
                ? 'border-sky-600/80 bg-white font-semibold text-slate-950 shadow-[inset_0_-2px_0_0_#0284c7,0_1px_2px_rgba(15,23,42,0.08)] active:bg-sky-50 dark:border-sky-400/80 dark:bg-sky-500/20 dark:text-sky-100 dark:shadow-[inset_0_-2px_0_0_#38bdf8] dark:active:bg-sky-500/30'
                : 'border-transparent bg-transparent font-medium text-slate-700 hover:bg-slate-100/90 hover:text-slate-950 active:bg-slate-300/60 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white dark:active:bg-slate-800'
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

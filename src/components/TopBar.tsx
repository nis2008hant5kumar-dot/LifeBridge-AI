import { Menu, Moon, Plus, Sun } from 'lucide-react';
import { UI_COPY } from '../data/demoScenarios';
import type { NavSection, SupportedLanguage } from '../types/lifebridge';

interface TopBarProps {
  activeSection: NavSection;
  language: SupportedLanguage;
  onChangeLanguage: (lang: SupportedLanguage) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onStartNewAnalysis: () => void;
  onOpenMobileMenu: () => void;
  isTranslating: boolean;
}

export function TopBar({
  activeSection,
  language,
  onChangeLanguage,
  theme,
  onToggleTheme,
  onStartNewAnalysis,
  onOpenMobileMenu,
  isTranslating,
}: TopBarProps) {
  const copy = UI_COPY[language];
  const sectionTitle = copy.nav[activeSection];

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:px-6 dark:border-slate-800 dark:bg-slate-950/95">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 lg:hidden dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-sm">
          <img
            src="/assets/aistudio/Neon_LifeBridge_AI_Icon_f65dc833.png"
            alt=""
            aria-hidden="true"
            className="h-6 w-6 shrink-0 rounded-md object-cover ring-1 ring-slate-200/80 lg:hidden dark:ring-slate-700/80"
          />
          <span className="font-display font-semibold text-slate-500 whitespace-nowrap dark:text-slate-400">
            {copy.brand}
          </span>
          <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">
            /
          </span>
          <span className="truncate font-medium text-slate-900 dark:text-slate-100">
            {sectionTitle}
          </span>
        </nav>
      </div>

      <div className="flex shrink-0 items-center gap-2.5">
        <div
          className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-800 dark:bg-slate-900"
          role="group"
          aria-label="Language selector"
        >
          <button
            type="button"
            disabled={isTranslating}
            onClick={() => onChangeLanguage('en')}
            className={`min-h-[34px] rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              language === 'en'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            EN
          </button>
          <button
            type="button"
            disabled={isTranslating}
            onClick={() => onChangeLanguage('hi')}
            className={`min-h-[34px] rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              language === 'hi'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            हिन्दी
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800"
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        <button
          type="button"
          onClick={onStartNewAnalysis}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-sky-700 px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 hover:bg-sky-800 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">New Analysis</span>
          <span className="sm:hidden">New</span>
        </button>
      </div>
    </header>
  );
}

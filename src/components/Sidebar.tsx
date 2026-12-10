import {
  Bookmark,
  CheckSquare,
  FileSearch,
  HelpCircle,
  LayoutDashboard,
  Lock,
  Settings,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import type { TranslationCatalog } from '../i18n/translations';
import type { NavSection, SupportedLanguage, UserProfileSummary } from '../types/lifebridge';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  language: SupportedLanguage;
  hasReport: boolean;
  savedCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  profile: UserProfileSummary | null;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  key: keyof TranslationCatalog['nav'];
  icon: typeof LayoutDashboard;
  requiresReport?: boolean;
}> = [
  { id: 'dashboard', key: 'dashboard', icon: LayoutDashboard },
  { id: 'analyze', key: 'analyze', icon: FileSearch },
  { id: 'verification', key: 'verification', icon: ShieldCheck, requiresReport: true },
  { id: 'checklist', key: 'checklist', icon: CheckSquare, requiresReport: true },
  { id: 'saved', key: 'saved', icon: Bookmark },
  { id: 'how_it_works', key: 'how_it_works', icon: HelpCircle },
  { id: 'privacy', key: 'privacy', icon: Lock },
  { id: 'settings', key: 'settings', icon: Settings },
  { id: 'profile', key: 'profile', icon: User },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  language,
  hasReport,
  savedCount,
  mobileOpen,
  onCloseMobile,
  profile,
}: SidebarProps) {
  const { t } = useLanguage(language);

  const handleSelect = (id: NavSection) => {
    onSelectSection(id);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between bg-white px-4 py-5 dark:bg-slate-900">
      <div>
        <div className="flex items-center justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <img
              src="/assets/aistudio/Neon_LifeBridge_AI_Icon_f65dc833.png"
              alt={t.common.brand}
              className="h-9 w-9 shrink-0 rounded-xl object-cover shadow-xs ring-1 ring-slate-200/80 dark:ring-slate-700/80"
            />
            <span className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap dark:text-slate-100">
              {t.common.brand}
            </span>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 lg:hidden dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            aria-label={t.common.closeNavMenu}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav aria-label={t.common.mainNavigationLabel} className="mt-5 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            const label = t.nav[item.key];
            const disabledHint = item.requiresReport && !hasReport;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`flex w-full min-h-[42px] items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-slate-900 text-white dark:bg-sky-500/15 dark:text-sky-300'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{label}</span>
                </span>
                {item.id === 'saved' && savedCount > 0 ? (
                  <span
                    className={`ml-2 font-mono text-xs tabular-nums ${
                      isActive ? 'text-slate-200 dark:text-sky-300' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {savedCount}
                  </span>
                ) : disabledHint ? (
                  <span className="ml-2 text-xs text-slate-400 dark:text-slate-500">—</span>
                ) : null}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="mt-6 space-y-3 border-t border-slate-200 pt-4 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:text-slate-400">
        {profile && (
          <button
            type="button"
            onClick={() => handleSelect('profile')}
            className="flex w-full items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-left transition-colors hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:hover:bg-slate-800"
          >
            {profile.photoURL ? (
              <img
                src={profile.photoURL}
                alt=""
                referrerPolicy="no-referrer"
                className="h-7 w-7 shrink-0 rounded-full object-cover"
              />
            ) : (
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sky-700 text-xs font-bold text-white dark:bg-sky-500 dark:text-slate-950">
                {profile.displayName.charAt(0).toUpperCase()}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                {profile.displayName}
              </p>
              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                {profile.email}
              </p>
            </div>
          </button>
        )}

        <div>
          <p className="font-medium text-slate-800 dark:text-slate-200">{t.common.tagline}</p>
          <p className="mt-1">{t.sidebar.disclaimer}</p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block dark:border-slate-800 dark:bg-slate-900">
        <div className="sticky top-0 h-screen overflow-y-auto">{navContent}</div>
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label={t.common.navigationDrawerLabel}
        >
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 w-72 max-w-[85vw] border-r border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
            {navContent}
          </div>
        </div>
      )}
    </>
  );
}

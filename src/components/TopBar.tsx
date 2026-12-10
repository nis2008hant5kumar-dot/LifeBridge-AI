import {
  ChevronDown,
  KeyRound,
  LogOut,
  Menu,
  Moon,
  Plus,
  Settings,
  Sun,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import type { NavSection, SupportedLanguage, UserProfileSummary } from '../types/lifebridge';
import { LanguageSelector } from './LanguageSelector';

interface TopBarProps {
  activeSection: NavSection;
  language: SupportedLanguage;
  onChangeLanguage: (lang: SupportedLanguage) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onStartNewAnalysis: () => void;
  onOpenMobileMenu: () => void;
  isTranslating: boolean;
  profile: UserProfileSummary | null;
  onOpenProfile: (section: 'profile' | 'password' | 'delete') => void;
  onOpenAccountSettings: () => void;
  onSignOut: () => void;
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
  profile,
  onOpenProfile,
  onOpenAccountSettings,
  onSignOut,
}: TopBarProps) {
  const { t } = useLanguage(language);
  const sectionTitle = t.nav[activeSection];
  const [menuOpen, setMenuOpen] = useState(false);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  const initial = (profile?.displayName || profile?.email || 'U').charAt(0).toUpperCase();

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:px-6 dark:border-slate-800 dark:bg-slate-950/95">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 lg:hidden dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800"
          aria-label={t.common.openNavMenu}
        >
          <Menu className="h-5 w-5" />
        </button>

        <nav aria-label={t.common.breadcrumbLabel} className="flex min-w-0 items-center gap-2 text-sm">
          <img
            src="/assets/aistudio/Neon_LifeBridge_AI_Icon_f65dc833.png"
            alt=""
            aria-hidden="true"
            className="h-6 w-6 shrink-0 rounded-md object-cover ring-1 ring-slate-200/80 lg:hidden dark:ring-slate-700/80"
          />
          <span className="font-display font-semibold text-slate-500 whitespace-nowrap dark:text-slate-400">
            {t.common.brand}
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
        <LanguageSelector
          language={language}
          onChangeLanguage={onChangeLanguage}
          disabled={isTranslating}
        />

        <button
          type="button"
          onClick={onToggleTheme}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800"
          aria-label={theme === 'dark' ? t.common.switchToLightTheme : t.common.switchToDarkTheme}
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        <button
          type="button"
          onClick={onStartNewAnalysis}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-sky-700 px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 hover:bg-sky-800 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">{t.topBar.newAnalysis}</span>
          <span className="sm:hidden">{t.topBar.newShort}</span>
        </button>

        {profile && (
          <div className="relative" ref={menuContainerRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              aria-label={t.topBar.accountProfileMenu}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              {profile.photoURL ? (
                <img
                  src={profile.photoURL}
                  alt={profile.displayName}
                  referrerPolicy="no-referrer"
                  className="h-6 w-6 shrink-0 rounded-full object-cover"
                />
              ) : (
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-700 text-[11px] font-bold text-white dark:bg-sky-500 dark:text-slate-950">
                  {initial}
                </span>
              )}
              <span className="hidden max-w-[120px] truncate md:inline">
                {profile.displayName}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            </button>

            {menuOpen && (
              <div
                role="menu"
                aria-label={t.topBar.userAccountActions}
                className="absolute right-0 mt-2 w-64 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="border-b border-slate-200 px-3 py-2.5 dark:border-slate-800">
                  <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                    {profile.displayName}
                  </p>
                  <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                    {profile.email}
                  </p>
                </div>

                <div className="py-1">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenProfile('profile');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <UserIcon className="h-4 w-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                    <span>{t.topBar.myProfile}</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenAccountSettings();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Settings className="h-4 w-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                    <span>{t.topBar.accountSettings}</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenProfile('password');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <KeyRound className="h-4 w-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                    <span>{t.topBar.changePassword}</span>
                  </button>
                </div>

                <div className="border-t border-slate-200 pt-1 dark:border-slate-800">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onSignOut();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <LogOut className="h-4 w-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                    <span>{t.topBar.signOut}</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenProfile('delete');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    <span>{t.topBar.deleteAccount}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { getTranslation, TRANSLATIONS, type TranslationCatalog } from '../i18n/translations';
import type { SupportedLanguage } from '../types/lifebridge';
import { loadLanguagePreference, saveLanguagePreference } from '../utils/clientSafety';

interface LanguageContextValue {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
  t: TranslationCatalog;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({
  children,
  initialLanguage,
}: {
  children: ReactNode;
  initialLanguage?: SupportedLanguage;
}) {
  const [language, setLanguageState] = useState<SupportedLanguage>(
    () => initialLanguage ?? loadLanguagePreference(),
  );

  const setLanguage = useCallback((next: SupportedLanguage) => {
    const normalized: SupportedLanguage = next === 'hi' ? 'hi' : 'en';
    setLanguageState(normalized);
    saveLanguagePreference(normalized);
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language;
    }
    saveLanguagePreference(language);
  }, [language]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      setLanguage,
      t: getTranslation(language),
    }),
    [language, setLanguage],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(overrideLanguage?: SupportedLanguage): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  const resolvedLanguage = overrideLanguage ?? ctx?.language ?? 'en';

  return useMemo<LanguageContextValue>(
    () => ({
      language: resolvedLanguage,
      setLanguage: ctx?.setLanguage ?? (() => undefined),
      t: TRANSLATIONS[resolvedLanguage] ?? TRANSLATIONS.en,
    }),
    [resolvedLanguage, ctx?.setLanguage],
  );
}

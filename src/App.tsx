import { ArrowLeft, Loader2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActionChecklistView } from './components/ActionChecklistView';
import { AuthViews } from './components/AuthViews';
import {
  HowItWorksView,
  PrivacyAndSafetyView,
  SettingsAndAccessibilityView,
} from './components/InfoViews';
import { InputWorkspace } from './components/InputWorkspace';
import { ProfileView } from './components/ProfileView';
import { SavedReportsView } from './components/SavedReportsView';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { VerificationView } from './components/VerificationView';
import { useAuth } from './context/AuthContext';
import { useLanguage } from './context/LanguageContext';
import {
  clearSavedReportsInFirestore,
  deleteReportFromFirestore,
  loadReportsFromFirestore,
  saveReportToFirestore,
} from './lib/firestoreProfile';
import type {
  AuthRoute,
  HealthStatus,
  NavSection,
  SavedReportEntry,
  SupportedLanguage,
  TextScale,
  VerifiedAnalysisReport,
} from './types/lifebridge';
import {
  ApiClientError,
  analyzeFileRequest,
  analyzeTextRequest,
  fetchHealth,
  translateReportRequest,
  verifyReportRequest,
} from './utils/apiClient';
import {
  clearAllSavedReports,
  loadHighContrast,
  loadSaveOptIn,
  loadSavedReports,
  loadTextScale,
  loadThemePreference,
  persistSavedReports,
  saveHighContrast,
  saveOptInPreference,
  saveTextScale,
  saveThemePreference,
} from './utils/clientSafety';

interface ParsedLocation {
  authRoute: AuthRoute | null;
  section: NavSection | null;
  oobCode: string | null;
}

const SECTION_PATH_MAP: Record<NavSection, string> = {
  dashboard: '/dashboard',
  analyze: '/analyze',
  verification: '/verification',
  checklist: '/checklist',
  saved: '/saved',
  how_it_works: '/how-it-works',
  privacy: '/privacy',
  settings: '/settings',
  profile: '/profile',
};

function parseBrowserLocation(): ParsedLocation {
  if (typeof window === 'undefined') {
    return { authRoute: null, section: 'dashboard', oobCode: null };
  }

  const params = new URLSearchParams(window.location.search);
  const mode = params.get('mode');
  const oobCode = params.get('oobCode');

  if (mode === 'resetPassword' && oobCode) {
    return { authRoute: 'reset-password', section: null, oobCode };
  }
  if (mode === 'verifyEmail' && oobCode) {
    return { authRoute: 'verify-email', section: null, oobCode };
  }

  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  switch (path) {
    case '/login':
      return { authRoute: 'login', section: null, oobCode: null };
    case '/signup':
      return { authRoute: 'signup', section: null, oobCode: null };
    case '/forgot-password':
      return { authRoute: 'forgot-password', section: null, oobCode: null };
    case '/reset-password':
      return { authRoute: 'reset-password', section: null, oobCode };
    case '/verify-email':
      return { authRoute: 'verify-email', section: null, oobCode };
    case '/analyze':
      return { authRoute: null, section: 'analyze', oobCode: null };
    case '/verification':
      return { authRoute: null, section: 'verification', oobCode: null };
    case '/checklist':
      return { authRoute: null, section: 'checklist', oobCode: null };
    case '/saved':
      return { authRoute: null, section: 'saved', oobCode: null };
    case '/how-it-works':
      return { authRoute: null, section: 'how_it_works', oobCode: null };
    case '/privacy':
      return { authRoute: null, section: 'privacy', oobCode: null };
    case '/settings':
      return { authRoute: null, section: 'settings', oobCode: null };
    case '/profile':
      return { authRoute: null, section: 'profile', oobCode: null };
    case '/dashboard':
    case '/':
    default:
      return { authRoute: null, section: 'dashboard', oobCode: null };
  }
}

function updateBrowserPath(path: string, replace = false): void {
  if (typeof window === 'undefined') return;
  const current = window.location.pathname;
  if (current === path && !window.location.search) return;
  if (replace) {
    window.history.replaceState(null, '', path);
  } else {
    window.history.pushState(null, '', path);
  }
}

export default function App() {
  const { user, profile, authReady, isAuthenticated, isEmailVerified, logout } = useAuth();
  const { language, setLanguage, t } = useLanguage();

  const initialLocRef = useRef<ParsedLocation>(parseBrowserLocation());
  const intendedSectionRef = useRef<NavSection>(initialLocRef.current.section || 'dashboard');

  const [authRoute, setAuthRoute] = useState<AuthRoute>(
    initialLocRef.current.authRoute || 'login',
  );
  const [oobCode, setOobCode] = useState<string | null>(initialLocRef.current.oobCode);
  const [publicInfoPage, setPublicInfoPage] = useState<'how_it_works' | 'privacy' | null>(null);

  const [activeSection, setActiveSection] = useState<NavSection>(
    initialLocRef.current.section || 'dashboard',
  );
  const [profileFocusSection, setProfileFocusSection] = useState<
    'profile' | 'password' | 'delete'
  >('profile');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadThemePreference());
  const [textScale, setTextScale] = useState<TextScale>(() => loadTextScale());
  const [highContrast, setHighContrast] = useState<boolean>(() => loadHighContrast());
  const [enableExternalVerification, setEnableExternalVerification] = useState(false);

  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [currentReport, setCurrentReport] = useState<VerifiedAnalysisReport | null>(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [processingStepIndex, setProcessingStepIndex] = useState(0);
  const [isTranslating, setIsTranslating] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [saveOptIn, setSaveOptIn] = useState<boolean>(() => loadSaveOptIn());
  const [savedReports, setSavedReports] = useState<SavedReportEntry[]>([]);
  const analyzeInFlightRef = useRef(false);

  // Sync theme, text-scale, and contrast classes onto <html>
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.classList.toggle('text-scale-lg', textScale === 'large');
    root.classList.toggle('text-scale-xl', textScale === 'xlarge');
    root.classList.toggle('high-contrast', highContrast);
    saveThemePreference(theme);
    saveTextScale(textScale);
    saveHighContrast(highContrast);
  }, [theme, textScale, highContrast]);

  // Listen for browser back/forward navigation
  useEffect(() => {
    const handlePopState = () => {
      const parsed = parseBrowserLocation();
      setOobCode(parsed.oobCode);
      if (parsed.authRoute) {
        setAuthRoute(parsed.authRoute);
        setPublicInfoPage(null);
      } else if (parsed.section) {
        intendedSectionRef.current = parsed.section;
        setActiveSection(parsed.section);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Redirect cleanly based on auth state once Firebase authReady completes
  useEffect(() => {
    if (!authReady) return;

    if (!isAuthenticated) {
      if (authRoute !== 'reset-password' && authRoute !== 'verify-email' && !publicInfoPage) {
        const currentPath = window.location.pathname.replace(/\/+$/, '') || '/';
        if (
          currentPath !== '/login' &&
          currentPath !== '/signup' &&
          currentPath !== '/forgot-password'
        ) {
          updateBrowserPath(`/${authRoute}`, true);
        }
      }
      return;
    }

    if (!isEmailVerified) {
      if (authRoute !== 'reset-password' && authRoute !== 'verify-email') {
        setAuthRoute('verify-email');
        updateBrowserPath('/verify-email', true);
      }
      return;
    }

    // Signed-in & verified: allow explicit reset-password link if user opened one, otherwise enter workspace
    if (authRoute === 'reset-password' && oobCode) {
      return;
    }

    const parsed = parseBrowserLocation();
    if (parsed.authRoute && parsed.authRoute !== 'reset-password') {
      const destination = intendedSectionRef.current || 'dashboard';
      setActiveSection(destination);
      updateBrowserPath(SECTION_PATH_MAP[destination], true);
      setOobCode(null);
    } else if (parsed.section && window.location.pathname === '/') {
      updateBrowserPath(SECTION_PATH_MAP[activeSection], true);
    }
  }, [authReady, isAuthenticated, isEmailVerified, authRoute, oobCode, publicInfoPage, activeSection]);

  // Query public backend health status on mount
  useEffect(() => {
    let cancelled = false;
    fetchHealth()
      .then((data) => {
        if (!cancelled) {
          setHealth(data);
        }
      })
      .catch(() => {
        // ignore transient health check failures
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Hydrate user-scoped saved reports only when authenticated & opted-in; clear on logout
  useEffect(() => {
    if (!authReady) return;
    if (!user?.uid || !isEmailVerified) {
      setSavedReports([]);
      return;
    }

    if (!saveOptIn) {
      setSavedReports([]);
      return;
    }

    let cancelled = false;
    const localEntries = loadSavedReports(user.uid);
    setSavedReports(localEntries);

    void loadReportsFromFirestore(user.uid).then((remoteEntries) => {
      if (cancelled || remoteEntries.length === 0) return;
      const mergedMap = new Map<string, SavedReportEntry>();
      for (const entry of [...remoteEntries, ...localEntries]) {
        if (!mergedMap.has(entry.id)) {
          mergedMap.set(entry.id, entry);
        }
      }
      const merged = Array.from(mergedMap.values()).slice(0, 25);
      setSavedReports(merged);
      persistSavedReports(merged, user.uid);
    });

    return () => {
      cancelled = true;
    };
  }, [authReady, user?.uid, isEmailVerified, saveOptIn]);

  const navigateSection = useCallback((section: NavSection) => {
    setActiveSection(section);
    intendedSectionRef.current = section;
    updateBrowserPath(SECTION_PATH_MAP[section]);
  }, []);

  const navigateAuthRoute = useCallback((route: AuthRoute) => {
    setPublicInfoPage(null);
    setAuthRoute(route);
    setOobCode(null);
    updateBrowserPath(`/${route}`);
  }, []);

  const handleAuthSuccess = useCallback(() => {
    const destination = intendedSectionRef.current || 'dashboard';
    setPublicInfoPage(null);
    setOobCode(null);
    setActiveSection(destination);
    updateBrowserPath(SECTION_PATH_MAP[destination], true);
  }, []);

  const clearWorkspaceSessionState = useCallback((uid?: string) => {
    setCurrentReport(null);
    setSavedReports([]);
    setErrorMessage(null);
    clearAllSavedReports(uid);
    intendedSectionRef.current = 'dashboard';
    setActiveSection('dashboard');
    setOobCode(null);
    setPublicInfoPage(null);
  }, []);

  const handleSignOut = useCallback(async () => {
    const activeUid = user?.uid;
    await logout();
    clearWorkspaceSessionState(activeUid);
    setAuthRoute('login');
    updateBrowserPath('/login', true);
  }, [logout, user?.uid, clearWorkspaceSessionState]);

  const handleAccountDeleted = useCallback(() => {
    clearWorkspaceSessionState();
    setAuthRoute('login');
    updateBrowserPath('/login', true);
  }, [clearWorkspaceSessionState]);

  const runProcessingStageTimers = useCallback(() => {
    setProcessingStepIndex(0);
    const t1 = setTimeout(() => setProcessingStepIndex(1), 500);
    const t2 = setTimeout(() => setProcessingStepIndex(2), 1400);
    const t3 = setTimeout(() => setProcessingStepIndex(3), 3200);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, []);

  const handleAnalyzeText = async (text: string, inputType: 'text' | 'voice') => {
    if (analyzeInFlightRef.current) return;
    analyzeInFlightRef.current = true;
    setErrorMessage(null);
    setIsAnalyzing(true);
    const stopTimers = runProcessingStageTimers();

    try {
      const report = await analyzeTextRequest({
        text,
        inputType,
        language,
        enableExternalVerification,
      });
      setCurrentReport(report);
      navigateSection('verification');
    } catch (err) {
      const msg =
        err instanceof ApiClientError ? err.message : t.app.analyzeGenericError;
      setErrorMessage(msg);
    } finally {
      stopTimers();
      analyzeInFlightRef.current = false;
      setIsAnalyzing(false);
    }
  };

  const handleAnalyzeFile = async (file: File, inputType: 'image' | 'document') => {
    if (analyzeInFlightRef.current) return;
    analyzeInFlightRef.current = true;
    setErrorMessage(null);
    setIsAnalyzing(true);
    const stopTimers = runProcessingStageTimers();

    try {
      const report = await analyzeFileRequest({
        file,
        inputType,
        language,
        enableExternalVerification,
      });
      setCurrentReport(report);
      navigateSection('verification');
    } catch (err) {
      const msg =
        err instanceof ApiClientError ? err.message : t.app.uploadGenericError;
      setErrorMessage(msg);
    } finally {
      stopTimers();
      analyzeInFlightRef.current = false;
      setIsAnalyzing(false);
    }
  };

  const handleTranslate = async (targetLanguage: SupportedLanguage) => {
    setLanguage(targetLanguage);
    if (!currentReport || currentReport.language === targetLanguage) {
      return;
    }

    setIsTranslating(true);
    setErrorMessage(null);
    try {
      const data = await translateReportRequest({
        report: currentReport.analysis,
        targetLanguage,
      });

      setCurrentReport((prev) =>
        prev
          ? {
              ...prev,
              language: targetLanguage,
              analysis: data.analysis,
            }
          : prev,
      );
    } catch (err) {
      const msg =
        err instanceof ApiClientError ? err.message : t.app.translateGenericError;
      setErrorMessage(msg);
    } finally {
      setIsTranslating(false);
    }
  };

  const handleRerunVerification = async () => {
    if (!currentReport) return;
    setIsVerifying(true);
    setErrorMessage(null);

    try {
      const data = await verifyReportRequest({
        analysis: currentReport.analysis,
        sourceText: currentReport.extractedTextPreview,
        enableExternalVerification,
      });

      setCurrentReport((prev) =>
        prev
          ? {
              ...prev,
              emergencyAssessment: data.emergencyAssessment,
              promptInjectionAssessment: data.promptInjectionAssessment,
              verificationSummary: data.verificationSummary,
              analysis: data.analysis,
            }
          : prev,
      );
    } catch (err) {
      const msg =
        err instanceof ApiClientError ? err.message : t.app.verifyGenericError;
      setErrorMessage(msg);
    } finally {
      setIsVerifying(false);
    }
  };

  const handleToggleActionStatus = (actionId: string) => {
    setCurrentReport((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        analysis: {
          ...prev.analysis,
          actionItems: prev.analysis.actionItems.map((item, idx) => {
            const id = item.id || `action_${idx + 1}`;
            if (id !== actionId && item.id !== actionId) return item;
            return {
              ...item,
              status: item.status === 'completed' ? 'pending' : 'completed',
            };
          }),
        },
      };
    });
  };

  const handleSaveCurrentReport = (forceOptIn = false) => {
    if (!currentReport || !user?.uid) return;
    if (!saveOptIn && !forceOptIn) return;

    if (forceOptIn) {
      setSaveOptIn(true);
      saveOptInPreference(true);
    }

    const newEntry: SavedReportEntry = {
      id: currentReport.requestId,
      savedAt: new Date().toISOString(),
      report: currentReport,
    };

    setSavedReports((prev) => {
      const withoutDup = prev.filter((e) => e.id !== currentReport.requestId);
      const updated: SavedReportEntry[] = [newEntry, ...withoutDup].slice(0, 25);
      persistSavedReports(updated, user.uid);
      return updated;
    });

    void saveReportToFirestore(user.uid, newEntry);
  };

  const handleToggleOptIn = (enabled: boolean) => {
    setSaveOptIn(enabled);
    saveOptInPreference(enabled);
    if (!enabled) {
      setSavedReports([]);
      clearAllSavedReports(user?.uid);
      if (user?.uid) {
        void clearSavedReportsInFirestore(user.uid);
      }
    }
  };

  const handleDeleteSavedReport = (id: string) => {
    setSavedReports((prev) => {
      const next = prev.filter((e) => e.id !== id);
      persistSavedReports(next, user?.uid);
      return next;
    });
    if (user?.uid) {
      void deleteReportFromFirestore(user.uid, id);
    }
  };

  const handleClearAllSaved = () => {
    setSavedReports([]);
    clearAllSavedReports(user?.uid);
    if (user?.uid) {
      void clearSavedReportsInFirestore(user.uid);
    }
  };

  // Auth loading state gate prevents flashing unauthorized UI or premature redirects
  if (!authReady) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-slate-200 bg-white px-8 py-7 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <img
            src="/assets/aistudio/Neon_LifeBridge_AI_Icon_f65dc833.png"
            alt="LifeBridge AI"
            className="h-12 w-12 rounded-xl object-cover ring-1 ring-slate-200/80 dark:ring-slate-700/80"
          />
          <div className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-200">
            <Loader2 className="h-4 w-4 animate-spin text-sky-700 dark:text-sky-400" aria-hidden="true" />
            <span>{t.app.restoringSession}</span>
          </div>
        </div>
      </div>
    );
  }

  // Allow public transparency views from Sign In without exposing protected analysis routes
  if ((!isAuthenticated || !isEmailVerified) && publicInfoPage) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        <header className="border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:px-6 dark:border-slate-800 dark:bg-slate-950/95">
          <div className="mx-auto flex max-w-4xl items-center justify-between">
            <div className="flex items-center gap-2.5">
              <img
                src="/assets/aistudio/Neon_LifeBridge_AI_Icon_f65dc833.png"
                alt={t.common.brand}
                className="h-8 w-8 rounded-lg object-cover ring-1 ring-slate-200/80 dark:ring-slate-700/80"
              />
              <span className="font-display text-base font-bold text-slate-900 dark:text-white">
                {t.common.brand}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setPublicInfoPage(null)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              {t.app.backToSignIn}
            </button>
          </div>
        </header>
        <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
          {publicInfoPage === 'how_it_works' ? (
            <HowItWorksView language={language} />
          ) : (
            <PrivacyAndSafetyView language={language} />
          )}
        </main>
      </div>
    );
  }

  // Require authentication and verified email before entering LifeBridge AI workspace
  if (!isAuthenticated || !isEmailVerified || (authRoute === 'reset-password' && oobCode)) {
    const resolvedRoute: AuthRoute =
      isAuthenticated && !isEmailVerified && authRoute !== 'reset-password'
        ? 'verify-email'
        : authRoute;

    return (
      <AuthViews
        route={resolvedRoute}
        onNavigate={navigateAuthRoute}
        language={language}
        onChangeLanguage={(lang) => setLanguage(lang)}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        oobCode={oobCode}
        onOpenPublicInfo={(page) => setPublicInfoPage(page)}
        onAuthSuccess={handleAuthSuccess}
      />
    );
  }

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={navigateSection}
        language={language}
        hasReport={Boolean(currentReport)}
        savedCount={savedReports.length}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        profile={profile}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          activeSection={activeSection}
          language={language}
          onChangeLanguage={handleTranslate}
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          onStartNewAnalysis={() => {
            setErrorMessage(null);
            navigateSection('analyze');
          }}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          isTranslating={isTranslating}
          profile={profile}
          onOpenProfile={(focus) => {
            setProfileFocusSection(focus);
            navigateSection('profile');
          }}
          onOpenAccountSettings={() => navigateSection('settings')}
          onSignOut={() => {
            void handleSignOut();
          }}
        />

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {(activeSection === 'dashboard' || activeSection === 'analyze') && (
            <InputWorkspace
              language={language}
              health={health}
              isDashboardHero={activeSection === 'dashboard'}
              isAnalyzing={isAnalyzing}
              processingStepIndex={processingStepIndex}
              errorMessage={errorMessage}
              enableExternalVerification={enableExternalVerification}
              onToggleExternalVerification={setEnableExternalVerification}
              onSubmitText={handleAnalyzeText}
              onSubmitFile={handleAnalyzeFile}
            />
          )}

          {activeSection === 'verification' && (
            <VerificationView
              report={currentReport}
              language={language}
              isTranslating={isTranslating}
              isVerifying={isVerifying}
              onTranslate={handleTranslate}
              onRerunVerification={handleRerunVerification}
              onGoToChecklist={() => navigateSection('checklist')}
              onGoToAnalyze={() => navigateSection('analyze')}
            />
          )}

          {activeSection === 'checklist' && (
            <ActionChecklistView
              report={currentReport}
              language={language}
              saveOptIn={saveOptIn}
              onToggleActionStatus={handleToggleActionStatus}
              onSaveReport={() => handleSaveCurrentReport(false)}
              onEnableOptInAndSave={() => handleSaveCurrentReport(true)}
              onGoToVerification={() => navigateSection('verification')}
              onGoToAnalyze={() => navigateSection('analyze')}
            />
          )}

          {activeSection === 'saved' && (
            <SavedReportsView
              language={language}
              saveOptIn={saveOptIn}
              savedReports={savedReports}
              onToggleOptIn={handleToggleOptIn}
              onOpenReport={(entry) => {
                setCurrentReport(entry.report);
                navigateSection('verification');
              }}
              onDeleteReport={handleDeleteSavedReport}
              onClearAll={handleClearAllSaved}
              onGoToAnalyze={() => navigateSection('analyze')}
            />
          )}

          {activeSection === 'how_it_works' && <HowItWorksView language={language} />}

          {activeSection === 'privacy' && <PrivacyAndSafetyView language={language} />}

          {activeSection === 'settings' && (
            <SettingsAndAccessibilityView
              theme={theme}
              onSetTheme={setTheme}
              language={language}
              onSetLanguage={handleTranslate}
              textScale={textScale}
              onSetTextScale={setTextScale}
              highContrast={highContrast}
              onSetHighContrast={setHighContrast}
              enableExternalVerification={enableExternalVerification}
              onSetExternalVerification={setEnableExternalVerification}
              health={health}
            />
          )}

          {activeSection === 'profile' && (
            <ProfileView
              language={language}
              focusSection={profileFocusSection}
              onAccountDeleted={handleAccountDeleted}
            />
          )}
        </main>
      </div>
    </div>
  );
}

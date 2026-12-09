import { useCallback, useEffect, useRef, useState } from 'react';
import { ActionChecklistView } from './components/ActionChecklistView';
import {
  HowItWorksView,
  PrivacyAndSafetyView,
  SettingsAndAccessibilityView,
} from './components/InfoViews';
import { InputWorkspace } from './components/InputWorkspace';
import { SavedReportsView } from './components/SavedReportsView';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { VerificationView } from './components/VerificationView';
import {
  ApiClientError,
  analyzeFileRequest,
  analyzeTextRequest,
  fetchHealth,
  translateReportRequest,
  verifyReportRequest,
} from './utils/apiClient';
import type {
  HealthStatus,
  NavSection,
  SavedReportEntry,
  SupportedLanguage,
  TextScale,
  VerifiedAnalysisReport,
} from './types/lifebridge';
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

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadThemePreference());
  const [language, setLanguage] = useState<SupportedLanguage>('en');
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
  const [savedReports, setSavedReports] = useState<SavedReportEntry[]>(() => loadSavedReports());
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

  // Query backend health status on mount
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
      setActiveSection('verification');
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : 'Unable to complete analysis. Please try again.';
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
      setActiveSection('verification');
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : 'Unable to process the uploaded file. Please try again.';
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
        err instanceof ApiClientError ? err.message : 'Unable to translate report.';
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
        err instanceof ApiClientError ? err.message : 'Unable to re-verify claims.';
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
    if (!currentReport) return;
    if (!saveOptIn && !forceOptIn) return;

    if (forceOptIn) {
      setSaveOptIn(true);
      saveOptInPreference(true);
    }

    setSavedReports((prev) => {
      const withoutDup = prev.filter((e) => e.id !== currentReport.requestId);
      const updated: SavedReportEntry[] = [
        {
          id: currentReport.requestId,
          savedAt: new Date().toISOString(),
          report: currentReport,
        },
        ...withoutDup,
      ].slice(0, 25);
      persistSavedReports(updated);
      return updated;
    });
  };

  const handleToggleOptIn = (enabled: boolean) => {
    setSaveOptIn(enabled);
    saveOptInPreference(enabled);
    if (!enabled) {
      setSavedReports([]);
      clearAllSavedReports();
    }
  };

  const handleDeleteSavedReport = (id: string) => {
    setSavedReports((prev) => {
      const next = prev.filter((e) => e.id !== id);
      persistSavedReports(next);
      return next;
    });
  };

  const handleClearAllSaved = () => {
    setSavedReports([]);
    clearAllSavedReports();
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        language={language}
        hasReport={Boolean(currentReport)}
        savedCount={savedReports.length}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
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
            setActiveSection('analyze');
          }}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          isTranslating={isTranslating}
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
              onGoToChecklist={() => setActiveSection('checklist')}
              onGoToAnalyze={() => setActiveSection('analyze')}
            />
          )}

          {activeSection === 'checklist' && (
            <ActionChecklistView
              report={currentReport}
              saveOptIn={saveOptIn}
              onToggleActionStatus={handleToggleActionStatus}
              onSaveReport={() => handleSaveCurrentReport(false)}
              onEnableOptInAndSave={() => handleSaveCurrentReport(true)}
              onGoToVerification={() => setActiveSection('verification')}
              onGoToAnalyze={() => setActiveSection('analyze')}
            />
          )}

          {activeSection === 'saved' && (
            <SavedReportsView
              saveOptIn={saveOptIn}
              savedReports={savedReports}
              onToggleOptIn={handleToggleOptIn}
              onOpenReport={(entry) => {
                setCurrentReport(entry.report);
                setActiveSection('verification');
              }}
              onDeleteReport={handleDeleteSavedReport}
              onClearAll={handleClearAllSaved}
              onGoToAnalyze={() => setActiveSection('analyze')}
            />
          )}

          {activeSection === 'how_it_works' && <HowItWorksView />}

          {activeSection === 'privacy' && <PrivacyAndSafetyView />}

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
        </main>
      </div>
    </div>
  );
}

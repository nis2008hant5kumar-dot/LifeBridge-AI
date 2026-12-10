import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../src/context/LanguageContext.js';
import { DEMO_SCENARIOS } from '../src/data/demoScenarios.js';
import { TRANSLATIONS } from '../src/i18n/translations.js';
import { mapFirebaseAuthError } from '../src/lib/firebase.js';
import type {
  AuthRoute,
  SavedReportEntry,
  SupportedLanguage,
  UserProfileSummary,
  VerifiedAnalysisReport,
} from '../src/types/lifebridge.js';
import {
  loadLanguagePreference,
  saveLanguagePreference,
} from '../src/utils/clientSafety.js';
import {
  mapChangePasswordError,
  validateChangePasswordInput,
} from '../src/utils/passwordSecurity.js';

const mockUseAuth = vi.fn();

vi.mock('../src/context/AuthContext.js', () => ({
  useAuth: () => mockUseAuth(),
}));

const { AuthViews } = await import('../src/components/AuthViews.js');
const { ProfileView } = await import('../src/components/ProfileView.js');
const { TopBar } = await import('../src/components/TopBar.js');
const { Sidebar } = await import('../src/components/Sidebar.js');
const { LanguageSelector } = await import('../src/components/LanguageSelector.js');
const { InputWorkspace } = await import('../src/components/InputWorkspace.js');
const { VerificationView } = await import('../src/components/VerificationView.js');
const { ActionChecklistView } = await import('../src/components/ActionChecklistView.js');
const { SavedReportsView } = await import('../src/components/SavedReportsView.js');
const { HowItWorksView, PrivacyAndSafetyView, SettingsAndAccessibilityView } = await import(
  '../src/components/InfoViews.js'
);

function buildProfile(overrides: Partial<UserProfileSummary> = {}): UserProfileSummary {
  return {
    uid: 'user-i18n-1',
    email: 'citizen@example.com',
    displayName: 'Asha Verma',
    emailVerified: true,
    authProvider: 'password',
    linkedProviders: ['password'],
    hasPasswordProvider: true,
    hasGoogleProvider: false,
    photoURL: null,
    ...overrides,
  };
}

function buildSampleReport(language: SupportedLanguage = 'en'): VerifiedAnalysisReport {
  return {
    requestId: 'req-12345678-abcd',
    analyzedAt: '2026-06-01T10:30:00.000Z',
    language,
    inputType: 'text',
    extractionMethod: 'direct_text',
    extractedTextPreview: 'RAW USER SUBMITTED NOTICE TEXT DO NOT TRANSLATE 2026-06-15',
    emergencyAssessment: {
      detected: false,
      severity: 'none',
      indicators: [],
      guidance: '',
      medicalLegalNotice: null,
      disclaimer: 'Not an emergency service.',
    },
    promptInjectionAssessment: {
      detected: false,
      patterns: [],
      handledSafely: false,
    },
    verificationSummary: {
      verifiedCount: 1,
      partiallyVerifiedCount: 0,
      unverifiedCount: 0,
      contradictedCount: 0,
      externalVerificationAttempted: false,
      externalVerificationAvailable: false,
      externalSourcesChecked: 0,
      contradictionsDetected: [],
      deterministicFlags: [],
      fabricatedCitationsBlocked: 0,
      summaryNote: 'Source check complete.',
    },
    analysis: {
      reportTitle: 'Municipal Water Notice',
      category: 'public_notice',
      overallConfidence: 'high',
      summary: 'Water supply maintenance is scheduled.',
      importantDates: [
        {
          label: 'Maintenance',
          dateText: '2026-06-15',
          isoDate: '2026-06-15',
          sourceEvidence: '2026-06-15',
        },
      ],
      locations: [{ name: 'Ward 5', context: 'Pipe inspection area', sourceEvidence: 'Ward 5' }],
      organizations: [{ name: 'Water Dept', role: 'Issuer', contactInfo: '555-0199' }],
      potentialRisks: [],
      sourceFacts: [
        {
          claim: 'Shutoff starts at 9 AM.',
          status: 'extracted',
          sourceEvidence: 'Shutoff starts at 9 AM',
          isInterpretation: false,
        },
      ],
      verificationResults: [
        {
          claim: 'Shutoff starts at 9 AM.',
          status: 'verified',
          method: 'source_comparison',
          evidence: 'Matched verbatim in source.',
          sourceReference: null,
          sourceUrl: null,
          retrievedAt: null,
          confidenceNote: 'Matched in submitted source.',
        },
      ],
      missingInformation: ['End time not specified'],
      recommendedOfficialSources: [
        {
          name: 'City Water Portal',
          guidance: 'Check service advisories.',
          officialDomainHint: 'citywater.gov',
        },
      ],
      actionItems: [
        {
          id: 'act-1',
          bucket: 'do_now',
          priority: 'high',
          title: 'Store drinking water before 9 AM',
          description: 'Keep emergency water ready.',
          reason: 'Scheduled shutoff.',
          verificationStatus: 'verified',
          supportingEvidence: 'Shutoff starts at 9 AM',
          deadline: '2026-06-15',
          status: 'pending',
          safetyNote: null,
        },
      ],
      safetyDisclaimer: 'Not an emergency service.',
    },
  };
}

function collectShapeKeys(obj: unknown, prefix = ''): string[] {
  if (Array.isArray(obj)) {
    return obj.flatMap((item, idx) => collectShapeKeys(item, `${prefix}[${idx}]`));
  }
  if (obj && typeof obj === 'object') {
    return Object.entries(obj).flatMap(([key, val]) => {
      const next = prefix ? `${prefix}.${key}` : key;
      if (val && typeof val === 'object') {
        return [next, ...collectShapeKeys(val, next)];
      }
      return [next];
    });
  }
  return [];
}

function collectNonEmptyLeafCheck(obj: unknown, prefix = ''): string[] {
  const emptyPaths: string[] = [];
  if (Array.isArray(obj)) {
    obj.forEach((item, idx) => {
      emptyPaths.push(...collectNonEmptyLeafCheck(item, `${prefix}[${idx}]`));
    });
  } else if (obj && typeof obj === 'object') {
    for (const [key, val] of Object.entries(obj)) {
      const next = prefix ? `${prefix}.${key}` : key;
      if (typeof val === 'string') {
        if (!val.trim()) emptyPaths.push(next);
      } else if (val && typeof val === 'object') {
        emptyPaths.push(...collectNonEmptyLeafCheck(val, next));
      }
    }
  }
  return emptyPaths;
}

describe('Centralized English and Hindi translation dictionary', () => {
  it('maintains identical key structure across en and hi with no empty strings', () => {
    const enKeys = collectShapeKeys(TRANSLATIONS.en).sort();
    const hiKeys = collectShapeKeys(TRANSLATIONS.hi).sort();
    expect(hiKeys).toEqual(enKeys);
    expect(collectNonEmptyLeafCheck(TRANSLATIONS.en)).toEqual([]);
    expect(collectNonEmptyLeafCheck(TRANSLATIONS.hi)).toEqual([]);
  });

  it('includes natural Hindi login page copy matching required translations', () => {
    expect(TRANSLATIONS.hi.auth.heroBadge).toBe(
      'सत्यापित नागरिक जानकारी और सुरक्षित कार्य योजनाएँ',
    );
    expect(TRANSLATIONS.hi.auth.heroTitle).toBe(
      'जटिल सूचनाओं को समझें। महत्वपूर्ण तथ्यों की पुष्टि करें।',
    );
    expect(TRANSLATIONS.hi.auth.loginTitle).toBe('LifeBridge AI में साइन इन करें');
    expect(TRANSLATIONS.hi.auth.continueWithGoogle).toBe('Google से जारी रखें');
    expect(TRANSLATIONS.hi.auth.orSignInWithEmail).toBe('या ईमेल से साइन इन करें');
    expect(TRANSLATIONS.hi.auth.emailAddress).toBe('ईमेल पता');
    expect(TRANSLATIONS.hi.auth.password).toBe('पासवर्ड');
    expect(TRANSLATIONS.hi.auth.forgotPassword).toBe('पासवर्ड भूल गए?');
    expect(TRANSLATIONS.hi.auth.signIn).toBe('साइन इन करें');
    expect(TRANSLATIONS.hi.auth.needAccount).toBe('क्या आपका खाता नहीं है?');
    expect(TRANSLATIONS.hi.auth.createAnAccount).toBe('खाता बनाएँ');
    expect(TRANSLATIONS.hi.auth.privacyAndSafety).toBe('गोपनीयता और सुरक्षा');
    expect(TRANSLATIONS.hi.auth.howItWorks).toBe('यह कैसे काम करता है');
  });
});

describe('Language preference persistence', () => {
  const originalWindow = globalThis.window;
  const originalLocalStorage = globalThis.localStorage;

  beforeEach(() => {
    const store = new Map<string, string>();
    const storageMock = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, val: string) => {
        store.set(key, val);
      },
      removeItem: (key: string) => {
        store.delete(key);
      },
    };
    (globalThis as unknown as { localStorage: unknown }).localStorage = storageMock;
    (globalThis as unknown as { window: unknown }).window = {
      localStorage: storageMock,
    };
  });

  afterEach(() => {
    (globalThis as unknown as { localStorage: unknown }).localStorage = originalLocalStorage;
    (globalThis as unknown as { window: unknown }).window = originalWindow;
  });

  it('defaults to English when unset or unrecognized and persists roundtrip switches', () => {
    expect(loadLanguagePreference()).toBe('en');

    saveLanguagePreference('hi');
    expect(loadLanguagePreference()).toBe('hi');

    saveLanguagePreference('en');
    expect(loadLanguagePreference()).toBe('en');
  });
});

describe('LanguageSelector active/inactive states, contrast, and accessibility', () => {
  it('marks EN as active with aria-pressed and high-contrast light & dark classes', () => {
    const html = renderToStaticMarkup(
      createElement(LanguageSelector, {
        language: 'en',
        onChangeLanguage: vi.fn(),
      }),
    );

    expect(html).toContain('role="group"');
    expect(html).toContain('aria-label="Language selector"');
    expect(html).toMatch(
      /data-language-option="en"[^>]*aria-pressed="true"[^>]*border-sky-600\/80 bg-white font-semibold text-slate-950/,
    );
    expect(html).toMatch(
      /data-language-option="en"[^>]*dark:border-sky-400\/80 dark:bg-sky-500\/20 dark:text-sky-100/,
    );
    expect(html).toMatch(
      /data-language-option="hi"[^>]*aria-pressed="false"[^>]*text-slate-700/,
    );
    expect(html).toContain('>EN</button>');
    expect(html).toContain('>हिंदी</button>');
  });

  it('switches active styling and aria-pressed cleanly when Hindi is active', () => {
    const html = renderToStaticMarkup(
      createElement(LanguageSelector, {
        language: 'hi',
        onChangeLanguage: vi.fn(),
      }),
    );

    expect(html).toContain('aria-label="भाषा चुनें"');
    expect(html).toMatch(
      /data-language-option="hi"[^>]*aria-pressed="true"[^>]*border-sky-600\/80 bg-white font-semibold text-slate-950/,
    );
    expect(html).toMatch(
      /data-language-option="en"[^>]*aria-pressed="false"[^>]*text-slate-700/,
    );
    expect(html).toContain('min-h-[38px]');
    expect(html).toContain('min-w-[46px]');
    expect(html).toContain('focus-visible:outline-2');
  });

  it('supports fullLabels mode in Settings without losing active distinction', () => {
    const html = renderToStaticMarkup(
      createElement(LanguageSelector, {
        language: 'hi',
        onChangeLanguage: vi.fn(),
        fullLabels: true,
      }),
    );
    expect(html).toContain('>English</button>');
    expect(html).toContain('>हिंदी</button>');
    expect(html).toMatch(/data-language-option="hi"[^>]*aria-pressed="true"/);
  });
});

describe('AuthViews English & Hindi rendering and light/dark independence', () => {
  beforeEach(() => {
    mockUseAuth.mockReturnValue({
      user: { email: 'citizen@example.com', emailVerified: false },
      isConfigured: true,
      missingEnvKeys: [],
      isEmailVerified: false,
      loginWithEmail: vi.fn(),
      signupWithEmail: vi.fn(),
      loginWithGoogle: vi.fn(),
      logout: vi.fn(),
      resendVerificationEmail: vi.fn(),
      refreshVerificationStatus: vi.fn(),
      requestPasswordReset: vi.fn(),
      checkResetCode: vi.fn(),
      completePasswordReset: vi.fn(),
      completeEmailVerificationCode: vi.fn(),
    });
  });

  it('renders the login page in natural Hindi when language is hi and switches back cleanly to en', () => {
    const hiHtml = renderToStaticMarkup(
      createElement(
        LanguageProvider,
        null,
        createElement(AuthViews, {
          route: 'login',
          onNavigate: vi.fn(),
          language: 'hi',
          onChangeLanguage: vi.fn(),
          theme: 'light',
          onToggleTheme: vi.fn(),
          onAuthSuccess: vi.fn(),
        }),
      ),
    );

    expect(hiHtml).toContain('जटिल सूचनाओं को समझें। महत्वपूर्ण तथ्यों की पुष्टि करें।');
    expect(hiHtml).toContain('LifeBridge AI में साइन इन करें');
    expect(hiHtml).toContain('Google से जारी रखें');
    expect(hiHtml).toContain('ईमेल पता');
    expect(hiHtml).toContain('पासवर्ड भूल गए?');
    expect(hiHtml).toContain('खाता बनाएँ');
    expect(hiHtml).toContain('डार्क थीम पर जाएँ');
    expect(hiHtml).toMatch(/data-language-option="hi"[^>]*aria-pressed="true"/);

    const enHtml = renderToStaticMarkup(
      createElement(AuthViews, {
        route: 'login',
        onNavigate: vi.fn(),
        language: 'en',
        onChangeLanguage: vi.fn(),
        theme: 'dark',
        onToggleTheme: vi.fn(),
        onAuthSuccess: vi.fn(),
      }),
    );

    expect(enHtml).toContain('Understand complex notices. Verify what matters.');
    expect(enHtml).toContain('Sign in to LifeBridge AI');
    expect(enHtml).toContain('Continue with Google');
    expect(enHtml).toContain('Switch to light theme');
    expect(enHtml).toMatch(/data-language-option="en"[^>]*aria-pressed="true"/);
  });

  it('translates signup, forgot-password, reset-password, and verify-email auth routes into Hindi', () => {
    const routeChecks: Array<[AuthRoute, string]> = [
      ['signup', 'अपना LifeBridge AI खाता बनाएँ'],
      ['forgot-password', 'अपना पासवर्ड रीसेट करें'],
      ['reset-password', 'नया पासवर्ड चुनें'],
      ['verify-email', 'अपना ईमेल पता सत्यापित करें'],
    ];

    for (const [route, expectedHeading] of routeChecks) {
      const html = renderToStaticMarkup(
        createElement(AuthViews, {
          route,
          onNavigate: vi.fn(),
          language: 'hi',
          onChangeLanguage: vi.fn(),
          theme: 'light',
          onToggleTheme: vi.fn(),
          onAuthSuccess: vi.fn(),
        }),
      );
      expect(html).toContain(expectedHeading);
    }
  });
});

describe('Localized validation and Firebase error mapping', () => {
  it('returns Hindi validation messages for Change Password inputs when language is hi', () => {
    expect(
      validateChangePasswordInput(
        { currentPassword: '', newPassword: 'NewPassword1', confirmNewPassword: 'NewPassword1' },
        'hi',
      ),
    ).toBe(TRANSLATIONS.hi.passwordValidation.enterCurrentPassword);

    expect(
      validateChangePasswordInput(
        { currentPassword: 'OldPassword1', newPassword: 'short', confirmNewPassword: 'short' },
        'hi',
      ),
    ).toBe(TRANSLATIONS.hi.passwordValidation.minLength);

    expect(
      validateChangePasswordInput(
        {
          currentPassword: 'OldPassword1',
          newPassword: 'lowercase1',
          confirmNewPassword: 'lowercase1',
        },
        'hi',
      ),
    ).toBe(TRANSLATIONS.hi.passwordValidation.complexity);

    expect(
      validateChangePasswordInput(
        {
          currentPassword: 'OldPassword1',
          newPassword: 'NewPassword1',
          confirmNewPassword: 'MismatchPassword1',
        },
        'hi',
      ),
    ).toBe(TRANSLATIONS.hi.passwordValidation.mismatch);
  });

  it('maps Firebase auth and password-change error codes to Hindi when language is hi', () => {
    expect(mapFirebaseAuthError({ code: 'auth/invalid-credential' }, 'hi')).toBe(
      TRANSLATIONS.hi.authErrors.invalidCredentials,
    );
    expect(mapChangePasswordError({ code: 'auth/wrong-password' }, () => 'fallback', 'hi')).toBe(
      TRANSLATIONS.hi.passwordValidation.wrongCurrentPassword,
    );
  });
});

describe('Full application views render completely in Hindi while preserving user content', () => {
  beforeEach(() => {
    mockUseAuth.mockReturnValue({
      profile: buildProfile(),
      updateDisplayName: vi.fn(),
      changePassword: vi.fn(),
      deleteAccount: vi.fn(),
    });
  });

  it('renders TopBar and Sidebar in Hindi across routes', () => {
    const profile = buildProfile();
    const topBarHtml = renderToStaticMarkup(
      createElement(TopBar, {
        activeSection: 'dashboard',
        language: 'hi',
        onChangeLanguage: vi.fn(),
        theme: 'light',
        onToggleTheme: vi.fn(),
        onStartNewAnalysis: vi.fn(),
        onOpenMobileMenu: vi.fn(),
        isTranslating: false,
        profile,
        onOpenProfile: vi.fn(),
        onOpenAccountSettings: vi.fn(),
        onSignOut: vi.fn(),
      }),
    );
    expect(topBarHtml).toContain('डैशबोर्ड');
    expect(topBarHtml).toContain('नया विश्लेषण');
    expect(topBarHtml).toMatch(/data-language-option="hi"[^>]*aria-pressed="true"/);

    const sidebarHtml = renderToStaticMarkup(
      createElement(Sidebar, {
        activeSection: 'analyze',
        onSelectSection: vi.fn(),
        language: 'hi',
        hasReport: true,
        savedCount: 2,
        mobileOpen: false,
        onCloseMobile: vi.fn(),
        profile,
      }),
    );
    expect(sidebarHtml).toContain('जानकारी का विश्लेषण');
    expect(sidebarHtml).toContain('सत्यापन परिणाम');
    expect(sidebarHtml).toContain('कार्रवाई सूची');
    expect(sidebarHtml).toContain('मेरी प्रोफ़ाइल');
    expect(sidebarHtml).toContain('अस्पष्टता से स्पष्ट कार्रवाई तक');
  });

  it('renders ProfileView in Hindi for both email/password and Google-only users', () => {
    const pwHtml = renderToStaticMarkup(
      createElement(ProfileView, {
        language: 'hi',
        focusSection: 'password',
        onAccountDeleted: vi.fn(),
      }),
    );
    expect(pwHtml).toContain('मेरी प्रोफ़ाइल');
    expect(pwHtml).toContain('प्रदर्शित नाम');
    expect(pwHtml).toContain('पासवर्ड बदलें');
    expect(pwHtml).toContain('वर्तमान पासवर्ड');
    expect(pwHtml).toContain('नया पासवर्ड');
    expect(pwHtml).toContain('नए पासवर्ड की पुष्टि करें');
    expect(pwHtml).toContain('खाता हटाएँ');

    mockUseAuth.mockReturnValue({
      profile: buildProfile({
        authProvider: 'google.com',
        linkedProviders: ['google.com'],
        hasPasswordProvider: false,
        hasGoogleProvider: true,
      }),
      updateDisplayName: vi.fn(),
      changePassword: vi.fn(),
      deleteAccount: vi.fn(),
    });
    const googleHtml = renderToStaticMarkup(
      createElement(ProfileView, {
        language: 'hi',
        focusSection: 'password',
        onAccountDeleted: vi.fn(),
      }),
    );
    expect(googleHtml).toContain('Google खाता प्रबंधित करें');
    expect(googleHtml).toContain('आपका पासवर्ड Google द्वारा प्रबंधित है');
  });

  it('renders InputWorkspace, VerificationView, ActionChecklistView, SavedReportsView, and InfoViews in Hindi while preserving raw user content', () => {
    const sampleReport = buildSampleReport('hi');
    const savedEntry: SavedReportEntry = {
      id: sampleReport.requestId,
      savedAt: '2026-06-01T11:00:00.000Z',
      report: sampleReport,
    };

    const workspaceHtml = renderToStaticMarkup(
      createElement(InputWorkspace, {
        language: 'hi',
        health: null,
        isDashboardHero: true,
        isAnalyzing: false,
        processingStepIndex: 0,
        errorMessage: null,
        enableExternalVerification: false,
        onToggleExternalVerification: vi.fn(),
        onSubmitText: vi.fn(),
        onSubmitFile: vi.fn(),
      }),
    );
    expect(workspaceHtml).toContain('भ्रामक जानकारी को स्पष्ट अगले कदमों में बदलें।');
    expect(workspaceHtml).toContain('टेक्स्ट पेस्ट करें');
    expect(workspaceHtml).toContain('काल्पनिक डेमो परिदृश्य');
    // Demo scenario copy is localized, while actual scenario data payload stays intact in source
    expect(DEMO_SCENARIOS[0].text).toContain('HORIZON VALLEY TECHNICAL COLLEGE');

    const verificationHtml = renderToStaticMarkup(
      createElement(VerificationView, {
        report: sampleReport,
        language: 'hi',
        isTranslating: false,
        isVerifying: false,
        onTranslate: vi.fn(),
        onRerunVerification: vi.fn(),
        onGoToChecklist: vi.fn(),
        onGoToAnalyze: vi.fn(),
      }),
    );
    expect(verificationHtml).toContain('सरल भाषा में सारांश');
    expect(verificationHtml).toContain('दावा-दर-दावा सत्यापन विवरण');
    expect(verificationHtml).toContain('कार्रवाई सूची देखें');
    expect(verificationHtml).toContain('सार्वजनिक सूचना');
    // User-submitted report title stays preserved
    expect(verificationHtml).toContain('Municipal Water Notice');

    const checklistHtml = renderToStaticMarkup(
      createElement(ActionChecklistView, {
        report: sampleReport,
        language: 'hi',
        saveOptIn: false,
        onToggleActionStatus: vi.fn(),
        onSaveReport: vi.fn(),
        onEnableOptInAndSave: vi.fn(),
        onGoToVerification: vi.fn(),
        onGoToAnalyze: vi.fn(),
      }),
    );
    expect(checklistHtml).toContain('कार्य योजना:');
    expect(checklistHtml).toContain('अभी करें');
    expect(checklistHtml).toContain('प्राथमिकता: उच्च');
    expect(checklistHtml).toContain('पूर्ण चिह्नित करें');

    const savedHtml = renderToStaticMarkup(
      createElement(SavedReportsView, {
        language: 'hi',
        saveOptIn: true,
        savedReports: [savedEntry],
        onToggleOptIn: vi.fn(),
        onOpenReport: vi.fn(),
        onDeleteReport: vi.fn(),
        onClearAll: vi.fn(),
        onGoToAnalyze: vi.fn(),
      }),
    );
    expect(savedHtml).toContain('स्थानीय रूप से संग्रहीत रिपोर्ट (1)');
    expect(savedHtml).toContain('सभी सहेजा गया डेटा हटाएँ');
    expect(savedHtml).toContain('खोलें');

    const howHtml = renderToStaticMarkup(createElement(HowItWorksView, { language: 'hi' }));
    expect(howHtml).toContain('LifeBridge AI कैसे काम करता है');

    const privacyHtml = renderToStaticMarkup(
      createElement(PrivacyAndSafetyView, { language: 'hi' }),
    );
    expect(privacyHtml).toContain('गोपनीयता, डेटा संग्रहण और सुरक्षा प्रतिबद्धताएँ');

    const settingsHtml = renderToStaticMarkup(
      createElement(SettingsAndAccessibilityView, {
        theme: 'dark',
        onSetTheme: vi.fn(),
        language: 'hi',
        onSetLanguage: vi.fn(),
        textScale: 'standard',
        onSetTextScale: vi.fn(),
        highContrast: false,
        onSetHighContrast: vi.fn(),
        enableExternalVerification: false,
        onSetExternalVerification: vi.fn(),
        health: null,
      }),
    );
    expect(settingsHtml).toContain('सेटिंग्स और सुगम्यता');
    expect(settingsHtml).toContain('इंटरफ़ेस और आउटपुट भाषा');
    expect(settingsHtml).toMatch(/data-language-option="hi"[^>]*aria-pressed="true"/);
  });
});

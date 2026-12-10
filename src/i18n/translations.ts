import type { SupportedLanguage } from '../types/lifebridge';

export interface DemoScenarioCopy {
  label: string;
  badge: string;
  description: string;
  expectedBehavior: string;
}

export interface TranslationCatalog {
  common: {
    brand: string;
    tagline: string;
    languageSelectorLabel: string;
    englishShort: string;
    hindiShort: string;
    englishOptionLabel: string;
    hindiOptionLabel: string;
    switchToLightTheme: string;
    switchToDarkTheme: string;
    closeNavMenu: string;
    openNavMenu: string;
    mainNavigationLabel: string;
    navigationDrawerLabel: string;
    breadcrumbLabel: string;
    cancel: string;
    remove: string;
    loading: string;
  };
  nav: {
    dashboard: string;
    analyze: string;
    verification: string;
    checklist: string;
    saved: string;
    how_it_works: string;
    privacy: string;
    settings: string;
    profile: string;
  };
  app: {
    restoringSession: string;
    backToSignIn: string;
    analyzeGenericError: string;
    uploadGenericError: string;
    translateGenericError: string;
    verifyGenericError: string;
  };
  topBar: {
    newAnalysis: string;
    newShort: string;
    accountProfileMenu: string;
    userAccountActions: string;
    myProfile: string;
    accountSettings: string;
    changePassword: string;
    signOut: string;
    deleteAccount: string;
  };
  sidebar: {
    disclaimer: string;
  };
  auth: {
    heroBadge: string;
    heroTitle: string;
    heroDescription: string;
    privacyCardTitle: string;
    privacyBullet1: string;
    privacyBullet2: string;
    privacyBullet3: string;
    howItWorks: string;
    privacyAndSafety: string;
    firebaseConfigMissingTitle: string;
    firebaseConfigMissingDetailPrefix: string;
    firebaseConfigMissingDetailSuffix: string;
    loginTitle: string;
    loginSubtitle: string;
    continueWithGoogle: string;
    orSignInWithEmail: string;
    emailAddress: string;
    emailPlaceholder: string;
    password: string;
    passwordPlaceholder: string;
    showPassword: string;
    hidePassword: string;
    forgotPassword: string;
    signIn: string;
    signingIn: string;
    needAccount: string;
    createAnAccount: string;
    signupTitle: string;
    signupSubtitle: string;
    signUpWithGoogle: string;
    orRegisterWithEmail: string;
    fullName: string;
    fullNamePlaceholder: string;
    passwordRequirementsPlaceholder: string;
    confirmPassword: string;
    reenterPasswordPlaceholder: string;
    showConfirmPassword: string;
    hideConfirmPassword: string;
    createAccountButton: string;
    creatingAccount: string;
    alreadyHaveAccount: string;
    signInLink: string;
    backToSignIn: string;
    forgotTitle: string;
    forgotSubtitle: string;
    sendResetLink: string;
    sendingLink: string;
    resetTitle: string;
    validatingResetLink: string;
    resetMissingCodeMessage: string;
    requestResetEmailButton: string;
    resettingPasswordFor: string;
    newPassword: string;
    confirmNewPassword: string;
    reenterNewPasswordPlaceholder: string;
    updatePassword: string;
    updatingPassword: string;
    verifyTitle: string;
    verifySentMessage: (email: string) => string;
    verifyFallbackMessage: string;
    completingVerification: string;
    continueToApp: string;
    iveVerifiedRefresh: string;
    resendInSeconds: (seconds: number) => string;
    resendVerificationEmail: string;
    signOutUseAnotherAccount: string;
    validation: {
      invalidEmail: string;
      enterPassword: string;
      enterFullName: string;
      passwordMinLength: string;
      passwordComplexity: string;
      passwordsDoNotMatchSignup: string;
      passwordsDoNotMatch: string;
      missingResetCode: string;
      notVerifiedYet: string;
      resetLinkInvalidOrExpired: string;
      verificationLinkInvalidOrExpired: string;
    };
    notices: {
      emailVerifiedRedirecting: string;
      accountCreatedVerifyEmail: string;
      resetLinkSent: string;
      passwordUpdatedSignIn: string;
      verificationEmailSent: string;
      emailVerifiedOpeningApp: string;
    };
    fallbackErrors: {
      signInFailed: string;
      signUpFailed: string;
      googleSignInFailed: string;
      sendResetFailed: string;
      resetPasswordFailed: string;
      resendVerificationFailed: string;
      refreshVerificationFailed: string;
    };
  };
  workspace: {
    heroSupporting: string;
    heroHeadline: string;
    heroSubheading: string;
    primaryCta: string;
    analyzingCta: string;
    immediateDangerTitle: string;
    immediateDangerBody: string;
    submitCardTitle: string;
    submitCardSubtitle: string;
    inputModeAria: string;
    tabs: {
      text: string;
      image: string;
      document: string;
      voice: string;
    };
    textLabel: string;
    textPlaceholder: string;
    clearText: string;
    imageUploadTitle: string;
    imageUploadHint: string;
    chooseImage: string;
    imagePreviewAlt: string;
    docUploadTitle: string;
    docUploadHint: string;
    chooseDocument: string;
    documentFallbackType: string;
    voiceUnavailableTitle: string;
    voiceUnavailableDesc: string;
    voiceDictateTitle: string;
    voiceDictateDesc: string;
    stopRecording: string;
    startDictation: string;
    editableTranscriptLabel: string;
    voicePlaceholder: string;
    externalVerificationLabel: string;
    externalVerificationOn: string;
    externalVerificationOff: string;
    processingTitle: string;
    processingSteps: [string, string, string, string];
    demoTitle: string;
    demoSubtitle: string;
    expectedPrefix: string;
    loadDemoInput: string;
    demoScenarios: Record<string, DemoScenarioCopy>;
    validation: {
      unsupportedImage: string;
      imageTooLarge: string;
      unsupportedDocument: string;
      documentTooLarge: string;
      voiceError: string;
      voiceStartError: string;
      textTooShort: string;
      textTooLong: string;
      voiceTooShort: string;
      noImageSelected: string;
      noDocSelected: string;
    };
  };
  verification: {
    emptyTitle: string;
    emptyDescription: string;
    emptyCta: string;
    emergencyImmediate: string;
    emergencyUrgent: string;
    emergencyIndeterminate: string;
    indicatorsLabel: string;
    promptInjectionTitle: string;
    promptInjectionBody: (patterns: string) => string;
    confidenceLabel: string;
    idLabel: string;
    translating: string;
    translateToHindi: string;
    translateToEnglish: string;
    checking: string;
    reverify: string;
    viewActionChecklist: string;
    summaryHeading: string;
    translationDisclaimer: string;
    metrics: {
      verified: string;
      sourceMatched: string;
      unverified: string;
      contradicted: string;
    };
    fabricatedCitationsBlocked: (count: number) => string;
    contradictionsHeading: string;
    breakdownHeading: string;
    externalChecksLabel: string;
    externalEnabled: string;
    externalNotVerified: string;
    methodLabel: string;
    factsVsInterpretationsHeading: string;
    noDiscreteFacts: string;
    aiInterpretation: string;
    directSourceFact: string;
    statusLabel: string;
    evidenceLabel: string;
    noVerbatimQuote: string;
    entitiesHeading: string;
    importantDates: string;
    noneExtracted: string;
    locations: string;
    noneMentioned: string;
    organizationsAndContacts: string;
    noneIdentified: string;
    missingAndVerifyHeading: string;
    missingOrUnclear: string;
    noMajorGaps: string;
    recommendedOfficialSources: string;
    contactIssuingOrg: string;
    originalSourcePreview: string;
    hideOriginalText: string;
    showOriginalText: string;
    statusLabels: {
      verified: string;
      partially_verified: string;
      contradicted: string;
      unverified: string;
    };
    categories: Record<string, string>;
    confidenceValues: Record<string, string>;
    factStatusValues: Record<string, string>;
  };
  checklist: {
    emptyTitle: string;
    emptyDescription: string;
    emptyCta: string;
    actionPlanPrefix: string;
    actionsCompletedSuffix: string;
    copyChecklist: string;
    copied: string;
    downloadMd: string;
    downloadJson: string;
    savedLocally: string;
    saveReport: string;
    verificationDetails: string;
    newAnalysis: string;
    optInTitle: string;
    optInDescription: string;
    enableAndSave: string;
    keepTransientOnly: string;
    itemSingular: string;
    itemPlural: string;
    priorityLabel: string;
    deadlineLabel: string;
    whyRecommended: string;
    evidenceLabel: string;
    safetyNoteLabel: string;
    reopenAction: string;
    markComplete: string;
    reopenAria: (title: string) => string;
    markCompleteAria: (title: string) => string;
    buckets: {
      do_now: { title: string; subtitle: string };
      do_next: { title: string; subtitle: string };
      follow_up: { title: string; subtitle: string };
      needs_confirmation: { title: string; subtitle: string };
    };
    priorities: Record<string, string>;
    verificationStatuses: {
      verified: string;
      partially_verified: string;
      unverified: string;
    };
  };
  saved: {
    title: string;
    description: string;
    localSavingEnabled: string;
    enableLocalSaving: string;
    emptyTitle: string;
    emptyEnabledDesc: string;
    emptyDisabledDesc: string;
    goToAnalyze: string;
    storedReportsTitle: (count: number) => string;
    deleteAll: string;
    savedPrefix: string;
    confidenceLabel: string;
    open: string;
    deleteAria: (title: string) => string;
  };
  info: {
    howItWorksTitle: string;
    howItWorksSubtitle: string;
    howItWorksSteps: Array<{ num: string; title: string; detail: string }>;
    privacyTitle: string;
    privacySections: Array<{ title: string; body: string }>;
    settingsTitle: string;
    settingsSubtitle: string;
    colorThemeTitle: string;
    colorThemeDesc: string;
    themeLight: string;
    themeDark: string;
    languageTitle: string;
    languageDesc: string;
    languageOptionEn: string;
    languageOptionHi: string;
    textScaleTitle: string;
    textScaleDesc: string;
    textScaleOptions: {
      standard: string;
      large: string;
      xlarge: string;
    };
    highContrastTitle: string;
    highContrastDesc: string;
    highContrastAria: string;
    externalVerificationTitle: string;
    externalVerificationDescOn: string;
    externalVerificationDescOff: string;
    externalVerificationAria: string;
  };
  profile: {
    title: string;
    verifiedEmailBadge: string;
    googleSignInBadge: string;
    emailPasswordBadge: string;
    displayNameLabel: string;
    saveProfile: string;
    savingProfile: string;
    profileUpdated: string;
    displayNameMinError: string;
    profileUpdateError: string;
    changePasswordTitle: string;
    changePasswordSubtitle: string;
    hideForm: string;
    changePasswordToggle: string;
    googleOnlyMessage: string;
    manageGoogleAccount: string;
    multiProviderNotice: string;
    currentPasswordLabel: string;
    showCurrentPasswordAria: string;
    hideCurrentPasswordAria: string;
    newPasswordLabel: string;
    newPasswordPlaceholder: string;
    showNewPasswordAria: string;
    hideNewPasswordAria: string;
    strengthWeak: string;
    strengthFair: string;
    strengthStrong: string;
    strengthDefaultHint: string;
    confirmNewPasswordLabel: string;
    showConfirmPasswordAria: string;
    hideConfirmPasswordAria: string;
    passwordsNotMatchingYet: string;
    updatePassword: string;
    updatingPassword: string;
    passwordUpdatedSuccess: string;
    changePasswordErrorFallback: string;
    deleteAccountTitle: string;
    deleteAccountDescription: string;
    deleteAccountButton: string;
    deleteGoogleNotice: string;
    deletePasswordNotice: string;
    deletePasswordAria: string;
    deletePasswordPlaceholder: string;
    showPasswordAria: string;
    hidePasswordAria: string;
    confirmPermanentDelete: string;
    deletingAccount: string;
    deletePasswordRequired: string;
    deleteAccountErrorFallback: string;
  };
  passwordValidation: {
    enterCurrentPassword: string;
    minLength: string;
    complexity: string;
    differentFromCurrent: string;
    mismatch: string;
    notSignedInWithEmail: string;
    googleOnlyBlocked: string;
    wrongCurrentPassword: string;
    weakPassword: string;
    requiresRecentLogin: string;
    networkError: string;
  };
  authErrors: {
    notConfigured: string;
    mustSignInResend: string;
    mustSignInUpdateProfile: string;
    displayNameEmpty: string;
    mustSignInDelete: string;
    deleteConfirmPasswordRequired: string;
    invalidEmail: string;
    userDisabled: string;
    invalidCredentials: string;
    emailInUse: string;
    weakPassword: string;
    tooManyRequests: string;
    networkFailed: string;
    popupClosed: string;
    popupBlocked: string;
    unauthorizedDomain: (host: string) => string;
    requiresRecentLogin: string;
    expiredActionCode: string;
    invalidActionCode: string;
    operationNotAllowed: string;
    invalidApiKey: string;
    generic: string;
  };
  errorBoundary: {
    title: string;
    fallbackMessage: string;
    reloadWorkspace: string;
  };
}

export const TRANSLATIONS: Record<SupportedLanguage, TranslationCatalog> = {
  en: {
    common: {
      brand: 'LifeBridge AI',
      tagline: 'From Chaos to Action',
      languageSelectorLabel: 'Language selector',
      englishShort: 'EN',
      hindiShort: 'हिंदी',
      englishOptionLabel: 'English',
      hindiOptionLabel: 'हिंदी (Hindi)',
      switchToLightTheme: 'Switch to light theme',
      switchToDarkTheme: 'Switch to dark theme',
      closeNavMenu: 'Close navigation menu',
      openNavMenu: 'Open navigation menu',
      mainNavigationLabel: 'Main navigation',
      navigationDrawerLabel: 'Navigation drawer',
      breadcrumbLabel: 'Breadcrumb',
      cancel: 'Cancel',
      remove: 'Remove',
      loading: 'Loading...',
    },
    nav: {
      dashboard: 'Dashboard',
      analyze: 'Analyze Information',
      verification: 'Verification Results',
      checklist: 'Action Checklist',
      saved: 'Saved Reports',
      how_it_works: 'How It Works',
      privacy: 'Privacy and Safety',
      settings: 'Settings and Accessibility',
      profile: 'My Profile',
    },
    app: {
      restoringSession: 'Restoring your secure LifeBridge AI session...',
      backToSignIn: 'Back to Sign In',
      analyzeGenericError: 'Unable to complete analysis. Please try again.',
      uploadGenericError: 'Unable to process the uploaded file. Please try again.',
      translateGenericError: 'Unable to translate report.',
      verifyGenericError: 'Unable to re-verify claims.',
    },
    topBar: {
      newAnalysis: 'New Analysis',
      newShort: 'New',
      accountProfileMenu: 'Account profile menu',
      userAccountActions: 'User account actions',
      myProfile: 'My Profile',
      accountSettings: 'Account Settings',
      changePassword: 'Change Password',
      signOut: 'Sign Out',
      deleteAccount: 'Delete Account',
    },
    sidebar: {
      disclaimer:
        'This is an AI assistance tool, not an official emergency service. Always confirm critical alerts with local authorities.',
    },
    auth: {
      heroBadge: 'Verified Civic Clarity & Safe Action Plans',
      heroTitle: 'Understand complex notices. Verify what matters.',
      heroDescription:
        'Sign in to analyze confusing public notices, community alerts, documents, and images with Gemini structured extraction, evidence checking, and prioritized checklists.',
      privacyCardTitle: 'Privacy & Verification',
      privacyBullet1: 'Transient document analysis — files are processed in memory only.',
      privacyBullet2: 'Protected backend API endpoints verify your signed-in identity server-side.',
      privacyBullet3: 'Opt-in saved reports stay isolated strictly to your verified account.',
      howItWorks: 'How It Works',
      privacyAndSafety: 'Privacy & Safety',
      firebaseConfigMissingTitle:
        'Firebase Authentication environment variables (VITE_FIREBASE_*) are missing or incomplete.',
      firebaseConfigMissingDetailPrefix: 'Missing:',
      firebaseConfigMissingDetailSuffix:
        'Add them to .env.local for local dev, or in AI Studio Secrets / Cloud Run environment variables for deployed builds, then restart.',
      loginTitle: 'Sign in to LifeBridge AI',
      loginSubtitle: 'Access your analysis workspace, verification tools, and saved checklists.',
      continueWithGoogle: 'Continue with Google',
      orSignInWithEmail: 'or sign in with email',
      emailAddress: 'Email address',
      emailPlaceholder: 'you@example.com',
      password: 'Password',
      passwordPlaceholder: 'Enter your password',
      showPassword: 'Show password',
      hidePassword: 'Hide password',
      forgotPassword: 'Forgot password?',
      signIn: 'Sign In',
      signingIn: 'Signing in...',
      needAccount: 'Need an account?',
      createAnAccount: 'Create an account',
      signupTitle: 'Create your LifeBridge AI account',
      signupSubtitle:
        'We only collect your name and email address to personalize and secure your workspace.',
      signUpWithGoogle: 'Sign up with Google',
      orRegisterWithEmail: 'or register with email',
      fullName: 'Full Name',
      fullNamePlaceholder: 'Alex Rivera',
      passwordRequirementsPlaceholder: 'At least 8 characters, mixed case & number',
      confirmPassword: 'Confirm Password',
      reenterPasswordPlaceholder: 'Re-enter your password',
      showConfirmPassword: 'Show confirm password',
      hideConfirmPassword: 'Hide confirm password',
      createAccountButton: 'Create Account',
      creatingAccount: 'Creating account...',
      alreadyHaveAccount: 'Already have an account?',
      signInLink: 'Sign in',
      backToSignIn: 'Back to Sign In',
      forgotTitle: 'Reset your password',
      forgotSubtitle:
        'Enter the email address associated with your account and we will send a secure Firebase password-reset link.',
      sendResetLink: 'Send Password Reset Link',
      sendingLink: 'Sending link...',
      resetTitle: 'Choose a new password',
      validatingResetLink: 'Validating your password reset link...',
      resetMissingCodeMessage:
        'Open the password-reset link sent to your email to reach this page with a valid reset token, or request a new reset email.',
      requestResetEmailButton: 'Request Password Reset Email',
      resettingPasswordFor: 'Resetting password for',
      newPassword: 'New Password',
      confirmNewPassword: 'Confirm New Password',
      reenterNewPasswordPlaceholder: 'Re-enter your new password',
      updatePassword: 'Update Password',
      updatingPassword: 'Updating password...',
      verifyTitle: 'Verify your email address',
      verifySentMessage: (email: string) =>
        `We sent a verification email to ${email}. Click the link in that email to activate your LifeBridge AI workspace.`,
      verifyFallbackMessage: 'Sign in and click the verification link in your inbox to continue.',
      completingVerification: 'Completing email verification...',
      continueToApp: 'Continue to App',
      iveVerifiedRefresh: "I've Verified — Refresh",
      resendInSeconds: (seconds: number) => `Resend in ${seconds}s`,
      resendVerificationEmail: 'Resend Verification Email',
      signOutUseAnotherAccount: 'Sign out and use another account',
      validation: {
        invalidEmail: 'Please enter a valid email address.',
        enterPassword: 'Please enter your password.',
        enterFullName: 'Please enter your name (at least 2 characters).',
        passwordMinLength: 'Password must be at least 8 characters long.',
        passwordComplexity: 'Password must include uppercase, lowercase, and at least one number.',
        passwordsDoNotMatchSignup: 'Passwords do not match. Please re-enter both fields.',
        passwordsDoNotMatch: 'Passwords do not match.',
        missingResetCode: 'Missing password reset code. Open the reset link from your email again.',
        notVerifiedYet:
          'Your email is not verified yet. Click the link in your inbox, then refresh again.',
        resetLinkInvalidOrExpired: 'Invalid or expired reset link.',
        verificationLinkInvalidOrExpired: 'Verification link is invalid or expired.',
      },
      notices: {
        emailVerifiedRedirecting: 'Your email has been verified! Redirecting to LifeBridge AI...',
        accountCreatedVerifyEmail:
          'Account created! We sent a verification link to your email address. Please verify before continuing.',
        resetLinkSent:
          'If an account exists for that email address, a password reset link has been sent. Check your inbox and spam folder.',
        passwordUpdatedSignIn:
          'Your password has been updated. You can now sign in with your new password.',
        verificationEmailSent:
          'Verification email sent. Please check your inbox and click the verification link.',
        emailVerifiedOpeningApp: 'Email verified! Opening LifeBridge AI...',
      },
      fallbackErrors: {
        signInFailed: 'Unable to sign in.',
        signUpFailed: 'Unable to create account.',
        googleSignInFailed: 'Google sign-in failed.',
        sendResetFailed: 'Could not send reset email.',
        resetPasswordFailed: 'Unable to reset password.',
        resendVerificationFailed: 'Unable to resend verification email.',
        refreshVerificationFailed: 'Could not refresh verification status.',
      },
    },
    workspace: {
      heroSupporting: 'Understand complex information. Verify what matters. Take the next step.',
      heroHeadline: 'Turn confusing information into clear next steps.',
      heroSubheading:
        'Paste a message, upload a document, or share a notice. LifeBridge AI helps you understand it, check what is known, and decide what to do next.',
      primaryCta: 'Analyze Information',
      analyzingCta: 'Analyzing & Verifying...',
      immediateDangerTitle:
        'Immediate safety warning: Potential life-safety emergency indicators detected',
      immediateDangerBody:
        'If someone is in immediate danger, contact your local emergency services right away. Do not wait for AI analysis or external verification before seeking help.',
      submitCardTitle: 'Submit Information for Analysis & Verification',
      submitCardSubtitle:
        'Uploads and pasted text are processed transiently and never saved on our servers.',
      inputModeAria: 'Input mode',
      tabs: {
        text: 'Paste Text',
        image: 'Upload Image',
        document: 'Upload Document',
        voice: 'Voice',
      },
      textLabel: 'Message, notice, report, or instructions',
      textPlaceholder:
        'Paste a forwarded alert, college or government notice, clinic letter, or multi-step set of instructions...',
      clearText: 'Clear text',
      imageUploadTitle: 'Upload a photo or scan of a notice, letter, or form',
      imageUploadHint: 'PNG, JPEG, or WEBP · Maximum 10 MB · Validated by file signature on server',
      chooseImage: 'Choose Image',
      imagePreviewAlt: 'Preview of uploaded notice or document',
      docUploadTitle: 'Upload a PDF or plain-text (.txt) document',
      docUploadHint:
        'PDF and UTF-8 TXT · Maximum 10 MB · Scanned PDFs automatically route to Gemini document vision',
      chooseDocument: 'Choose Document',
      documentFallbackType: 'document',
      voiceUnavailableTitle: 'Voice input is unavailable in this browser',
      voiceUnavailableDesc:
        'Your current browser does not expose the Web Speech Recognition API. Please use Paste Text, Upload Image, or Upload Document instead.',
      voiceDictateTitle: 'Dictate an announcement or spoken instructions',
      voiceDictateDesc: 'Review and edit the transcript below before submitting for verification.',
      stopRecording: 'Stop Recording',
      startDictation: 'Start Dictation',
      editableTranscriptLabel: 'Editable Transcript',
      voicePlaceholder:
        'Spoken text will appear here. You can edit any words before running analysis...',
      externalVerificationLabel: 'Attempt external web verification when configured',
      externalVerificationOn:
        'Enabled on server via Google Search grounding; uncorroborated claims remain labeled unverified.',
      externalVerificationOff:
        'Currently disabled on server — claims will be compared strictly against your submitted source and marked "Not independently verified".',
      processingTitle: 'Processing pipeline',
      processingSteps: [
        'Validating input and safety indicators',
        'Extracting readable content securely',
        'Generating structured plain-language analysis with Gemini',
        'Cross-checking source evidence and gating action safety',
      ],
      demoTitle: 'Fictional Demo Scenarios',
      demoSubtitle: 'Load realistic samples to test extraction and verification',
      expectedPrefix: 'Expected:',
      loadDemoInput: 'Load Demo Input',
      demoScenarios: {
        college_notice: {
          label: 'Scenario A: College Notice',
          badge: 'Fictional demo · Public notice',
          description:
            'Fictional college registration notice with a deadline, required documents, and an ambiguous date.',
          expectedBehavior:
            'Extracts deadline and documents, flags numeric date ambiguity and missing portal link.',
        },
        community_road: {
          label: 'Scenario B: Community Safety Report',
          badge: 'Fictional demo · Community report',
          description:
            'Fictional neighborhood message reporting a flooded road and downed line after heavy rain.',
          expectedBehavior:
            'Flags urgent caution, separates unverified resident claims from official confirmation, and advises official checks.',
        },
        complicated_instructions: {
          label: 'Scenario C: Complicated Instructions',
          badge: 'Fictional demo · Multi-task letter',
          description:
            'Fictional grant/housing renewal instructions with multiple steps, conflicting dates, and missing details.',
          expectedBehavior:
            'Converts tangled prose into Do Now / Do Next / Needs Confirmation actions and flags contradictory dates.',
        },
      },
      validation: {
        unsupportedImage: 'Unsupported image format. Please upload a PNG, JPEG, or WEBP image.',
        imageTooLarge: 'Image exceeds the 10 MB size limit.',
        unsupportedDocument: 'Unsupported document format. Please upload a PDF or TXT file.',
        documentTooLarge: 'Document exceeds the 10 MB size limit.',
        voiceError: 'Voice transcription encountered a microphone or browser permission error.',
        voiceStartError: 'Unable to start browser speech recognition.',
        textTooShort:
          'Please enter at least 10 characters so LifeBridge AI has enough context to analyze.',
        textTooLong: 'Input exceeds the 25,000-character limit.',
        voiceTooShort:
          'Please record or enter at least 10 characters of spoken text to analyze.',
        noImageSelected: 'Please select an image file (PNG, JPEG, or WEBP) before analyzing.',
        noDocSelected: 'Please select a PDF or TXT document before analyzing.',
      },
    },
    verification: {
      emptyTitle: 'No verification report yet',
      emptyDescription:
        'Submit text, an image, a document, or a voice transcript to inspect extracted evidence, contradictions, and verification results.',
      emptyCta: 'Analyze Information',
      emergencyImmediate: 'Immediate Danger Warning — Contact Local Emergency Services',
      emergencyUrgent: 'Urgent Caution Detected — Confirm Through Official Channels',
      emergencyIndeterminate:
        'Urgency Language Detected — Severity Cannot Be Determined Automatically',
      indicatorsLabel: 'Indicators:',
      promptInjectionTitle: 'Untrusted instruction patterns detected and neutralized',
      promptInjectionBody: (patterns: string) =>
        `The submitted input contained directive-style text (${patterns}). LifeBridge AI treated the submission strictly as untrusted data and routed affected action items to Needs Confirmation.`,
      confidenceLabel: 'Confidence:',
      idLabel: 'ID:',
      translating: 'Translating...',
      translateToHindi: 'Translate to हिंदी',
      translateToEnglish: 'Translate to English',
      checking: 'Checking...',
      reverify: 'Re-verify',
      viewActionChecklist: 'View Action Checklist',
      summaryHeading: 'Plain-Language Summary',
      translationDisclaimer:
        'Translated for readability only. Translation does not verify underlying claims.',
      metrics: {
        verified: 'Verified',
        sourceMatched: 'Source-Matched',
        unverified: 'Unverified',
        contradicted: 'Contradicted',
      },
      fabricatedCitationsBlocked: (count: number) =>
        `Verification guard stripped ${count} ungrounded quote(s) or model-invented reference(s) that could not be confirmed in the source text.`,
      contradictionsHeading: 'Contradictions and Consistency Checks',
      breakdownHeading: 'Claim-by-Claim Verification Breakdown',
      externalChecksLabel: 'External checks:',
      externalEnabled: 'Enabled',
      externalNotVerified: 'Not independently verified',
      methodLabel: 'Method:',
      factsVsInterpretationsHeading: 'Extracted Facts vs. AI Interpretations',
      noDiscreteFacts: 'No discrete factual claims were extracted.',
      aiInterpretation: 'AI Interpretation',
      directSourceFact: 'Direct Source Fact',
      statusLabel: 'Status:',
      evidenceLabel: 'Evidence:',
      noVerbatimQuote: 'No verbatim quote confirmed in submitted source.',
      entitiesHeading: 'Dates, Locations & Organizations',
      importantDates: 'Important Dates',
      noneExtracted: 'None extracted.',
      locations: 'Locations',
      noneMentioned: 'None mentioned.',
      organizationsAndContacts: 'Organizations & Contacts',
      noneIdentified: 'None identified.',
      missingAndVerifyHeading: 'Missing Information & Where to Verify',
      missingOrUnclear: 'Missing or Unclear Details',
      noMajorGaps: 'No major gaps flagged.',
      recommendedOfficialSources: 'Recommended Official Sources to Check',
      contactIssuingOrg: 'Contact the issuing organization directly.',
      originalSourcePreview: 'Original Source Preview',
      hideOriginalText: 'Hide Original Text',
      showOriginalText: 'Show Original Text',
      statusLabels: {
        verified: 'Verified',
        partially_verified: 'Partially Verified (Source Match)',
        contradicted: 'Contradicted',
        unverified: 'Unverified',
      },
      categories: {
        emergency: 'Emergency',
        public_notice: 'Public Notice',
        government_document: 'Government Document',
        health_information: 'Health Information',
        education: 'Education',
        community_issue: 'Community Issue',
        general: 'General',
      },
      confidenceValues: {
        high: 'High',
        medium: 'Medium',
        low: 'Low',
      },
      factStatusValues: {
        extracted: 'Extracted',
        ambiguous: 'Ambiguous',
        missing: 'Missing',
      },
    },
    checklist: {
      emptyTitle: 'No action checklist generated yet',
      emptyDescription:
        'Analyze a notice, report, or document first to generate a prioritized, verification-gated checklist.',
      emptyCta: 'Analyze Information',
      actionPlanPrefix: 'Action Plan:',
      actionsCompletedSuffix:
        'actions completed · LifeBridge AI does not submit forms, call services, or send personal data automatically.',
      copyChecklist: 'Copy Checklist',
      copied: 'Copied',
      downloadMd: 'Download .md',
      downloadJson: 'Download .json',
      savedLocally: 'Saved Locally',
      saveReport: 'Save Report',
      verificationDetails: 'Verification Details',
      newAnalysis: 'New Analysis',
      optInTitle: 'Informed opt-in required to save reports',
      optInDescription:
        "LifeBridge AI does not store reports on servers. Enabling local saving stores this report only in your current browser's localStorage on this device until you delete it.",
      enableAndSave: 'Enable Local Browser Saving & Save Report',
      keepTransientOnly: 'Keep Transient Only',
      itemSingular: 'item',
      itemPlural: 'items',
      priorityLabel: 'Priority:',
      deadlineLabel: 'Deadline:',
      whyRecommended: 'Why recommended:',
      evidenceLabel: 'Evidence:',
      safetyNoteLabel: 'Safety note:',
      reopenAction: 'Reopen Action',
      markComplete: 'Mark Complete',
      reopenAria: (title: string) => `Reopen ${title}`,
      markCompleteAria: (title: string) => `Mark ${title} complete`,
      buckets: {
        do_now: {
          title: 'Do Now',
          subtitle: 'Urgent or time-sensitive steps requiring immediate attention.',
        },
        do_next: {
          title: 'Do Next',
          subtitle: 'Important preparatory tasks to complete in sequence.',
        },
        follow_up: {
          title: 'Follow Up',
          subtitle: 'Monitoring, confirmation, or secondary actions.',
        },
        needs_confirmation: {
          title: 'Needs Confirmation',
          subtitle: 'Steps relying on unverified, ambiguous, or contradictory details—verify first.',
        },
      },
      priorities: {
        critical: 'Critical',
        high: 'High',
        medium: 'Medium',
        low: 'Low',
      },
      verificationStatuses: {
        verified: 'Verified',
        partially_verified: 'Partially verified (source text)',
        unverified: 'Unverified',
      },
    },
    saved: {
      title: 'Saved Reports (Opt-In Local Browser Storage)',
      description:
        "LifeBridge AI never stores uploaded documents or reports on servers. When you opt in, saved reports remain only in your browser's localStorage on this device.",
      localSavingEnabled: 'Local Saving Enabled',
      enableLocalSaving: 'Enable Local Saving',
      emptyTitle: 'No saved reports',
      emptyEnabledDesc:
        'Analyze a document or message, then click "Save Report" on the checklist view to store it locally.',
      emptyDisabledDesc:
        'Local saving is currently disabled by default for privacy. Enable it above or choose "Save Report" after an analysis.',
      goToAnalyze: 'Go to Analyze Information',
      storedReportsTitle: (count: number) => `Locally Stored Reports (${count})`,
      deleteAll: 'Delete All Saved Data',
      savedPrefix: 'Saved',
      confidenceLabel: 'Confidence:',
      open: 'Open',
      deleteAria: (title: string) => `Delete ${title}`,
    },
    info: {
      howItWorksTitle: 'How LifeBridge AI Works',
      howItWorksSubtitle:
        'Designed around a strict separation between AI extraction and deterministic verification.',
      howItWorksSteps: [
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
      ],
      privacyTitle: 'Privacy, Retention & Safety Commitments',
      privacySections: [
        {
          title: 'Transient Processing by Default',
          body: 'Submitted messages, uploaded images, and documents are processed in server memory only for the duration of your request and are not saved to any server database or disk.',
        },
        {
          title: 'Opt-In Account & Browser Persistence & Deletion',
          body: 'Authentication uses Firebase Authentication with verified email access. Minimal profile data (name, email, language preference) is stored per account. Saved Reports are strictly opt-in, scoped to your verified user ID, and wiped locally on sign-out. You can delete individual reports or permanently delete your account at any time.',
        },
        {
          title: 'External Processing Disclosure',
          body: 'Text or documents you submit are sent from our backend server to the Google Gemini API to generate structured analysis. If you enable external verification (and it is configured on the server), short extracted claims are checked via Google Search grounding. Do not submit classified or regulated sensitive records unless your deployment environment permits it.',
        },
        {
          title: 'Emergency, Medical & Legal Boundaries',
          body: 'LifeBridge AI is an AI assistance tool, not an official emergency service, healthcare provider, or legal advisor. It never automatically dials emergency numbers, files legal documents, or contacts third parties on your behalf.',
        },
      ],
      settingsTitle: 'Settings & Accessibility',
      settingsSubtitle:
        'Customize appearance, typography scale, language, and verification behavior. Preferences persist locally in your browser.',
      colorThemeTitle: 'Color Theme',
      colorThemeDesc: 'Switch between high-legibility light mode and low-glare dark mode.',
      themeLight: 'Light',
      themeDark: 'Dark',
      languageTitle: 'Interface & Output Language',
      languageDesc:
        'Choose English or Hindi (हिंदी). Dates, numbers, and verification statuses stay preserved.',
      languageOptionEn: 'English',
      languageOptionHi: 'हिंदी (Hindi)',
      textScaleTitle: 'Text Size Scaling',
      textScaleDesc: 'Scale readable body and checklist text without breaking layout.',
      textScaleOptions: {
        standard: 'Standard',
        large: 'Large',
        xlarge: 'Extra Large',
      },
      highContrastTitle: 'Enhanced Border Contrast',
      highContrastDesc: 'Increase visual distinction on borders and focus indicators.',
      highContrastAria: 'Enable enhanced border contrast',
      externalVerificationTitle: 'External Web Verification Preference',
      externalVerificationDescOn: 'Server supports Google Search grounding when requested.',
      externalVerificationDescOff:
        'Server external search grounding is off; internal verification still runs.',
      externalVerificationAria: 'Attempt external web verification when available',
    },
    profile: {
      title: 'My Profile',
      verifiedEmailBadge: 'Verified Email',
      googleSignInBadge: 'Google Sign-In',
      emailPasswordBadge: 'Email & Password',
      displayNameLabel: 'Display Name',
      saveProfile: 'Save Profile',
      savingProfile: 'Saving...',
      profileUpdated: 'Profile updated.',
      displayNameMinError: 'Display name must be at least 2 characters.',
      profileUpdateError: 'Unable to update profile.',
      changePasswordTitle: 'Change Password',
      changePasswordSubtitle:
        'Confirm your current password before setting a new password for your LifeBridge AI account.',
      hideForm: 'Hide Form',
      changePasswordToggle: 'Change Password',
      googleOnlyMessage:
        'Your account uses Google Sign-In. Your password is managed by Google, so you can change it in your Google Account settings.',
      manageGoogleAccount: 'Manage Google Account',
      multiProviderNotice:
        'Google Sign-In is also linked to your account. Changing this password updates your email/password sign-in only.',
      currentPasswordLabel: 'Current Password',
      showCurrentPasswordAria: 'Show current password',
      hideCurrentPasswordAria: 'Hide current password',
      newPasswordLabel: 'New Password',
      newPasswordPlaceholder: '8+ characters with mixed case & number',
      showNewPasswordAria: 'Show new password',
      hideNewPasswordAria: 'Hide new password',
      strengthWeak:
        'Strength: Weak — use at least 8 characters with uppercase, lowercase, and a number.',
      strengthFair:
        'Strength: Fair — meets requirements (add a symbol or 12+ characters for strong security).',
      strengthStrong: 'Strength: Strong password',
      strengthDefaultHint:
        'Use at least 8 characters including uppercase, lowercase, and a number.',
      confirmNewPasswordLabel: 'Confirm New Password',
      showConfirmPasswordAria: 'Show confirm password',
      hideConfirmPasswordAria: 'Hide confirm password',
      passwordsNotMatchingYet: 'Passwords do not match yet.',
      updatePassword: 'Update Password',
      updatingPassword: 'Updating password...',
      passwordUpdatedSuccess: 'Your password has been updated successfully.',
      changePasswordErrorFallback: 'Unable to change password.',
      deleteAccountTitle: 'Delete Account',
      deleteAccountDescription:
        'Permanently remove your LifeBridge AI authentication account, minimal profile, and any saved reports. This action cannot be undone.',
      deleteAccountButton: 'Delete Account',
      deleteGoogleNotice:
        'For security, clicking Confirm Permanent Delete will prompt you to re-authenticate with Google before deleting your account.',
      deletePasswordNotice:
        'For security, enter your current password to confirm permanent deletion of your account.',
      deletePasswordAria: 'Current password',
      deletePasswordPlaceholder: 'Enter current password',
      showPasswordAria: 'Show password',
      hidePasswordAria: 'Hide password',
      confirmPermanentDelete: 'Confirm Permanent Delete',
      deletingAccount: 'Deleting account...',
      deletePasswordRequired:
        'Enter your current password to confirm permanent account deletion.',
      deleteAccountErrorFallback: 'Unable to delete account.',
    },
    passwordValidation: {
      enterCurrentPassword: 'Enter your current password to verify your identity.',
      minLength: 'New password must be at least 8 characters long.',
      complexity: 'New password must include uppercase, lowercase, and at least one number.',
      differentFromCurrent: 'New password must be different from your current password.',
      mismatch: 'New passwords do not match.',
      notSignedInWithEmail:
        'You must be signed in with an email account to change your password.',
      googleOnlyBlocked:
        'Your account uses Google Sign-In. Your password is managed by Google, so you can change it in your Google Account settings.',
      wrongCurrentPassword: 'Your current password is incorrect. Please check it and try again.',
      weakPassword:
        'New password is too weak. Use at least 8 characters with uppercase, lowercase, and a number.',
      requiresRecentLogin:
        'For your security, please sign out and sign in again before changing your password.',
      networkError:
        'Network error while updating your password. Check your connection and try again.',
    },
    authErrors: {
      notConfigured: 'Firebase Authentication is not configured.',
      mustSignInResend: 'Please sign in first to request a verification email.',
      mustSignInUpdateProfile: 'You must be signed in to update your profile.',
      displayNameEmpty: 'Display name cannot be empty.',
      mustSignInDelete: 'You must be signed in to delete your account.',
      deleteConfirmPasswordRequired:
        'Please enter your current password to confirm account deletion.',
      invalidEmail: 'Please enter a valid email address.',
      userDisabled: 'This account has been disabled. Contact support if you need assistance.',
      invalidCredentials: 'Invalid email or password. Please check your credentials and try again.',
      emailInUse:
        'An account with this email already exists. Try signing in or resetting your password.',
      weakPassword:
        'Password is too weak. Use at least 8 characters with uppercase, lowercase, and a number.',
      tooManyRequests: 'Too many attempts. Please wait a few minutes before trying again.',
      networkFailed:
        'Network error communicating with authentication services. Check your connection and retry.',
      popupClosed: 'Google sign-in was cancelled before completion.',
      popupBlocked:
        'The sign-in popup was blocked by your browser. Allow popups for this site and try again.',
      unauthorizedDomain: (host: string) =>
        `The domain "${host}" is not yet authorized in Firebase Authentication. Add "${host}" under Firebase Console > Authentication > Settings > Authorized domains.`,
      requiresRecentLogin:
        'For your security, please confirm your recent sign-in before completing this sensitive action.',
      expiredActionCode:
        'This verification or password-reset link has expired. Please request a new one.',
      invalidActionCode:
        'This verification or password-reset link is invalid or has already been used.',
      operationNotAllowed:
        'This sign-in method is not enabled in Firebase Authentication. Enable it in Firebase Console > Authentication > Sign-in method.',
      invalidApiKey:
        'The configured VITE_FIREBASE_API_KEY is invalid. Check your Firebase project Web App configuration.',
      generic: 'Authentication could not be completed. Please try again.',
    },
    errorBoundary: {
      title: 'LifeBridge AI encountered a display error',
      fallbackMessage: 'An unexpected rendering error occurred.',
      reloadWorkspace: 'Reload Workspace',
    },
  },
  hi: {
    common: {
      brand: 'LifeBridge AI',
      tagline: 'अस्पष्टता से स्पष्ट कार्रवाई तक',
      languageSelectorLabel: 'भाषा चुनें',
      englishShort: 'EN',
      hindiShort: 'हिंदी',
      englishOptionLabel: 'English',
      hindiOptionLabel: 'हिंदी',
      switchToLightTheme: 'लाइट थीम पर जाएँ',
      switchToDarkTheme: 'डार्क थीम पर जाएँ',
      closeNavMenu: 'नेविगेशन मेनू बंद करें',
      openNavMenu: 'नेविगेशन मेनू खोलें',
      mainNavigationLabel: 'मुख्य नेविगेशन',
      navigationDrawerLabel: 'नेविगेशन ड्रॉअर',
      breadcrumbLabel: 'ब्रेडक्रंब',
      cancel: 'रद्द करें',
      remove: 'हटाएँ',
      loading: 'लोड हो रहा है...',
    },
    nav: {
      dashboard: 'डैशबोर्ड',
      analyze: 'जानकारी का विश्लेषण',
      verification: 'सत्यापन परिणाम',
      checklist: 'कार्रवाई सूची',
      saved: 'सहेजी गई रिपोर्ट',
      how_it_works: 'यह कैसे काम करता है',
      privacy: 'गोपनीयता और सुरक्षा',
      settings: 'सेटिंग्स और सुगम्यता',
      profile: 'मेरी प्रोफ़ाइल',
    },
    app: {
      restoringSession: 'आपका सुरक्षित LifeBridge AI सत्र पुनर्स्थापित किया जा रहा है...',
      backToSignIn: 'साइन इन पर वापस जाएँ',
      analyzeGenericError: 'विश्लेषण पूरा नहीं हो सका। कृपया पुनः प्रयास करें।',
      uploadGenericError: 'अपलोड की गई फ़ाइल संसाधित नहीं हो सकी। कृपया पुनः प्रयास करें।',
      translateGenericError: 'रिपोर्ट का अनुवाद नहीं हो सका।',
      verifyGenericError: 'दावों का पुनः सत्यापन नहीं हो सका।',
    },
    topBar: {
      newAnalysis: 'नया विश्लेषण',
      newShort: 'नया',
      accountProfileMenu: 'खाता प्रोफ़ाइल मेनू',
      userAccountActions: 'उपयोगकर्ता खाता विकल्प',
      myProfile: 'मेरी प्रोफ़ाइल',
      accountSettings: 'खाता सेटिंग्स',
      changePassword: 'पासवर्ड बदलें',
      signOut: 'साइन आउट करें',
      deleteAccount: 'खाता हटाएँ',
    },
    sidebar: {
      disclaimer:
        'यह एक AI सहायता उपकरण है, कोई आधिकारिक आपातकालीन सेवा नहीं। महत्वपूर्ण अलर्ट हमेशा स्थानीय अधिकारियों से सत्यापित करें।',
    },
    auth: {
      heroBadge: 'सत्यापित नागरिक जानकारी और सुरक्षित कार्य योजनाएँ',
      heroTitle: 'जटिल सूचनाओं को समझें। महत्वपूर्ण तथ्यों की पुष्टि करें।',
      heroDescription:
        'Gemini की सहायता से सार्वजनिक सूचनाओं, सामुदायिक अलर्ट, दस्तावेज़ों और छवियों का विश्लेषण करें, तथ्यों की जाँच करें और प्राथमिकता के अनुसार कार्य योजनाएँ बनाएँ।',
      privacyCardTitle: 'गोपनीयता और सत्यापन',
      privacyBullet1: 'दस्तावेज़ों का अस्थायी विश्लेषण — फ़ाइलों को केवल मेमोरी में संसाधित किया जाता है।',
      privacyBullet2: 'सुरक्षित बैकएंड API अनुरोध करने वाले उपयोगकर्ता की पहचान सर्वर पर सत्यापित करते हैं।',
      privacyBullet3: 'वैकल्पिक रूप से सहेजी गई रिपोर्ट केवल सत्यापित उपयोगकर्ता के खाते तक सीमित रहती हैं।',
      howItWorks: 'यह कैसे काम करता है',
      privacyAndSafety: 'गोपनीयता और सुरक्षा',
      firebaseConfigMissingTitle:
        'Firebase Authentication एनवायरनमेंट वेरिएबल (VITE_FIREBASE_*) अनुपस्थित या अधूरे हैं।',
      firebaseConfigMissingDetailPrefix: 'अनुपस्थित:',
      firebaseConfigMissingDetailSuffix:
        'इन्हें लोकल डेवलपमेंट के लिए .env.local में या डिप्लॉय किए गए बिल्ड के लिए AI Studio Secrets / Cloud Run में जोड़कर सर्वर पुनः प्रारंभ करें।',
      loginTitle: 'LifeBridge AI में साइन इन करें',
      loginSubtitle: 'अपने विश्लेषण कार्यक्षेत्र, सत्यापन टूल और सहेजी गई चेकलिस्ट तक पहुँचें।',
      continueWithGoogle: 'Google से जारी रखें',
      orSignInWithEmail: 'या ईमेल से साइन इन करें',
      emailAddress: 'ईमेल पता',
      emailPlaceholder: 'you@example.com',
      password: 'पासवर्ड',
      passwordPlaceholder: 'अपना पासवर्ड दर्ज करें',
      showPassword: 'पासवर्ड दिखाएँ',
      hidePassword: 'पासवर्ड छिपाएँ',
      forgotPassword: 'पासवर्ड भूल गए?',
      signIn: 'साइन इन करें',
      signingIn: 'साइन इन हो रहा है...',
      needAccount: 'क्या आपका खाता नहीं है?',
      createAnAccount: 'खाता बनाएँ',
      signupTitle: 'अपना LifeBridge AI खाता बनाएँ',
      signupSubtitle:
        'हम आपके कार्यक्षेत्र को सुरक्षित रखने और वैयक्तिकृत करने के लिए केवल आपका नाम और ईमेल पता एकत्र करते हैं।',
      signUpWithGoogle: 'Google से खाता बनाएँ',
      orRegisterWithEmail: 'या ईमेल से पंजीकरण करें',
      fullName: 'पूरा नाम',
      fullNamePlaceholder: 'उदा. आरव शर्मा',
      passwordRequirementsPlaceholder: 'कम से कम 8 अक्षर, बड़े-छोटे अक्षर और एक अंक',
      confirmPassword: 'पासवर्ड की पुष्टि करें',
      reenterPasswordPlaceholder: 'अपना पासवर्ड दोबारा दर्ज करें',
      showConfirmPassword: 'पुष्टि पासवर्ड दिखाएँ',
      hideConfirmPassword: 'पुष्टि पासवर्ड छिपाएँ',
      createAccountButton: 'खाता बनाएँ',
      creatingAccount: 'खाता बनाया जा रहा है...',
      alreadyHaveAccount: 'क्या आपके पास पहले से खाता है?',
      signInLink: 'साइन इन करें',
      backToSignIn: 'साइन इन पर वापस जाएँ',
      forgotTitle: 'अपना पासवर्ड रीसेट करें',
      forgotSubtitle:
        'अपने खाते से जुड़ा ईमेल पता दर्ज करें और हम आपको एक सुरक्षित Firebase पासवर्ड-रीसेट लिंक भेजेंगे।',
      sendResetLink: 'पासवर्ड रीसेट लिंक भेजें',
      sendingLink: 'लिंक भेजा जा रहा है...',
      resetTitle: 'नया पासवर्ड चुनें',
      validatingResetLink: 'आपके पासवर्ड रीसेट लिंक की पुष्टि की जा रही है...',
      resetMissingCodeMessage:
        'मान्य रीसेट टोकन के साथ इस पृष्ठ पर आने के लिए अपने ईमेल में भेजा गया पासवर्ड-रीसेट लिंक खोलें, या नया रीसेट ईमेल मँगवाएँ।',
      requestResetEmailButton: 'पासवर्ड रीसेट ईमेल मँगवाएँ',
      resettingPasswordFor: 'इस खाते के लिए पासवर्ड रीसेट हो रहा है:',
      newPassword: 'नया पासवर्ड',
      confirmNewPassword: 'नए पासवर्ड की पुष्टि करें',
      reenterNewPasswordPlaceholder: 'अपना नया पासवर्ड दोबारा दर्ज करें',
      updatePassword: 'पासवर्ड अपडेट करें',
      updatingPassword: 'पासवर्ड अपडेट हो रहा है...',
      verifyTitle: 'अपना ईमेल पता सत्यापित करें',
      verifySentMessage: (email: string) =>
        `हमने ${email} पर एक सत्यापन ईमेल भेजा है। अपना LifeBridge AI कार्यक्षेत्र सक्रिय करने के लिए उस ईमेल में दिए लिंक पर क्लिक करें।`,
      verifyFallbackMessage: 'जारी रखने के लिए साइन इन करें और अपने इनबॉक्स में सत्यापन लिंक पर क्लिक करें।',
      completingVerification: 'ईमेल सत्यापन पूरा किया जा रहा है...',
      continueToApp: 'ऐप पर जारी रखें',
      iveVerifiedRefresh: 'मैंने सत्यापित कर दिया है — रिफ़्रेश करें',
      resendInSeconds: (seconds: number) => `${seconds} सेकंड में पुनः भेजें`,
      resendVerificationEmail: 'सत्यापन ईमेल पुनः भेजें',
      signOutUseAnotherAccount: 'साइन आउट करें और दूसरा खाता उपयोग करें',
      validation: {
        invalidEmail: 'कृपया एक मान्य ईमेल पता दर्ज करें।',
        enterPassword: 'कृपया अपना पासवर्ड दर्ज करें।',
        enterFullName: 'कृपया अपना नाम दर्ज करें (कम से कम 2 अक्षर)।',
        passwordMinLength: 'पासवर्ड कम से कम 8 अक्षरों का होना चाहिए।',
        passwordComplexity: 'पासवर्ड में बड़ा अक्षर, छोटा अक्षर और कम से कम एक अंक होना चाहिए।',
        passwordsDoNotMatchSignup: 'पासवर्ड मेल नहीं खाते। कृपया दोनों फ़ील्ड दोबारा दर्ज करें।',
        passwordsDoNotMatch: 'पासवर्ड मेल नहीं खाते।',
        missingResetCode: 'पासवर्ड रीसेट कोड अनुपस्थित है। अपने ईमेल से रीसेट लिंक दोबारा खोलें।',
        notVerifiedYet:
          'आपका ईमेल अभी सत्यापित नहीं हुआ है। अपने इनबॉक्स के लिंक पर क्लिक करें, फिर पुनः रिफ़्रेश करें।',
        resetLinkInvalidOrExpired: 'रीसेट लिंक अमान्य है या इसकी अवधि समाप्त हो चुकी है।',
        verificationLinkInvalidOrExpired: 'सत्यापन लिंक अमान्य है या इसकी अवधि समाप्त हो चुकी है।',
      },
      notices: {
        emailVerifiedRedirecting: 'आपका ईमेल सत्यापित हो गया है! LifeBridge AI पर ले जाया जा रहा है...',
        accountCreatedVerifyEmail:
          'खाता बन गया! हमने आपके ईमेल पर एक सत्यापन लिंक भेजा है। जारी रखने से पहले कृपया सत्यापित करें।',
        resetLinkSent:
          'यदि इस ईमेल पते से कोई खाता जुड़ा है, तो पासवर्ड रीसेट लिंक भेज दिया गया है। कृपया अपना इनबॉक्स और स्पैम फ़ोल्डर जाँचें।',
        passwordUpdatedSignIn:
          'आपका पासवर्ड अपडेट हो गया है। अब आप अपने नए पासवर्ड से साइन इन कर सकते हैं।',
        verificationEmailSent:
          'सत्यापन ईमेल भेज दिया गया है। कृपया अपना इनबॉक्स जाँचें और सत्यापन लिंक पर क्लिक करें।',
        emailVerifiedOpeningApp: 'ईमेल सत्यापित हो गया! LifeBridge AI खुल रहा है...',
      },
      fallbackErrors: {
        signInFailed: 'साइन इन नहीं हो सका।',
        signUpFailed: 'खाता नहीं बनाया जा सका।',
        googleSignInFailed: 'Google साइन-इन विफल रहा।',
        sendResetFailed: 'रीसेट ईमेल नहीं भेजा जा सका।',
        resetPasswordFailed: 'पासवर्ड रीसेट नहीं हो सका।',
        resendVerificationFailed: 'सत्यापन ईमेल पुनः नहीं भेजा जा सका।',
        refreshVerificationFailed: 'सत्यापन स्थिति रिफ़्रेश नहीं हो सकी।',
      },
    },
    workspace: {
      heroSupporting: 'जटिल जानकारी को समझें। जो महत्वपूर्ण है उसे जांचें। सुरक्षित अगला कदम उठाएँ।',
      heroHeadline: 'भ्रामक जानकारी को स्पष्ट अगले कदमों में बदलें।',
      heroSubheading:
        'कोई संदेश पेस्ट करें, दस्तावेज़ अपलोड करें, या सूचना साझा करें। LifeBridge AI आपको इसे समझने, तथ्यों की जाँच करने और सुरक्षित निर्णय लेने में मदद करता है।',
      primaryCta: 'जानकारी का विश्लेषण करें',
      analyzingCta: 'विश्लेषण और सत्यापन जारी है...',
      immediateDangerTitle: 'तत्काल सुरक्षा चेतावनी: संभावित जीवन-संकट आपातकालीन संकेत मिले',
      immediateDangerBody:
        'यदि कोई व्यक्ति तत्काल खतरे में है, तो तुरंत अपनी स्थानीय आपातकालीन सेवाओं से संपर्क करें। मदद लेने से पहले AI विश्लेषण या बाहरी सत्यापन की प्रतीक्षा न करें।',
      submitCardTitle: 'विश्लेषण और सत्यापन के लिए जानकारी सबमिट करें',
      submitCardSubtitle:
        'अपलोड की गई फ़ाइलें और पेस्ट किया गया टेक्स्ट केवल अस्थायी रूप से संसाधित होते हैं और सर्वर पर सहेजे नहीं जाते।',
      inputModeAria: 'इनपुट माध्यम',
      tabs: {
        text: 'टेक्स्ट पेस्ट करें',
        image: 'छवि अपलोड करें',
        document: 'दस्तावेज़ अपलोड करें',
        voice: 'आवाज़',
      },
      textLabel: 'संदेश, सूचना, रिपोर्ट या निर्देश',
      textPlaceholder:
        'कोई फ़ॉरवर्ड अलर्ट, कॉलेज या सरकारी सूचना, क्लिनिक पत्र, या चरणबद्ध निर्देश यहाँ पेस्ट करें...',
      clearText: 'टेक्स्ट साफ़ करें',
      imageUploadTitle: 'सूचना, पत्र या फ़ॉर्म की फ़ोटो या स्कैन अपलोड करें',
      imageUploadHint: 'PNG, JPEG या WEBP · अधिकतम 10 MB · सर्वर पर फ़ाइल सिग्नेचर द्वारा सत्यापित',
      chooseImage: 'छवि चुनें',
      imagePreviewAlt: 'अपलोड की गई सूचना या दस्तावेज़ का पूर्वावलोकन',
      docUploadTitle: 'PDF या सादा टेक्स्ट (.txt) दस्तावेज़ अपलोड करें',
      docUploadHint:
        'PDF और UTF-8 TXT · अधिकतम 10 MB · स्कैन किए गए PDF स्वतः Gemini डॉक्यूमेंट विज़न से पढ़े जाते हैं',
      chooseDocument: 'दस्तावेज़ चुनें',
      documentFallbackType: 'दस्तावेज़',
      voiceUnavailableTitle: 'इस ब्राउज़र में वॉइस इनपुट उपलब्ध नहीं है',
      voiceUnavailableDesc:
        'आपका वर्तमान ब्राउज़र Web Speech Recognition API का समर्थन नहीं करता। कृपया टेक्स्ट पेस्ट करें, छवि अपलोड करें या दस्तावेज़ अपलोड करें का उपयोग करें।',
      voiceDictateTitle: 'कोई घोषणा या मौखिक निर्देश बोलकर दर्ज करें',
      voiceDictateDesc: 'सत्यापन के लिए सबमिट करने से पहले नीचे दिए गए ट्रांसक्रिप्ट की समीक्षा करें और आवश्यकतानुसार संपादित करें।',
      stopRecording: 'रिकॉर्डिंग रोकें',
      startDictation: 'बोलकर लिखना शुरू करें',
      editableTranscriptLabel: 'संपादन योग्य ट्रांसक्रिप्ट',
      voicePlaceholder:
        'बोला गया टेक्स्ट यहाँ दिखाई देगा। विश्लेषण चलाने से पहले आप किसी भी शब्द को संपादित कर सकते हैं...',
      externalVerificationLabel: 'कॉन्फ़िगर होने पर बाहरी वेब सत्यापन का प्रयास करें',
      externalVerificationOn:
        'Google Search ग्राउंडिंग के माध्यम से सर्वर पर सक्षम; अप्रमाणित दावे असत्यापित के रूप में चिह्नित रहेंगे।',
      externalVerificationOff:
        'वर्तमान में सर्वर पर अक्षम — दावों की तुलना केवल आपके सबमिट किए गए स्रोत से की जाएगी और उन्हें "स्वतंत्र रूप से सत्यापित नहीं" चिह्नित किया जाएगा।',
      processingTitle: 'प्रोसेसिंग चरण',
      processingSteps: [
        'इनपुट और सुरक्षा संकेतों की जाँच की जा रही है',
        'पठनीय सामग्री को सुरक्षित रूप से निकाला जा रहा है',
        'Gemini के साथ सरल भाषा में संरचित विश्लेषण तैयार किया जा रहा है',
        'स्रोत साक्ष्यों का मिलान और कार्रवाई सुरक्षा की जाँच की जा रही है',
      ],
      demoTitle: 'काल्पनिक डेमो परिदृश्य',
      demoSubtitle: 'निष्कर्षण और सत्यापन जाँचने के लिए नमूने लोड करें',
      expectedPrefix: 'अपेक्षित:',
      loadDemoInput: 'डेमो इनपुट लोड करें',
      demoScenarios: {
        college_notice: {
          label: 'परिदृश्य A: कॉलेज सूचना',
          badge: 'काल्पनिक डेमो · सार्वजनिक सूचना',
          description: 'अंतिम तिथि, आवश्यक दस्तावेज़ों और अस्पष्ट तारीख वाली एक काल्पनिक कॉलेज पंजीकरण सूचना।',
          expectedBehavior:
            'अंतिम तिथि और दस्तावेज़ निकालता है, संख्यात्मक तिथि की अस्पष्टता और पोर्टल लिंक की कमी को चिह्नित करता है।',
        },
        community_road: {
          label: 'परिदृश्य B: सामुदायिक सुरक्षा रिपोर्ट',
          badge: 'काल्पनिक डेमो · सामुदायिक रिपोर्ट',
          description: 'तेज़ बारिश के बाद जलभराव वाली सड़क और गिरे हुए तार की सूचना देने वाला काल्पनिक मोहल्ला संदेश।',
          expectedBehavior:
            'तत्काल सावधानी को चिह्नित करता है, अप्रमाणित दावों को आधिकारिक पुष्टि से अलग करता है और आधिकारिक जाँच की सलाह देता है।',
        },
        complicated_instructions: {
          label: 'परिदृश्य C: जटिल निर्देश',
          badge: 'काल्पनिक डेमो · बहु-चरणीय पत्र',
          description: 'कई चरणों, परस्पर विरोधी तिथियों और अधूरे विवरणों वाला काल्पनिक अनुदान/आवास नवीनीकरण पत्र।',
          expectedBehavior:
            'उलझे हुए विवरण को अभी करें / आगे करें / पुष्टि आवश्यक कार्यों में बदलता है और विरोधाभासी तिथियों को चिह्नित करता है।',
        },
      },
      validation: {
        unsupportedImage: 'असमर्थित छवि प्रारूप। कृपया PNG, JPEG या WEBP छवि अपलोड करें।',
        imageTooLarge: 'छवि 10 MB की आकार सीमा से अधिक है।',
        unsupportedDocument: 'असमर्थित दस्तावेज़ प्रारूप। कृपया PDF या TXT फ़ाइल अपलोड करें।',
        documentTooLarge: 'दस्तावेज़ 10 MB की आकार सीमा से अधिक है।',
        voiceError: 'वॉइस ट्रांसक्रिप्शन में माइक्रोफ़ोन या ब्राउज़र अनुमति त्रुटि आई।',
        voiceStartError: 'ब्राउज़र स्पीच रिकॉग्निशन शुरू नहीं हो सका।',
        textTooShort: 'कृपया कम से कम 10 अक्षर दर्ज करें ताकि LifeBridge AI को विश्लेषण के लिए पर्याप्त संदर्भ मिले।',
        textTooLong: 'इनपुट 25,000 अक्षरों की सीमा से अधिक है।',
        voiceTooShort: 'विश्लेषण के लिए कृपया कम से कम 10 अक्षरों का बोला गया टेक्स्ट रिकॉर्ड या दर्ज करें।',
        noImageSelected: 'विश्लेषण से पहले कृपया एक छवि फ़ाइल (PNG, JPEG या WEBP) चुनें।',
        noDocSelected: 'विश्लेषण से पहले कृपया एक PDF या TXT दस्तावेज़ चुनें।',
      },
    },
    verification: {
      emptyTitle: 'अभी कोई सत्यापन रिपोर्ट नहीं है',
      emptyDescription:
        'निकाले गए साक्ष्य, विरोधाभास और सत्यापन परिणाम देखने के लिए टेक्स्ट, छवि, दस्तावेज़ या वॉइस ट्रांसक्रिप्ट सबमिट करें।',
      emptyCta: 'जानकारी का विश्लेषण करें',
      emergencyImmediate: 'तत्काल खतरे की चेतावनी — स्थानीय आपातकालीन सेवाओं से संपर्क करें',
      emergencyUrgent: 'तत्काल सावधानी आवश्यक — आधिकारिक माध्यमों से पुष्टि करें',
      emergencyIndeterminate:
        'तात्कालिकता के संकेत मिले — गंभीरता स्वतः निर्धारित नहीं की जा सकती',
      indicatorsLabel: 'संकेतक:',
      promptInjectionTitle: 'अविश्वसनीय निर्देश पैटर्न पाए गए और निष्क्रिय किए गए',
      promptInjectionBody: (patterns: string) =>
        `सबमिट किए गए इनपुट में निर्देशात्मक टेक्स्ट (${patterns}) शामिल था। LifeBridge AI ने इस इनपुट को केवल अविश्वसनीय डेटा माना और प्रभावित कार्रवाइयों को "पुष्टि आवश्यक" में भेज दिया।`,
      confidenceLabel: 'विश्वसनीयता:',
      idLabel: 'आईडी:',
      translating: 'अनुवाद हो रहा है...',
      translateToHindi: 'हिंदी में अनुवाद करें',
      translateToEnglish: 'English में अनुवाद करें',
      checking: 'जाँच जारी है...',
      reverify: 'पुनः सत्यापित करें',
      viewActionChecklist: 'कार्रवाई सूची देखें',
      summaryHeading: 'सरल भाषा में सारांश',
      translationDisclaimer:
        'केवल पढ़ने की सुविधा के लिए अनुवादित। अनुवाद मूल दावों की सत्यता की पुष्टि नहीं करता।',
      metrics: {
        verified: 'सत्यापित',
        sourceMatched: 'स्रोत से मेल',
        unverified: 'असत्यापित',
        contradicted: 'खंडित / विरोधाभासी',
      },
      fabricatedCitationsBlocked: (count: number) =>
        `सत्यापन सुरक्षा प्रणाली ने ${count} अप्रमाणित उद्धरण या संदर्भ हटा दिए जिनकी पुष्टि मूल स्रोत पाठ में नहीं हो सकी।`,
      contradictionsHeading: 'विरोधाभास और संगति जाँच',
      breakdownHeading: 'दावा-दर-दावा सत्यापन विवरण',
      externalChecksLabel: 'बाहरी जाँच:',
      externalEnabled: 'सक्षम',
      externalNotVerified: 'स्वतंत्र रूप से सत्यापित नहीं',
      methodLabel: 'विधि:',
      factsVsInterpretationsHeading: 'निकाले गए तथ्य बनाम AI व्याख्याएँ',
      noDiscreteFacts: 'कोई अलग तथ्यात्मक दावा नहीं निकाला गया।',
      aiInterpretation: 'AI व्याख्या',
      directSourceFact: 'प्रत्यक्ष स्रोत तथ्य',
      statusLabel: 'स्थिति:',
      evidenceLabel: 'साक्ष्य:',
      noVerbatimQuote: 'सबमिट किए गए स्रोत में कोई शब्दशः उद्धरण पुष्ट नहीं हुआ।',
      entitiesHeading: 'तिथियाँ, स्थान और संगठन',
      importantDates: 'महत्वपूर्ण तिथियाँ',
      noneExtracted: 'कोई तिथि नहीं मिली।',
      locations: 'स्थान',
      noneMentioned: 'कोई स्थान उल्लेखित नहीं।',
      organizationsAndContacts: 'संगठन और संपर्क',
      noneIdentified: 'कोई संगठन पहचाना नहीं गया।',
      missingAndVerifyHeading: 'अधूरी जानकारी और सत्यापन स्रोत',
      missingOrUnclear: 'अनुपस्थित या अस्पष्ट विवरण',
      noMajorGaps: 'कोई बड़ी कमी नहीं पाई गई।',
      recommendedOfficialSources: 'जाँच के लिए अनुशंसित आधिकारिक स्रोत',
      contactIssuingOrg: 'सीधे जारीकर्ता संगठन से संपर्क करें।',
      originalSourcePreview: 'मूल स्रोत पूर्वावलोकन',
      hideOriginalText: 'मूल पाठ छिपाएँ',
      showOriginalText: 'मूल पाठ दिखाएँ',
      statusLabels: {
        verified: 'सत्यापित',
        partially_verified: 'आंशिक रूप से सत्यापित (स्रोत मिलान)',
        contradicted: 'विरोधाभासी',
        unverified: 'असत्यापित',
      },
      categories: {
        emergency: 'आपातकाल',
        public_notice: 'सार्वजनिक सूचना',
        government_document: 'सरकारी दस्तावेज़',
        health_information: 'स्वास्थ्य जानकारी',
        education: 'शिक्षा',
        community_issue: 'सामुदायिक मुद्दा',
        general: 'सामान्य',
      },
      confidenceValues: {
        high: 'उच्च',
        medium: 'मध्यम',
        low: 'निम्न',
      },
      factStatusValues: {
        extracted: 'निकाला गया',
        ambiguous: 'अस्पष्ट',
        missing: 'अनुपस्थित',
      },
    },
    checklist: {
      emptyTitle: 'अभी कोई कार्रवाई सूची तैयार नहीं हुई है',
      emptyDescription:
        'प्राथमिकता-आधारित और सत्यापन-युक्त कार्रवाई सूची बनाने के लिए पहले किसी सूचना, रिपोर्ट या दस्तावेज़ का विश्लेषण करें।',
      emptyCta: 'जानकारी का विश्लेषण करें',
      actionPlanPrefix: 'कार्य योजना:',
      actionsCompletedSuffix:
        'कार्य पूर्ण · LifeBridge AI स्वतः कोई फ़ॉर्म सबमिट नहीं करता, कॉल नहीं करता या व्यक्तिगत डेटा नहीं भेजता।',
      copyChecklist: 'चेकलिस्ट कॉपी करें',
      copied: 'कॉपी हो गया',
      downloadMd: '.md डाउनलोड करें',
      downloadJson: '.json डाउनलोड करें',
      savedLocally: 'स्थानीय रूप से सहेजा गया',
      saveReport: 'रिपोर्ट सहेजें',
      verificationDetails: 'सत्यापन विवरण',
      newAnalysis: 'नया विश्लेषण',
      optInTitle: 'रिपोर्ट सहेजने के लिए स्पष्ट सहमति आवश्यक है',
      optInDescription:
        'LifeBridge AI सर्वर पर रिपोर्ट संग्रहीत नहीं करता। स्थानीय सहेजना सक्षम करने पर यह रिपोर्ट आपके डिवाइस के वर्तमान ब्राउज़र के localStorage में तब तक सुरक्षित रहेगी जब तक आप इसे हटाते नहीं हैं।',
      enableAndSave: 'स्थानीय ब्राउज़र सहेजना सक्षम करें और रिपोर्ट सहेजें',
      keepTransientOnly: 'केवल अस्थायी रखें',
      itemSingular: 'कार्य',
      itemPlural: 'कार्य',
      priorityLabel: 'प्राथमिकता:',
      deadlineLabel: 'अंतिम तिथि:',
      whyRecommended: 'अनुशंसा का कारण:',
      evidenceLabel: 'साक्ष्य:',
      safetyNoteLabel: 'सुरक्षा टिप्पणी:',
      reopenAction: 'कार्य फिर से खोलें',
      markComplete: 'पूर्ण चिह्नित करें',
      reopenAria: (title: string) => `${title} को फिर से खोलें`,
      markCompleteAria: (title: string) => `${title} को पूर्ण चिह्नित करें`,
      buckets: {
        do_now: {
          title: 'अभी करें',
          subtitle: 'तत्काल या समय-संवेदनशील कदम जिन पर तुरंत ध्यान देना आवश्यक है।',
        },
        do_next: {
          title: 'आगे करें',
          subtitle: 'क्रम में पूरे किए जाने वाले महत्वपूर्ण प्रारंभिक कार्य।',
        },
        follow_up: {
          title: 'फ़ॉलो-अप करें',
          subtitle: 'निगरानी, पुष्टि या द्वितीयक कार्रवाइयाँ।',
        },
        needs_confirmation: {
          title: 'पुष्टि आवश्यक है',
          subtitle: 'असत्यापित, अस्पष्ट या विरोधाभासी विवरण पर आधारित कदम — पहले पुष्टि करें।',
        },
      },
      priorities: {
        critical: 'अत्यंत गंभीर',
        high: 'उच्च',
        medium: 'मध्यम',
        low: 'सामान्य',
      },
      verificationStatuses: {
        verified: 'सत्यापित',
        partially_verified: 'आंशिक रूप से सत्यापित (स्रोत पाठ)',
        unverified: 'असत्यापित',
      },
    },
    saved: {
      title: 'सहेजी गई रिपोर्ट (सहमति-आधारित स्थानीय ब्राउज़र संग्रहण)',
      description:
        'LifeBridge AI कभी भी अपलोड किए गए दस्तावेज़ या रिपोर्ट सर्वर पर संग्रहीत नहीं करता। सहमति देने पर सहेजी गई रिपोर्ट केवल इस डिवाइस के आपके ब्राउज़र में सुरक्षित रहती हैं।',
      localSavingEnabled: 'स्थानीय सहेजना सक्षम है',
      enableLocalSaving: 'स्थानीय सहेजना सक्षम करें',
      emptyTitle: 'कोई सहेजी गई रिपोर्ट नहीं है',
      emptyEnabledDesc:
        'किसी दस्तावेज़ या संदेश का विश्लेषण करें, फिर स्थानीय रूप से सहेजने के लिए चेकलिस्ट दृश्य पर "रिपोर्ट सहेजें" क्लिक करें।',
      emptyDisabledDesc:
        'गोपनीयता के लिए स्थानीय सहेजना डिफ़ॉल्ट रूप से बंद है। इसे ऊपर से सक्षम करें या विश्लेषण के बाद "रिपोर्ट सहेजें" चुनें।',
      goToAnalyze: 'जानकारी विश्लेषण पर जाएँ',
      storedReportsTitle: (count: number) => `स्थानीय रूप से संग्रहीत रिपोर्ट (${count})`,
      deleteAll: 'सभी सहेजा गया डेटा हटाएँ',
      savedPrefix: 'सहेजा गया',
      confidenceLabel: 'विश्वसनीयता:',
      open: 'खोलें',
      deleteAria: (title: string) => `${title} को हटाएँ`,
    },
    info: {
      howItWorksTitle: 'LifeBridge AI कैसे काम करता है',
      howItWorksSubtitle:
        'AI निष्कर्षण और निर्धारणवादी सत्यापन के बीच सख्त विभाजन पर आधारित प्रणाली।',
      howItWorksSteps: [
        {
          num: '01',
          title: 'इनपुट मान्यकरण और सुरक्षा पूर्व-जाँच',
          detail:
            'किसी भी AI मॉडल के चलने से पहले LifeBridge AI टेक्स्ट सीमा या फ़ाइल सिग्नेचर (PNG, JPEG, WEBP, PDF, TXT) की जाँच करता है, तत्काल खतरे के संकेतों को पहचानता है ताकि आपातकालीन मार्गदर्शन में देरी न हो, और प्रॉम्प्ट-इंजेक्शन पैटर्न को चिह्नित करता है।',
        },
        {
          num: '02',
          title: 'सुरक्षित सामग्री निष्कर्षण',
          detail:
            'सादा-टेक्स्ट फ़ाइलें UTF-8 के रूप में पढ़ी जाती हैं, डिजिटल PDF सर्वर पर निकाले जाते हैं, और छवियाँ या स्कैन किए गए PDF स्पष्ट रूप से Gemini मल्टीमॉडल निष्कर्षण के माध्यम से संसाधित होते हैं।',
        },
        {
          num: '03',
          title: 'Gemini संरचित विश्लेषण',
          detail:
            'सर्वर पर आधिकारिक @google/genai SDK का उपयोग करते हुए, Gemini सरल भाषा में सारांश बनाता है और स्कीमा-सत्यापित JSON देता है जो प्रत्यक्ष स्रोत उद्धरणों और अनुमानित व्याख्याओं को अलग रखता है।',
        },
        {
          num: '04',
          title: 'बहु-चरणीय साक्ष्य सत्यापन',
          detail:
            'एक अलग सत्यापन इंजन हर उद्धरण को मूल स्रोत से शब्दशः जाँचता है, तिथियों व संपर्क विवरणों की पुष्टि करता है, विरोधाभास पकड़ता है, और विकल्प चुनने पर Google Search ग्राउंडिंग चलाता है।',
        },
        {
          num: '05',
          title: 'कार्रवाई पात्रता और सुरक्षा गेट',
          detail:
            'सुझाए गए कदमों को अभी करें, आगे करें, फ़ॉलो-अप करें और पुष्टि आवश्यक में व्यवस्थित किया जाता है। असत्यापित या विरोधाभासी दावों पर आधारित कार्यों को सत्यापित बैज नहीं दिया जाता।',
        },
      ],
      privacyTitle: 'गोपनीयता, डेटा संग्रहण और सुरक्षा प्रतिबद्धताएँ',
      privacySections: [
        {
          title: 'डिफ़ॉल्ट रूप से अस्थायी प्रसंस्करण',
          body: 'सबमिट किए गए संदेश, अपलोड की गई छवियाँ और दस्तावेज़ केवल आपके अनुरोध की अवधि के लिए सर्वर मेमोरी में संसाधित होते हैं और किसी भी सर्वर डेटाबेस या डिस्क पर सहेजे नहीं जाते।',
        },
        {
          title: 'सहमति-आधारित खाता, ब्राउज़र संग्रहण और विलोपन',
          body: 'प्रमाणीकरण सत्यापित ईमेल पहुँच के साथ Firebase Authentication का उपयोग करता है। प्रति खाते केवल न्यूनतम प्रोफ़ाइल डेटा (नाम, ईमेल, भाषा वरीयता) रखा जाता है। सहेजी गई रिपोर्ट पूरी तरह वैकल्पिक हैं, आपके सत्यापित उपयोगकर्ता खाते तक सीमित हैं, और साइन आउट पर स्थानीय रूप से साफ़ हो जाती हैं।',
        },
        {
          title: 'बाहरी प्रसंस्करण प्रकटीकरण',
          body: 'संरचित विश्लेषण तैयार करने के लिए आपका सबमिट किया गया टेक्स्ट या दस्तावेज़ हमारे बैकएंड सर्वर से Google Gemini API को भेजा जाता है। यदि आप बाहरी सत्यापन सक्षम करते हैं, तो छोटे निकाले गए दावों की जाँच Google Search ग्राउंडिंग से की जा सकती है।',
        },
        {
          title: 'आपातकालीन, चिकित्सीय और कानूनी सीमाएँ',
          body: 'LifeBridge AI एक AI सहायता उपकरण है, कोई आधिकारिक आपातकालीन सेवा, स्वास्थ्य प्रदाता या कानूनी सलाहकार नहीं। यह कभी भी आपकी ओर से स्वतः आपातकालीन नंबर डायल नहीं करता या कानूनी दस्तावेज़ दर्ज नहीं करता।',
        },
      ],
      settingsTitle: 'सेटिंग्स और सुगम्यता',
      settingsSubtitle:
        'रूप-रंग, फ़ॉन्ट आकार, भाषा और सत्यापन व्यवहार अनुकूलित करें। प्राथमिकताएँ आपके ब्राउज़र में स्थानीय रूप से सहेजी जाती हैं।',
      colorThemeTitle: 'रंग थीम',
      colorThemeDesc: 'उच्च पठनीयता वाले लाइट मोड और कम चमक वाले डार्क मोड के बीच स्विच करें।',
      themeLight: 'लाइट',
      themeDark: 'डार्क',
      languageTitle: 'इंटरफ़ेस और आउटपुट भाषा',
      languageDesc:
        'English या हिंदी चुनें। तिथियाँ, संख्याएँ और सत्यापन स्थितियाँ सुरक्षित रहती हैं।',
      languageOptionEn: 'English',
      languageOptionHi: 'हिंदी',
      textScaleTitle: 'टेक्स्ट आकार स्केलिंग',
      textScaleDesc: 'लेआउट बिगाड़े बिना मुख्य और चेकलिस्ट टेक्स्ट को बड़ा करें।',
      textScaleOptions: {
        standard: 'सामान्य',
        large: 'बड़ा',
        xlarge: 'अतिरिक्त बड़ा',
      },
      highContrastTitle: 'उन्नत बॉर्डर कंट्रास्ट',
      highContrastDesc: 'बॉर्डर और फ़ोकस संकेतकों पर दृश्य स्पष्टता बढ़ाएँ।',
      highContrastAria: 'उन्नत बॉर्डर कंट्रास्ट सक्षम करें',
      externalVerificationTitle: 'बाहरी वेब सत्यापन वरीयता',
      externalVerificationDescOn: 'अनुरोध किए जाने पर सर्वर Google Search ग्राउंडिंग का समर्थन करता है।',
      externalVerificationDescOff:
        'सर्वर पर बाहरी खोज ग्राउंडिंग बंद है; आंतरिक सत्यापन अभी भी चलता है।',
      externalVerificationAria: 'उपलब्ध होने पर बाहरी वेब सत्यापन का प्रयास करें',
    },
    profile: {
      title: 'मेरी प्रोफ़ाइल',
      verifiedEmailBadge: 'सत्यापित ईमेल',
      googleSignInBadge: 'Google साइन-इन',
      emailPasswordBadge: 'ईमेल और पासवर्ड',
      displayNameLabel: 'प्रदर्शित नाम',
      saveProfile: 'प्रोफ़ाइल सहेजें',
      savingProfile: 'सहेजा जा रहा है...',
      profileUpdated: 'प्रोफ़ाइल अपडेट हो गई।',
      displayNameMinError: 'प्रदर्शित नाम कम से कम 2 अक्षरों का होना चाहिए।',
      profileUpdateError: 'प्रोफ़ाइल अपडेट नहीं हो सकी।',
      changePasswordTitle: 'पासवर्ड बदलें',
      changePasswordSubtitle:
        'अपने LifeBridge AI खाते के लिए नया पासवर्ड सेट करने से पहले वर्तमान पासवर्ड की पुष्टि करें।',
      hideForm: 'फ़ॉर्म छिपाएँ',
      changePasswordToggle: 'पासवर्ड बदलें',
      googleOnlyMessage:
        'आपका खाता Google साइन-इन का उपयोग करता है। आपका पासवर्ड Google द्वारा प्रबंधित है, इसलिए आप इसे अपनी Google खाता सेटिंग्स में बदल सकते हैं।',
      manageGoogleAccount: 'Google खाता प्रबंधित करें',
      multiProviderNotice:
        'इस खाते से Google साइन-इन भी जुड़ा हुआ है। यहाँ पासवर्ड बदलने से केवल आपका ईमेल/पासवर्ड साइन-इन अपडेट होगा।',
      currentPasswordLabel: 'वर्तमान पासवर्ड',
      showCurrentPasswordAria: 'वर्तमान पासवर्ड दिखाएँ',
      hideCurrentPasswordAria: 'वर्तमान पासवर्ड छिपाएँ',
      newPasswordLabel: 'नया पासवर्ड',
      newPasswordPlaceholder: '8+ अक्षर, बड़े-छोटे अक्षर और एक अंक',
      showNewPasswordAria: 'नया पासवर्ड दिखाएँ',
      hideNewPasswordAria: 'नया पासवर्ड छिपाएँ',
      strengthWeak:
        'मज़बूती: कमज़ोर — कम से कम 8 अक्षर, बड़ा अक्षर, छोटा अक्षर और एक अंक शामिल करें।',
      strengthFair:
        'मज़बूती: मध्यम — आवश्यकताएँ पूरी करता है (बेहतर सुरक्षा के लिए विशेष चिह्न या 12+ अक्षर जोड़ें)।',
      strengthStrong: 'मज़बूती: मज़बूत पासवर्ड',
      strengthDefaultHint:
        'बड़े अक्षर, छोटे अक्षर और एक अंक सहित कम से कम 8 अक्षर उपयोग करें।',
      confirmNewPasswordLabel: 'नए पासवर्ड की पुष्टि करें',
      showConfirmPasswordAria: 'पुष्टि पासवर्ड दिखाएँ',
      hideConfirmPasswordAria: 'पुष्टि पासवर्ड छिपाएँ',
      passwordsNotMatchingYet: 'पासवर्ड अभी मेल नहीं खा रहे हैं।',
      updatePassword: 'पासवर्ड अपडेट करें',
      updatingPassword: 'पासवर्ड अपडेट हो रहा है...',
      passwordUpdatedSuccess: 'आपका पासवर्ड सफलतापूर्वक अपडेट हो गया है।',
      changePasswordErrorFallback: 'पासवर्ड नहीं बदला जा सका।',
      deleteAccountTitle: 'खाता हटाएँ',
      deleteAccountDescription:
        'अपना LifeBridge AI प्रमाणीकरण खाता, न्यूनतम प्रोफ़ाइल और सभी सहेजी गई रिपोर्ट स्थायी रूप से हटाएँ। यह क्रिया पूर्ववत नहीं की जा सकती।',
      deleteAccountButton: 'खाता हटाएँ',
      deleteGoogleNotice:
        'सुरक्षा के लिए, "स्थायी विलोपन की पुष्टि करें" पर क्लिक करने पर खाता हटाने से पहले आपको Google से पुनः प्रमाणित करने के लिए कहा जाएगा।',
      deletePasswordNotice:
        'सुरक्षा के लिए, अपने खाते को स्थायी रूप से हटाने की पुष्टि करने के लिए अपना वर्तमान पासवर्ड दर्ज करें।',
      deletePasswordAria: 'वर्तमान पासवर्ड',
      deletePasswordPlaceholder: 'वर्तमान पासवर्ड दर्ज करें',
      showPasswordAria: 'पासवर्ड दिखाएँ',
      hidePasswordAria: 'पासवर्ड छिपाएँ',
      confirmPermanentDelete: 'स्थायी विलोपन की पुष्टि करें',
      deletingAccount: 'खाता हटाया जा रहा है...',
      deletePasswordRequired: 'स्थायी रूप से खाता हटाने की पुष्टि के लिए अपना वर्तमान पासवर्ड दर्ज करें।',
      deleteAccountErrorFallback: 'खाता हटाया नहीं जा सका।',
    },
    passwordValidation: {
      enterCurrentPassword: 'अपनी पहचान सत्यापित करने के लिए अपना वर्तमान पासवर्ड दर्ज करें।',
      minLength: 'नया पासवर्ड कम से कम 8 अक्षरों का होना चाहिए।',
      complexity: 'नए पासवर्ड में बड़ा अक्षर, छोटा अक्षर और कम से कम एक अंक होना चाहिए।',
      differentFromCurrent: 'नया पासवर्ड आपके वर्तमान पासवर्ड से भिन्न होना चाहिए।',
      mismatch: 'नए पासवर्ड मेल नहीं खाते।',
      notSignedInWithEmail: 'पासवर्ड बदलने के लिए आपको ईमेल खाते से साइन इन होना आवश्यक है।',
      googleOnlyBlocked:
        'आपका खाता Google साइन-इन का उपयोग करता है। आपका पासवर्ड Google द्वारा प्रबंधित है, इसलिए आप इसे अपनी Google खाता सेटिंग्स में बदल सकते हैं।',
      wrongCurrentPassword: 'आपका वर्तमान पासवर्ड गलत है। कृपया जाँच कर पुनः प्रयास करें।',
      weakPassword:
        'नया पासवर्ड बहुत कमज़ोर है। बड़े-छोटे अक्षरों और अंक के साथ कम से कम 8 अक्षर उपयोग करें।',
      requiresRecentLogin:
        'आपकी सुरक्षा के लिए, पासवर्ड बदलने से पहले कृपया साइन आउट करके पुनः साइन इन करें।',
      networkError: 'पासवर्ड अपडेट करते समय नेटवर्क त्रुटि हुई। कनेक्शन जाँचें और पुनः प्रयास करें।',
    },
    authErrors: {
      notConfigured: 'Firebase Authentication कॉन्फ़िगर नहीं है।',
      mustSignInResend: 'सत्यापन ईमेल मँगवाने के लिए कृपया पहले साइन इन करें।',
      mustSignInUpdateProfile: 'अपनी प्रोफ़ाइल अपडेट करने के लिए आपको साइन इन होना आवश्यक है।',
      displayNameEmpty: 'प्रदर्शित नाम खाली नहीं हो सकता।',
      mustSignInDelete: 'अपना खाता हटाने के लिए आपको साइन इन होना आवश्यक है।',
      deleteConfirmPasswordRequired:
        'खाता हटाने की पुष्टि के लिए कृपया अपना वर्तमान पासवर्ड दर्ज करें।',
      invalidEmail: 'कृपया एक मान्य ईमेल पता दर्ज करें।',
      userDisabled: 'यह खाता अक्षम कर दिया गया है। सहायता के लिए संपर्क करें।',
      invalidCredentials: 'अमान्य ईमेल या पासवर्ड। कृपया अपना विवरण जाँचें और पुनः प्रयास करें।',
      emailInUse:
        'इस ईमेल से एक खाता पहले से मौजूद है। साइन इन करने या पासवर्ड रीसेट करने का प्रयास करें।',
      weakPassword:
        'पासवर्ड बहुत कमज़ोर है। बड़े-छोटे अक्षरों और एक अंक के साथ कम से कम 8 अक्षर उपयोग करें।',
      tooManyRequests: 'बहुत अधिक प्रयास किए गए। कृपया कुछ मिनट प्रतीक्षा करें और पुनः प्रयास करें।',
      networkFailed:
        'प्रमाणीकरण सेवाओं से संपर्क करते समय नेटवर्क त्रुटि हुई। अपना कनेक्शन जाँचें और पुनः प्रयास करें।',
      popupClosed: 'पूर्ण होने से पहले Google साइन-इन रद्द कर दिया गया।',
      popupBlocked:
        'आपके ब्राउज़र ने साइन-इन पॉपअप ब्लॉक कर दिया। कृपया इस साइट के लिए पॉपअप की अनुमति दें और पुनः प्रयास करें।',
      unauthorizedDomain: (host: string) =>
        `डोमेन "${host}" अभी Firebase Authentication में अधिकृत नहीं है। इसे Firebase Console > Authentication > Settings > Authorized domains में जोड़ें।`,
      requiresRecentLogin:
        'आपकी सुरक्षा के लिए, यह संवेदनशील कार्रवाई पूरी करने से पहले कृपया अपने हालिया साइन-इन की पुष्टि करें।',
      expiredActionCode: 'यह सत्यापन या पासवर्ड-रीसेट लिंक समाप्त हो चुका है। कृपया नया लिंक मँगवाएँ।',
      invalidActionCode: 'यह सत्यापन या पासवर्ड-रीसेट लिंक अमान्य है या पहले ही उपयोग किया जा चुका है।',
      operationNotAllowed:
        'यह साइन-इन विधि Firebase Authentication में सक्षम नहीं है। इसे Firebase Console > Authentication > Sign-in method में सक्षम करें।',
      invalidApiKey:
        'कॉन्फ़िगर की गई VITE_FIREBASE_API_KEY अमान्य है। अपने Firebase प्रोजेक्ट वेब ऐप कॉन्फ़िगरेशन की जाँच करें।',
      generic: 'प्रमाणीकरण पूरा नहीं हो सका। कृपया पुनः प्रयास करें।',
    },
    errorBoundary: {
      title: 'LifeBridge AI में डिस्प्ले त्रुटि हुई',
      fallbackMessage: 'एक अप्रत्याशित रेंडरिंग त्रुटि हुई।',
      reloadWorkspace: 'कार्यक्षेत्र पुनः लोड करें',
    },
  },
};

export function getTranslation(language: SupportedLanguage): TranslationCatalog {
  return TRANSLATIONS[language] ?? TRANSLATIONS.en;
}

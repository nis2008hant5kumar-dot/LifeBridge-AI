import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sun,
  User as UserIcon,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import type { TranslationCatalog } from '../i18n/translations';
import type { AuthRoute, SupportedLanguage } from '../types/lifebridge';
import { LanguageSelector } from './LanguageSelector';

interface AuthViewsProps {
  route: AuthRoute;
  onNavigate: (route: AuthRoute) => void;
  language: SupportedLanguage;
  onChangeLanguage: (lang: SupportedLanguage) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  oobCode?: string | null;
  onOpenPublicInfo?: (page: 'how_it_works' | 'privacy') => void;
  onAuthSuccess: () => void;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validatePasswordStrength(password: string, t: TranslationCatalog): string | null {
  if (password.length < 8) {
    return t.auth.validation.passwordMinLength;
  }
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
    return t.auth.validation.passwordComplexity;
  }
  return null;
}

export function AuthViews({
  route,
  onNavigate,
  language,
  onChangeLanguage,
  theme,
  onToggleTheme,
  oobCode,
  onOpenPublicInfo,
  onAuthSuccess,
}: AuthViewsProps) {
  const { t } = useLanguage(language);
  const {
    user,
    isConfigured,
    missingEnvKeys,
    isEmailVerified,
    loginWithEmail,
    signupWithEmail,
    loginWithGoogle,
    logout,
    resendVerificationEmail,
    refreshVerificationStatus,
    requestPasswordReset,
    checkResetCode,
    completePasswordReset,
    completeEmailVerificationCode,
  } = useAuth();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);

  const [resetEmailTarget, setResetEmailTarget] = useState<string | null>(null);
  const [checkingCode, setCheckingCode] = useState(false);

  const submitLockRef = useRef(false);
  const tRef = useRef(t);
  tRef.current = t;

  useEffect(() => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirmPassword(false);
  }, [route]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setTimeout(() => setResendCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [resendCooldown]);

  useEffect(() => {
    if (route === 'reset-password' && oobCode) {
      setCheckingCode(true);
      setErrorMsg(null);
      checkResetCode(oobCode)
        .then((targetEmail) => {
          setResetEmailTarget(targetEmail);
        })
        .catch((err) => {
          setErrorMsg(
            err instanceof Error ? err.message : tRef.current.auth.validation.resetLinkInvalidOrExpired,
          );
        })
        .finally(() => {
          setCheckingCode(false);
        });
    }
  }, [route, oobCode, checkResetCode]);

  useEffect(() => {
    if (route === 'verify-email' && oobCode) {
      setCheckingCode(true);
      setErrorMsg(null);
      completeEmailVerificationCode(oobCode)
        .then(() => {
          setSuccessMsg(tRef.current.auth.notices.emailVerifiedRedirecting);
          window.setTimeout(() => onAuthSuccess(), 700);
        })
        .catch((err) => {
          setErrorMsg(
            err instanceof Error
              ? err.message
              : tRef.current.auth.validation.verificationLinkInvalidOrExpired,
          );
        })
        .finally(() => {
          setCheckingCode(false);
        });
    }
  }, [route, oobCode, completeEmailVerificationCode, onAuthSuccess]);

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitLockRef.current || submitting) return;

    if (!EMAIL_REGEX.test(email.trim())) {
      setErrorMsg(t.auth.validation.invalidEmail);
      return;
    }
    if (!password) {
      setErrorMsg(t.auth.validation.enterPassword);
      return;
    }

    submitLockRef.current = true;
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const signedIn = await loginWithEmail(email, password);
      if (signedIn.emailVerified) {
        onAuthSuccess();
      } else {
        onNavigate('verify-email');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.auth.fallbackErrors.signInFailed);
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  };

  const handleSignupSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitLockRef.current || submitting) return;

    if (displayName.trim().length < 2) {
      setErrorMsg(t.auth.validation.enterFullName);
      return;
    }
    if (!EMAIL_REGEX.test(email.trim())) {
      setErrorMsg(t.auth.validation.invalidEmail);
      return;
    }
    const strengthErr = validatePasswordStrength(password, t);
    if (strengthErr) {
      setErrorMsg(strengthErr);
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg(t.auth.validation.passwordsDoNotMatchSignup);
      return;
    }

    submitLockRef.current = true;
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const created = await signupWithEmail(displayName, email, password, language);
      if (created.emailVerified) {
        onAuthSuccess();
      } else {
        setSuccessMsg(t.auth.notices.accountCreatedVerifyEmail);
        onNavigate('verify-email');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.auth.fallbackErrors.signUpFailed);
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (submitLockRef.current || googleBusy || submitting) return;
    submitLockRef.current = true;
    setGoogleBusy(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      await loginWithGoogle(language);
      onAuthSuccess();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.auth.fallbackErrors.googleSignInFailed);
    } finally {
      submitLockRef.current = false;
      setGoogleBusy(false);
    }
  };

  const handleForgotPasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitLockRef.current || submitting) return;

    if (!EMAIL_REGEX.test(email.trim())) {
      setErrorMsg(t.auth.validation.invalidEmail);
      return;
    }

    submitLockRef.current = true;
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      await requestPasswordReset(email);
      setSuccessMsg(t.auth.notices.resetLinkSent);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.auth.fallbackErrors.sendResetFailed);
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  };

  const handleResetPasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitLockRef.current || submitting) return;
    if (!oobCode) {
      setErrorMsg(t.auth.validation.missingResetCode);
      return;
    }

    const strengthErr = validatePasswordStrength(password, t);
    if (strengthErr) {
      setErrorMsg(strengthErr);
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg(t.auth.validation.passwordsDoNotMatch);
      return;
    }

    submitLockRef.current = true;
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      await completePasswordReset(oobCode, password);
      setSuccessMsg(t.auth.notices.passwordUpdatedSignIn);
      window.setTimeout(() => onNavigate('login'), 1200);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.auth.fallbackErrors.resetPasswordFailed);
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    if (submitting || resendCooldown > 0) return;
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await resendVerificationEmail();
      setSuccessMsg(t.auth.notices.verificationEmailSent);
      setResendCooldown(30);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : t.auth.fallbackErrors.resendVerificationFailed,
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRefreshVerification = async () => {
    if (submitting) return;
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const verified = await refreshVerificationStatus();
      if (verified) {
        setSuccessMsg(t.auth.notices.emailVerifiedOpeningApp);
        onAuthSuccess();
      } else {
        setErrorMsg(t.auth.validation.notVerifiedYet);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : t.auth.fallbackErrors.refreshVerificationFailed,
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:px-6 dark:border-slate-800 dark:bg-slate-950/95">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <img
              src="/assets/aistudio/Neon_LifeBridge_AI_Icon_f65dc833.png"
              alt={t.common.brand}
              className="h-9 w-9 shrink-0 rounded-xl object-cover shadow-xs ring-1 ring-slate-200/80 dark:ring-slate-700/80"
            />
            <div className="min-w-0">
              <span className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-white">
                {t.common.brand}
              </span>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                {t.common.tagline}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <LanguageSelector language={language} onChangeLanguage={onChangeLanguage} />

            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800"
              aria-label={theme === 'dark' ? t.common.switchToLightTheme : t.common.switchToDarkTheme}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-5xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:items-start lg:py-14">
        <div className="space-y-5 lg:col-span-5">
          <div className="inline-flex items-center gap-2 rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-800 dark:border-sky-900 dark:bg-sky-950/60 dark:text-sky-300">
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t.auth.heroBadge}</span>
          </div>

          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            {t.auth.heroTitle}
          </h1>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {t.auth.heroDescription}
          </p>

          <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <p className="font-semibold text-slate-900 dark:text-white">
              {t.auth.privacyCardTitle}
            </p>
            <ul className="mt-2 space-y-1.5">
              <li>• {t.auth.privacyBullet1}</li>
              <li>• {t.auth.privacyBullet2}</li>
              <li>• {t.auth.privacyBullet3}</li>
            </ul>
            {onOpenPublicInfo && (
              <div className="mt-3 flex flex-wrap gap-3 border-t border-slate-200 pt-3 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => onOpenPublicInfo('how_it_works')}
                  className="font-semibold text-sky-700 hover:underline dark:text-sky-400"
                >
                  {t.auth.howItWorks}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenPublicInfo('privacy')}
                  className="font-semibold text-sky-700 hover:underline dark:text-sky-400"
                >
                  {t.auth.privacyAndSafety}
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-7">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8 dark:border-slate-800 dark:bg-slate-900">
            {!isConfigured && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold">{t.auth.firebaseConfigMissingTitle}</p>
                  {missingEnvKeys.length > 0 && (
                    <p className="mt-1">
                      {t.auth.firebaseConfigMissingDetailPrefix}{' '}
                      <code>{missingEnvKeys.join(', ')}</code>.{' '}
                      {t.auth.firebaseConfigMissingDetailSuffix}
                    </p>
                  )}
                </div>
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div
                role="status"
                className="mb-5 flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{successMsg}</span>
              </div>
            )}

            {route === 'login' && (
              <div>
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  {t.auth.loginTitle}
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  {t.auth.loginSubtitle}
                </p>

                <button
                  type="button"
                  disabled={!isConfigured || googleBusy || submitting}
                  onClick={handleGoogleSignIn}
                  className="mt-5 flex min-h-[44px] w-full items-center justify-center gap-2.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:hover:bg-slate-800"
                >
                  {googleBusy ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                      />
                    </svg>
                  )}
                  <span>{t.auth.continueWithGoogle}</span>
                </button>

                <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
                  <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                  <span>{t.auth.orSignInWithEmail}</span>
                  <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                </div>

                <form onSubmit={handleLoginSubmit} className="space-y-4" noValidate>
                  <div>
                    <label
                      htmlFor="login-email"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      {t.auth.emailAddress}
                    </label>
                    <div className="relative mt-1.5">
                      <Mail
                        className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-400"
                        aria-hidden="true"
                      />
                      <input
                        id="login-email"
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={t.auth.emailPlaceholder}
                        className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="login-password"
                        className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                      >
                        {t.auth.password}
                      </label>
                      <button
                        type="button"
                        onClick={() => onNavigate('forgot-password')}
                        className="text-xs font-semibold text-sky-700 hover:underline dark:text-sky-400"
                      >
                        {t.auth.forgotPassword}
                      </button>
                    </div>
                    <div className="relative mt-1.5">
                      <Lock
                        className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-400"
                        aria-hidden="true"
                      />
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={t.auth.passwordPlaceholder}
                        className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-10 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? t.auth.hidePassword : t.auth.showPassword}
                        className="absolute top-2 right-2 rounded-md p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={!isConfigured || submitting || googleBusy}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
                  >
                    {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                    <span>{submitting ? t.auth.signingIn : t.auth.signIn}</span>
                  </button>
                </form>

                <p className="mt-6 text-center text-sm text-slate-600 dark:text-slate-400">
                  {t.auth.needAccount}{' '}
                  <button
                    type="button"
                    onClick={() => onNavigate('signup')}
                    className="font-semibold text-sky-700 hover:underline dark:text-sky-400"
                  >
                    {t.auth.createAnAccount}
                  </button>
                </p>
              </div>
            )}

            {route === 'signup' && (
              <div>
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  {t.auth.signupTitle}
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  {t.auth.signupSubtitle}
                </p>

                <button
                  type="button"
                  disabled={!isConfigured || googleBusy || submitting}
                  onClick={handleGoogleSignIn}
                  className="mt-5 flex min-h-[44px] w-full items-center justify-center gap-2.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:hover:bg-slate-800"
                >
                  {googleBusy ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                      />
                    </svg>
                  )}
                  <span>{t.auth.signUpWithGoogle}</span>
                </button>

                <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
                  <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                  <span>{t.auth.orRegisterWithEmail}</span>
                  <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                </div>

                <form onSubmit={handleSignupSubmit} className="space-y-4" noValidate>
                  <div>
                    <label
                      htmlFor="signup-name"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      {t.auth.fullName}
                    </label>
                    <div className="relative mt-1.5">
                      <UserIcon
                        className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-400"
                        aria-hidden="true"
                      />
                      <input
                        id="signup-name"
                        type="text"
                        autoComplete="name"
                        required
                        maxLength={100}
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder={t.auth.fullNamePlaceholder}
                        className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="signup-email"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      {t.auth.emailAddress}
                    </label>
                    <div className="relative mt-1.5">
                      <Mail
                        className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-400"
                        aria-hidden="true"
                      />
                      <input
                        id="signup-email"
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={t.auth.emailPlaceholder}
                        className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="signup-password"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      {t.auth.password}
                    </label>
                    <div className="relative mt-1.5">
                      <Lock
                        className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-400"
                        aria-hidden="true"
                      />
                      <input
                        id="signup-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={t.auth.passwordRequirementsPlaceholder}
                        className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-10 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? t.auth.hidePassword : t.auth.showPassword}
                        className="absolute top-2 right-2 rounded-md p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="signup-confirm-password"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      {t.auth.confirmPassword}
                    </label>
                    <div className="relative mt-1.5">
                      <Lock
                        className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-400"
                        aria-hidden="true"
                      />
                      <input
                        id="signup-confirm-password"
                        type={showConfirmPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        required
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder={t.auth.reenterPasswordPlaceholder}
                        className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-10 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((v) => !v)}
                        aria-label={
                          showConfirmPassword ? t.auth.hideConfirmPassword : t.auth.showConfirmPassword
                        }
                        className="absolute top-2 right-2 rounded-md p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={!isConfigured || submitting || googleBusy}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
                  >
                    {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                    <span>{submitting ? t.auth.creatingAccount : t.auth.createAccountButton}</span>
                  </button>
                </form>

                <p className="mt-6 text-center text-sm text-slate-600 dark:text-slate-400">
                  {t.auth.alreadyHaveAccount}{' '}
                  <button
                    type="button"
                    onClick={() => onNavigate('login')}
                    className="font-semibold text-sky-700 hover:underline dark:text-sky-400"
                  >
                    {t.auth.signInLink}
                  </button>
                </p>
              </div>
            )}

            {route === 'forgot-password' && (
              <div>
                <button
                  type="button"
                  onClick={() => onNavigate('login')}
                  className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.auth.backToSignIn}
                </button>
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  {t.auth.forgotTitle}
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  {t.auth.forgotSubtitle}
                </p>

                <form onSubmit={handleForgotPasswordSubmit} className="mt-5 space-y-4" noValidate>
                  <div>
                    <label
                      htmlFor="forgot-email"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      {t.auth.emailAddress}
                    </label>
                    <div className="relative mt-1.5">
                      <Mail
                        className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-400"
                        aria-hidden="true"
                      />
                      <input
                        id="forgot-email"
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={t.auth.emailPlaceholder}
                        className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={!isConfigured || submitting}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
                  >
                    {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                    <span>{submitting ? t.auth.sendingLink : t.auth.sendResetLink}</span>
                  </button>
                </form>
              </div>
            )}

            {route === 'reset-password' && (
              <div>
                <button
                  type="button"
                  onClick={() => onNavigate('login')}
                  className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.auth.backToSignIn}
                </button>
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  {t.auth.resetTitle}
                </h2>
                {checkingCode ? (
                  <div className="mt-5 flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>{t.auth.validatingResetLink}</span>
                  </div>
                ) : !oobCode ? (
                  <div className="mt-4 space-y-4">
                    <p className="text-sm text-slate-600 dark:text-slate-300">
                      {t.auth.resetMissingCodeMessage}
                    </p>
                    <button
                      type="button"
                      onClick={() => onNavigate('forgot-password')}
                      className="inline-flex min-h-[40px] items-center rounded-lg bg-sky-700 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800 dark:bg-sky-500 dark:text-slate-950"
                    >
                      {t.auth.requestResetEmailButton}
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleResetPasswordSubmit} className="mt-4 space-y-4" noValidate>
                    {resetEmailTarget && (
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        {t.auth.resettingPasswordFor}{' '}
                        <strong className="text-slate-900 dark:text-white">{resetEmailTarget}</strong>
                      </p>
                    )}
                    <div>
                      <label
                        htmlFor="reset-new-password"
                        className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                      >
                        {t.auth.newPassword}
                      </label>
                      <div className="relative mt-1.5">
                        <Lock
                          className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-400"
                          aria-hidden="true"
                        />
                        <input
                          id="reset-new-password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder={t.auth.passwordRequirementsPlaceholder}
                          className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-10 pl-9 text-sm text-slate-900 focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label={showPassword ? t.auth.hidePassword : t.auth.showPassword}
                          className="absolute top-2 right-2 rounded-md p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="reset-confirm-password"
                        className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                      >
                        {t.auth.confirmNewPassword}
                      </label>
                      <div className="relative mt-1.5">
                        <Lock
                          className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-400"
                          aria-hidden="true"
                        />
                        <input
                          id="reset-confirm-password"
                          type={showConfirmPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          required
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder={t.auth.reenterNewPasswordPlaceholder}
                          className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-10 pl-9 text-sm text-slate-900 focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword((v) => !v)}
                          aria-label={
                            showConfirmPassword
                              ? t.auth.hideConfirmPassword
                              : t.auth.showConfirmPassword
                          }
                          className="absolute top-2 right-2 rounded-md p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                        >
                          {showConfirmPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-800 disabled:opacity-60 dark:bg-sky-500 dark:text-slate-950"
                    >
                      {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                      <span>{submitting ? t.auth.updatingPassword : t.auth.updatePassword}</span>
                    </button>
                  </form>
                )}
              </div>
            )}

            {route === 'verify-email' && (
              <div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-400">
                  <Mail className="h-5 w-5" aria-hidden="true" />
                </div>
                <h2 className="mt-4 font-display text-xl font-bold text-slate-900 dark:text-white">
                  {t.auth.verifyTitle}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {user?.email ? t.auth.verifySentMessage(user.email) : t.auth.verifyFallbackMessage}
                </p>

                {checkingCode && (
                  <div className="mt-4 flex items-center gap-2 text-sm text-sky-700 dark:text-sky-400">
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>{t.auth.completingVerification}</span>
                  </div>
                )}

                <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                  <button
                    type="button"
                    disabled={submitting || !user}
                    onClick={handleRefreshVerification}
                    className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800 disabled:opacity-60 dark:bg-sky-500 dark:text-slate-950"
                  >
                    {submitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span>
                      {isEmailVerified ? t.auth.continueToApp : t.auth.iveVerifiedRefresh}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={submitting || resendCooldown > 0 || !user}
                    onClick={handleResendVerification}
                    className="inline-flex min-h-[42px] items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    {resendCooldown > 0
                      ? t.auth.resendInSeconds(resendCooldown)
                      : t.auth.resendVerificationEmail}
                  </button>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-4 text-xs dark:border-slate-800">
                  <button
                    type="button"
                    onClick={async () => {
                      await logout();
                      onNavigate('login');
                    }}
                    className="font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                  >
                    {t.auth.signOutUseAnotherAccount}
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  MailCheck,
  ShieldCheck,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import type { SupportedLanguage } from '../types/lifebridge';
import {
  getPasswordStrengthLevel,
  validateChangePasswordInput,
} from '../utils/passwordSecurity';

interface ProfileViewProps {
  language: SupportedLanguage;
  focusSection?: 'profile' | 'password' | 'delete';
  onAccountDeleted: () => void;
}

export function ProfileView({
  language,
  focusSection = 'profile',
  onAccountDeleted,
}: ProfileViewProps) {
  const { t } = useLanguage(language);
  const { profile, updateDisplayName, changePassword, deleteAccount } = useAuth();

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileNotice, setProfileNotice] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [showPasswordForm, setShowPasswordForm] = useState(focusSection === 'password');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordNotice, setPasswordNotice] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const passwordSubmitLockRef = useRef(false);

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(focusSection === 'delete');
  const [deletePassword, setDeletePassword] = useState('');
  const [showDeletePw, setShowDeletePw] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    if (profile?.displayName) {
      setDisplayName(profile.displayName);
    }
  }, [profile?.displayName]);

  useEffect(() => {
    if (focusSection === 'delete') {
      setShowDeleteConfirm(true);
      document.getElementById('account-delete-section')?.scrollIntoView({ behavior: 'smooth' });
    } else if (focusSection === 'password') {
      setShowPasswordForm(true);
      document.getElementById('account-password-section')?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [focusSection]);

  if (!profile) return null;

  const hasPasswordProvider =
    typeof profile.hasPasswordProvider === 'boolean'
      ? profile.hasPasswordProvider
      : profile.authProvider !== 'google.com';
  const hasGoogleProvider =
    typeof profile.hasGoogleProvider === 'boolean'
      ? profile.hasGoogleProvider
      : profile.authProvider === 'google.com';
  const isGoogleOnly = !hasPasswordProvider;
  const passwordStrength = getPasswordStrengthLevel(newPassword);
  const hasConfirmMismatch =
    confirmNewPassword.length > 0 && newPassword !== confirmNewPassword;

  const resetPasswordFormState = (clearMessages = false) => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmNewPassword('');
    setShowCurrentPw(false);
    setShowNewPw(false);
    setShowConfirmPw(false);
    if (clearMessages) {
      setPasswordError(null);
      setPasswordNotice(null);
    }
  };

  const handleTogglePasswordForm = () => {
    if (changingPassword) return;
    setShowPasswordForm((prev) => {
      const next = !prev;
      if (!next) {
        resetPasswordFormState(true);
      } else {
        setPasswordError(null);
      }
      return next;
    });
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (savingProfile) return;
    setProfileError(null);
    setProfileNotice(null);

    if (displayName.trim().length < 2) {
      setProfileError(t.profile.displayNameMinError);
      return;
    }

    setSavingProfile(true);
    try {
      await updateDisplayName(displayName, language);
      setProfileNotice(t.profile.profileUpdated);
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : t.profile.profileUpdateError);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (changingPassword || passwordSubmitLockRef.current) return;
    setPasswordError(null);
    setPasswordNotice(null);

    const validationError = validateChangePasswordInput(
      {
        currentPassword,
        newPassword,
        confirmNewPassword,
      },
      language,
    );
    if (validationError) {
      setPasswordError(validationError);
      return;
    }

    passwordSubmitLockRef.current = true;
    setChangingPassword(true);
    try {
      await changePassword(currentPassword, newPassword);
      resetPasswordFormState(false);
      setPasswordNotice(t.profile.passwordUpdatedSuccess);
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : t.profile.changePasswordErrorFallback);
    } finally {
      passwordSubmitLockRef.current = false;
      setChangingPassword(false);
    }
  };

  const handleDeleteAccount = async (e: FormEvent) => {
    e.preventDefault();
    if (deleting) return;
    setDeleteError(null);

    if (!isGoogleOnly && !deletePassword) {
      setDeleteError(t.profile.deletePasswordRequired);
      return;
    }

    setDeleting(true);
    try {
      await deleteAccount(isGoogleOnly ? undefined : deletePassword);
      onAccountDeleted();
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : t.profile.deleteAccountErrorFallback);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
          <div className="flex items-center gap-3.5">
            {profile.photoURL ? (
              <img
                src={profile.photoURL}
                alt={profile.displayName}
                className="h-12 w-12 rounded-full object-cover ring-1 ring-slate-200 dark:ring-slate-700"
              />
            ) : (
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-sky-700 text-base font-bold text-white dark:bg-sky-500 dark:text-slate-950">
                {profile.displayName.charAt(0).toUpperCase()}
              </div>
            )}
            <div>
              <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                {t.profile.title}
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-300">{profile.email}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
              <MailCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {t.profile.verifiedEmailBadge}
            </span>
            {hasGoogleProvider && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {t.profile.googleSignInBadge}
              </span>
            )}
            {hasPasswordProvider && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {t.profile.emailPasswordBadge}
              </span>
            )}
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="mt-5 max-w-lg space-y-4">
          {profileError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{profileError}</span>
            </div>
          )}
          {profileNotice && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{profileNotice}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="profile-display-name"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              {t.profile.displayNameLabel}
            </label>
            <div className="relative mt-1.5">
              <UserIcon
                className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="profile-display-name"
                type="text"
                maxLength={100}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-3 pl-9 text-sm text-slate-900 focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-sky-700 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800 disabled:opacity-60 dark:bg-sky-500 dark:text-slate-950"
          >
            {savingProfile && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
            <span>{savingProfile ? t.profile.savingProfile : t.profile.saveProfile}</span>
          </button>
        </form>
      </section>

      <section
        id="account-password-section"
        className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-sky-700 dark:text-sky-400" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {t.profile.changePasswordTitle}
              </h2>
            </div>
            {!isGoogleOnly && (
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                {t.profile.changePasswordSubtitle}
              </p>
            )}
          </div>

          {!isGoogleOnly && (
            <button
              type="button"
              onClick={handleTogglePasswordForm}
              disabled={changingPassword}
              aria-expanded={showPasswordForm}
              aria-controls="change-password-form"
              className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <span>
                {showPasswordForm ? t.profile.hideForm : t.profile.changePasswordToggle}
              </span>
              {showPasswordForm ? (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          )}
        </div>

        {isGoogleOnly ? (
          <div className="mt-3 space-y-4">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {t.profile.googleOnlyMessage}
            </p>
            <div>
              <a
                href="https://myaccount.google.com/security"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:hover:bg-slate-800"
              >
                <span>{t.profile.manageGoogleAccount}</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        ) : (
          showPasswordForm && (
            <form
              id="change-password-form"
              onSubmit={handleChangePassword}
              className="mt-5 max-w-lg space-y-4 border-t border-slate-200 pt-5 dark:border-slate-800"
            >
              {hasGoogleProvider && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-sky-200 bg-sky-50/80 px-3 py-2.5 text-xs text-sky-900 dark:border-sky-900/60 dark:bg-sky-950/30 dark:text-sky-200">
                  <span>{t.profile.multiProviderNotice}</span>
                  <a
                    href="https://myaccount.google.com/security"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold underline hover:no-underline"
                  >
                    <span>{t.profile.manageGoogleAccount}</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              )}

              {passwordError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{passwordError}</span>
                </div>
              )}
              {passwordNotice && (
                <div
                  role="status"
                  className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{passwordNotice}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="current-pw"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  {t.profile.currentPasswordLabel}
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="current-pw"
                    type={showCurrentPw ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    disabled={changingPassword}
                    className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-10 pl-3 text-sm text-slate-900 focus:border-sky-600 focus:outline-none disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPw((v) => !v)}
                    aria-label={
                      showCurrentPw
                        ? t.profile.hideCurrentPasswordAria
                        : t.profile.showCurrentPasswordAria
                    }
                    className="absolute top-2 right-2 rounded-md p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                  >
                    {showCurrentPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="new-pw"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  {t.profile.newPasswordLabel}
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="new-pw"
                    type={showNewPw ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    disabled={changingPassword}
                    placeholder={t.profile.newPasswordPlaceholder}
                    className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-10 pl-3 text-sm text-slate-900 focus:border-sky-600 focus:outline-none disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPw((v) => !v)}
                    aria-label={
                      showNewPw ? t.profile.hideNewPasswordAria : t.profile.showNewPasswordAria
                    }
                    className="absolute top-2 right-2 rounded-md p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                  >
                    {showNewPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                {passwordStrength !== 'empty' ? (
                  <div className="mt-2 space-y-1">
                    <div className="grid grid-cols-3 gap-1.5" aria-hidden="true">
                      <div
                        className={`h-1 rounded-sm ${
                          passwordStrength === 'weak'
                            ? 'bg-red-500'
                            : passwordStrength === 'fair'
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                        }`}
                      />
                      <div
                        className={`h-1 rounded-sm ${
                          passwordStrength === 'fair'
                            ? 'bg-amber-500'
                            : passwordStrength === 'strong'
                            ? 'bg-emerald-500'
                            : 'bg-slate-200 dark:bg-slate-800'
                        }`}
                      />
                      <div
                        className={`h-1 rounded-sm ${
                          passwordStrength === 'strong'
                            ? 'bg-emerald-500'
                            : 'bg-slate-200 dark:bg-slate-800'
                        }`}
                      />
                    </div>
                    <p
                      className={`text-[11px] font-medium ${
                        passwordStrength === 'weak'
                          ? 'text-red-700 dark:text-red-300'
                          : passwordStrength === 'fair'
                          ? 'text-amber-700 dark:text-amber-300'
                          : 'text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
                      {passwordStrength === 'weak'
                        ? t.profile.strengthWeak
                        : passwordStrength === 'fair'
                        ? t.profile.strengthFair
                        : t.profile.strengthStrong}
                    </p>
                  </div>
                ) : (
                  <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {t.profile.strengthDefaultHint}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="confirm-new-pw"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  {t.profile.confirmNewPasswordLabel}
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="confirm-new-pw"
                    type={showConfirmPw ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    disabled={changingPassword}
                    className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-10 pl-3 text-sm text-slate-900 focus:border-sky-600 focus:outline-none disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPw((v) => !v)}
                    aria-label={
                      showConfirmPw
                        ? t.profile.hideConfirmPasswordAria
                        : t.profile.showConfirmPasswordAria
                    }
                    className="absolute top-2 right-2 rounded-md p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                  >
                    {showConfirmPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {hasConfirmMismatch && (
                  <p className="mt-1.5 text-[11px] font-medium text-red-700 dark:text-red-300">
                    {t.profile.passwordsNotMatchingYet}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="submit"
                  disabled={changingPassword}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white"
                >
                  {changingPassword && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                  <span>
                    {changingPassword ? t.profile.updatingPassword : t.profile.updatePassword}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={changingPassword}
                  onClick={() => {
                    setShowPasswordForm(false);
                    resetPasswordFormState(true);
                  }}
                  className="inline-flex min-h-[40px] items-center rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  {t.common.cancel}
                </button>
              </div>
            </form>
          )
        )}
      </section>

      <section
        id="account-delete-section"
        className="rounded-xl border border-red-200 bg-white p-6 dark:border-red-900/60 dark:bg-slate-900"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-red-700 dark:text-red-400">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              {t.profile.deleteAccountTitle}
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              {t.profile.deleteAccountDescription}
            </p>
          </div>
          {!showDeleteConfirm && (
            <button
              type="button"
              onClick={() => setShowDeleteConfirm(true)}
              className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg border border-red-300 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950/40"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              {t.profile.deleteAccountButton}
            </button>
          )}
        </div>

        {showDeleteConfirm && (
          <form
            onSubmit={handleDeleteAccount}
            className="mt-5 max-w-lg space-y-4 rounded-lg border border-red-200 bg-red-50/60 p-4 dark:border-red-900 dark:bg-red-950/30"
          >
            {deleteError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-red-300 bg-white p-3 text-xs text-red-800 dark:border-red-800 dark:bg-slate-950 dark:text-red-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{deleteError}</span>
              </div>
            )}

            <p className="text-xs font-medium text-red-900 dark:text-red-200">
              {isGoogleOnly ? t.profile.deleteGoogleNotice : t.profile.deletePasswordNotice}
            </p>

            {!isGoogleOnly && (
              <div className="relative">
                <label htmlFor="delete-account-pw" className="sr-only">
                  {t.profile.deletePasswordAria}
                </label>
                <input
                  id="delete-account-pw"
                  type={showDeletePw ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  placeholder={t.profile.deletePasswordPlaceholder}
                  className="w-full rounded-lg border border-red-300 bg-white py-2.5 pr-10 pl-3 text-sm text-slate-900 focus:border-red-600 focus:outline-none dark:border-red-800 dark:bg-slate-950 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={() => setShowDeletePw((v) => !v)}
                  aria-label={
                    showDeletePw ? t.profile.hidePasswordAria : t.profile.showPasswordAria
                  }
                  className="absolute top-2 right-2 rounded-md p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400"
                >
                  {showDeletePw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="submit"
                disabled={deleting}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-60"
              >
                {deleting && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                <span>
                  {deleting ? t.profile.deletingAccount : t.profile.confirmPermanentDelete}
                </span>
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => {
                  setShowDeleteConfirm(false);
                  setDeletePassword('');
                  setDeleteError(null);
                }}
                className="inline-flex min-h-[38px] items-center rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                {t.common.cancel}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}

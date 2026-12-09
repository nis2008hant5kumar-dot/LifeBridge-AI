import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  MailCheck,
  ShieldCheck,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import type { SupportedLanguage } from '../types/lifebridge';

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
  const { profile, updateDisplayName, changePassword, deleteAccount } = useAuth();

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileNotice, setProfileNotice] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordNotice, setPasswordNotice] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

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
      document.getElementById('account-password-section')?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [focusSection]);

  if (!profile) return null;

  const isGoogleAccount = profile.authProvider === 'google.com';

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (savingProfile) return;
    setProfileError(null);
    setProfileNotice(null);

    if (displayName.trim().length < 2) {
      setProfileError('Display name must be at least 2 characters.');
      return;
    }

    setSavingProfile(true);
    try {
      await updateDisplayName(displayName, language);
      setProfileNotice('Profile updated.');
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Unable to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (changingPassword) return;
    setPasswordError(null);
    setPasswordNotice(null);

    if (!currentPassword) {
      setPasswordError('Enter your current password to verify your identity.');
      return;
    }
    if (
      newPassword.length < 8 ||
      !/[A-Z]/.test(newPassword) ||
      !/[a-z]/.test(newPassword) ||
      !/[0-9]/.test(newPassword)
    ) {
      setPasswordError('New password must be 8+ characters with uppercase, lowercase, and a number.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    setChangingPassword(true);
    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setPasswordNotice('Password updated successfully.');
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : 'Unable to change password.');
    } finally {
      setChangingPassword(false);
    }
  };

  const handleDeleteAccount = async (e: FormEvent) => {
    e.preventDefault();
    if (deleting) return;
    setDeleteError(null);

    if (!isGoogleAccount && !deletePassword) {
      setDeleteError('Enter your current password to confirm permanent account deletion.');
      return;
    }

    setDeleting(true);
    try {
      await deleteAccount(isGoogleAccount ? undefined : deletePassword);
      onAccountDeleted();
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Unable to delete account.');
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
                My Profile
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-300">{profile.email}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
              <MailCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Verified Email
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {isGoogleAccount ? 'Google Sign-In' : 'Email & Password'}
            </span>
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
              Display Name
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
            <span>{savingProfile ? 'Saving...' : 'Save Profile'}</span>
          </button>
        </form>
      </section>

      <section
        id="account-password-section"
        className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-center gap-2">
          <KeyRound className="h-5 w-5 text-sky-700 dark:text-sky-400" aria-hidden="true" />
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Change Password
          </h2>
        </div>

        {isGoogleAccount ? (
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            Your account signs in securely through Google. Password management is handled directly by your Google account settings.
          </p>
        ) : (
          <form onSubmit={handleChangePassword} className="mt-4 max-w-lg space-y-4">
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
                Current Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="current-pw"
                  type={showCurrentPw ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-10 pl-3 text-sm text-slate-900 focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPw((v) => !v)}
                  aria-label={showCurrentPw ? 'Hide current password' : 'Show current password'}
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
                New Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="new-pw"
                  type={showNewPw ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="8+ characters with mixed case & number"
                  className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-10 pl-3 text-sm text-slate-900 focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPw((v) => !v)}
                  aria-label={showNewPw ? 'Hide new password' : 'Show new password'}
                  className="absolute top-2 right-2 rounded-md p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                >
                  {showNewPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="confirm-new-pw"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Confirm New Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="confirm-new-pw"
                  type={showConfirmPw ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-10 pl-3 text-sm text-slate-900 focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPw((v) => !v)}
                  aria-label={showConfirmPw ? 'Hide confirm password' : 'Show confirm password'}
                  className="absolute top-2 right-2 rounded-md p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                >
                  {showConfirmPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={changingPassword}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60 dark:bg-slate-100 dark:text-slate-950"
            >
              {changingPassword && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
              <span>{changingPassword ? 'Updating...' : 'Update Password'}</span>
            </button>
          </form>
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
              Delete Account
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Permanently remove your LifeBridge AI authentication account, minimal profile, and any saved reports. This action cannot be undone.
            </p>
          </div>
          {!showDeleteConfirm && (
            <button
              type="button"
              onClick={() => setShowDeleteConfirm(true)}
              className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg border border-red-300 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950/40"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Delete Account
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
              {isGoogleAccount
                ? 'For security, clicking Confirm Delete will prompt you to re-authenticate with Google before deleting your account.'
                : 'For security, enter your current password to confirm permanent deletion of your account.'}
            </p>

            {!isGoogleAccount && (
              <div className="relative">
                <label htmlFor="delete-account-pw" className="sr-only">
                  Current password
                </label>
                <input
                  id="delete-account-pw"
                  type={showDeletePw ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  placeholder="Enter current password"
                  className="w-full rounded-lg border border-red-300 bg-white py-2.5 pr-10 pl-3 text-sm text-slate-900 focus:border-red-600 focus:outline-none dark:border-red-800 dark:bg-slate-950 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={() => setShowDeletePw((v) => !v)}
                  aria-label={showDeletePw ? 'Hide password' : 'Show password'}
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
                <span>{deleting ? 'Deleting account...' : 'Confirm Permanent Delete'}</span>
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
                Cancel
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}

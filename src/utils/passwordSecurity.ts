import { getTranslation } from '../i18n/translations';
import type { SupportedLanguage } from '../types/lifebridge';

export interface AuthProviderFlags {
  linkedProviders: string[];
  hasPasswordProvider: boolean;
  hasGoogleProvider: boolean;
  isGoogleOnly: boolean;
  primaryProvider: 'password' | 'google.com';
}

export interface PasswordChangeInput {
  currentPassword: string;
  newPassword: string;
  confirmNewPassword: string;
}

export function detectAuthProviders(
  providerData: ReadonlyArray<{ providerId?: string | null }> | null | undefined,
): AuthProviderFlags {
  const unique: string[] = [];
  if (Array.isArray(providerData)) {
    for (const entry of providerData) {
      const id = typeof entry?.providerId === 'string' ? entry.providerId.trim() : '';
      if (id && !unique.includes(id)) {
        unique.push(id);
      }
    }
  }

  const hasPasswordProvider = unique.includes('password');
  const hasGoogleProvider = unique.includes('google.com');
  const isGoogleOnly = hasGoogleProvider && !hasPasswordProvider;
  const primaryProvider: 'password' | 'google.com' = hasPasswordProvider
    ? 'password'
    : hasGoogleProvider
    ? 'google.com'
    : 'password';

  return {
    linkedProviders: unique,
    hasPasswordProvider,
    hasGoogleProvider,
    isGoogleOnly,
    primaryProvider,
  };
}

export function validateNewPasswordStrength(
  password: string,
  language: SupportedLanguage = 'en',
): string | null {
  const msgs = getTranslation(language).passwordValidation;
  if (password.length < 8) {
    return msgs.minLength;
  }
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
    return msgs.complexity;
  }
  return null;
}

export function getPasswordStrengthLevel(password: string): 'empty' | 'weak' | 'fair' | 'strong' {
  if (!password) return 'empty';
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  if (score <= 2) return 'weak';
  if (score <= 3) return 'fair';
  return 'strong';
}

export function validateChangePasswordInput(
  input: PasswordChangeInput,
  language: SupportedLanguage = 'en',
): string | null {
  const msgs = getTranslation(language).passwordValidation;
  if (!input.currentPassword) {
    return msgs.enterCurrentPassword;
  }

  const strengthError = validateNewPasswordStrength(input.newPassword, language);
  if (strengthError) {
    return strengthError;
  }

  if (input.newPassword === input.currentPassword) {
    return msgs.differentFromCurrent;
  }

  if (input.newPassword !== input.confirmNewPassword) {
    return msgs.mismatch;
  }

  return null;
}

export function mapChangePasswordError(
  error: unknown,
  mapGenericError: (err: unknown) => string,
  language: SupportedLanguage = 'en',
): string {
  const msgs = getTranslation(language).passwordValidation;
  const code = (error as { code?: string })?.code || '';
  switch (code) {
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return msgs.wrongCurrentPassword;
    case 'auth/weak-password':
      return msgs.weakPassword;
    case 'auth/requires-recent-login':
      return msgs.requiresRecentLogin;
    case 'auth/network-request-failed':
      return msgs.networkError;
    default:
      return mapGenericError(error);
  }
}

export interface PasswordChangeUserLike {
  email: string | null;
  providerData: ReadonlyArray<{ providerId?: string | null }>;
}

export async function executeFirebasePasswordChange<U extends PasswordChangeUserLike, C>(params: {
  user: U | null | undefined;
  currentPassword: string;
  newPassword: string;
  language?: SupportedLanguage;
  makeCredential: (email: string, password: string) => C;
  reauthenticate: (user: U, credential: C) => Promise<unknown>;
  applyUpdatePassword: (user: U, newPassword: string) => Promise<unknown>;
  mapGenericError: (err: unknown) => string;
}): Promise<void> {
  const { user, currentPassword, newPassword } = params;
  const language: SupportedLanguage = params.language ?? 'en';
  const msgs = getTranslation(language).passwordValidation;

  if (!user || !user.email) {
    throw new Error(msgs.notSignedInWithEmail);
  }

  const providers = detectAuthProviders(user.providerData);
  if (!providers.hasPasswordProvider) {
    throw new Error(msgs.googleOnlyBlocked);
  }

  const validationError = validateChangePasswordInput(
    {
      currentPassword,
      newPassword,
      confirmNewPassword: newPassword,
    },
    language,
  );
  if (validationError) {
    throw new Error(validationError);
  }

  try {
    const credential = params.makeCredential(user.email, currentPassword);
    await params.reauthenticate(user, credential);
    await params.applyUpdatePassword(user, newPassword);
  } catch (err) {
    throw new Error(mapChangePasswordError(err, params.mapGenericError, language));
  }
}

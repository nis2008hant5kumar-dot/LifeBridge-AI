import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { UserProfileSummary } from '../src/types/lifebridge.js';
import {
  detectAuthProviders,
  executeFirebasePasswordChange,
  getPasswordStrengthLevel,
  mapChangePasswordError,
  validateChangePasswordInput,
} from '../src/utils/passwordSecurity.js';

const mockUseAuth = vi.fn();

vi.mock('../src/context/AuthContext.js', () => ({
  useAuth: () => mockUseAuth(),
}));

const { ProfileView } = await import('../src/components/ProfileView.js');

function buildProfile(overrides: Partial<UserProfileSummary> = {}): UserProfileSummary {
  return {
    uid: 'user-123',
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

describe('detectAuthProviders', () => {
  it('identifies email/password only users', () => {
    const result = detectAuthProviders([{ providerId: 'password' }]);
    expect(result).toEqual({
      linkedProviders: ['password'],
      hasPasswordProvider: true,
      hasGoogleProvider: false,
      isGoogleOnly: false,
      primaryProvider: 'password',
    });
  });

  it('identifies Google-only users', () => {
    const result = detectAuthProviders([{ providerId: 'google.com' }]);
    expect(result).toEqual({
      linkedProviders: ['google.com'],
      hasPasswordProvider: false,
      hasGoogleProvider: true,
      isGoogleOnly: true,
      primaryProvider: 'google.com',
    });
  });

  it('identifies accounts with both Google and email/password providers even if google.com is first', () => {
    const result = detectAuthProviders([
      { providerId: 'google.com' },
      { providerId: 'password' },
      { providerId: 'google.com' },
    ]);
    expect(result).toEqual({
      linkedProviders: ['google.com', 'password'],
      hasPasswordProvider: true,
      hasGoogleProvider: true,
      isGoogleOnly: false,
      primaryProvider: 'password',
    });
  });

  it('handles empty or null providerData safely', () => {
    expect(detectAuthProviders(null).hasPasswordProvider).toBe(false);
    expect(detectAuthProviders([]).linkedProviders).toEqual([]);
  });
});

describe('validateChangePasswordInput and password strength', () => {
  it('requires current password, strong new password, difference from current, and confirmation match', () => {
    expect(
      validateChangePasswordInput({
        currentPassword: '',
        newPassword: 'NewPassword1',
        confirmNewPassword: 'NewPassword1',
      }),
    ).toBe('Enter your current password to verify your identity.');

    expect(
      validateChangePasswordInput({
        currentPassword: 'OldPassword1',
        newPassword: 'short',
        confirmNewPassword: 'short',
      }),
    ).toBe('New password must be at least 8 characters long.');

    expect(
      validateChangePasswordInput({
        currentPassword: 'OldPassword1',
        newPassword: 'alllowercase1',
        confirmNewPassword: 'alllowercase1',
      }),
    ).toBe('New password must include uppercase, lowercase, and at least one number.');

    expect(
      validateChangePasswordInput({
        currentPassword: 'OldPassword1',
        newPassword: 'OldPassword1',
        confirmNewPassword: 'OldPassword1',
      }),
    ).toBe('New password must be different from your current password.');

    expect(
      validateChangePasswordInput({
        currentPassword: 'OldPassword1',
        newPassword: 'NewPassword1',
        confirmNewPassword: 'DifferentPassword1',
      }),
    ).toBe('New passwords do not match.');

    expect(
      validateChangePasswordInput({
        currentPassword: 'OldPassword1',
        newPassword: 'NewPassword1',
        confirmNewPassword: 'NewPassword1',
      }),
    ).toBeNull();
  });

  it('scores password strength levels accurately', () => {
    expect(getPasswordStrengthLevel('')).toBe('empty');
    expect(getPasswordStrengthLevel('abc')).toBe('weak');
    expect(getPasswordStrengthLevel('Abcdef12')).toBe('fair');
    expect(getPasswordStrengthLevel('StrongPass12!')).toBe('strong');
  });
});

describe('executeFirebasePasswordChange', () => {
  it('reauthenticates first and then updates password for email/password accounts', async () => {
    const callOrder: string[] = [];
    const makeCredential = vi.fn((email: string, pw: string) => {
      callOrder.push('credential');
      return { email, pw };
    });
    const reauthenticate = vi.fn(async () => {
      callOrder.push('reauth');
    });
    const applyUpdatePassword = vi.fn(async () => {
      callOrder.push('update');
    });

    await executeFirebasePasswordChange({
      user: {
        email: 'citizen@example.com',
        providerData: [{ providerId: 'password' }],
      },
      currentPassword: 'OldPassword1',
      newPassword: 'NewPassword2',
      makeCredential,
      reauthenticate,
      applyUpdatePassword,
      mapGenericError: () => 'Generic error',
    });

    expect(callOrder).toEqual(['credential', 'reauth', 'update']);
    expect(makeCredential).toHaveBeenCalledWith('citizen@example.com', 'OldPassword1');
    expect(applyUpdatePassword).toHaveBeenCalledWith(expect.anything(), 'NewPassword2');
  });

  it('allows changing password for multi-provider accounts that include password', async () => {
    const reauthenticate = vi.fn(async () => undefined);
    const applyUpdatePassword = vi.fn(async () => undefined);

    await executeFirebasePasswordChange({
      user: {
        email: 'multi@example.com',
        providerData: [{ providerId: 'google.com' }, { providerId: 'password' }],
      },
      currentPassword: 'CurrentPass1',
      newPassword: 'UpdatedPass2',
      makeCredential: (email, password) => ({ email, password }),
      reauthenticate,
      applyUpdatePassword,
      mapGenericError: () => 'Generic error',
    });

    expect(reauthenticate).toHaveBeenCalledTimes(1);
    expect(applyUpdatePassword).toHaveBeenCalledTimes(1);
  });

  it('blocks Google-only users from calling reauthenticate or updatePassword', async () => {
    const reauthenticate = vi.fn(async () => undefined);
    const applyUpdatePassword = vi.fn(async () => undefined);

    await expect(
      executeFirebasePasswordChange({
        user: {
          email: 'googleuser@gmail.com',
          providerData: [{ providerId: 'google.com' }],
        },
        currentPassword: 'AnyPassword1',
        newPassword: 'NewPassword2',
        makeCredential: (email, password) => ({ email, password }),
        reauthenticate,
        applyUpdatePassword,
        mapGenericError: () => 'Generic error',
      }),
    ).rejects.toThrow(
      'Your account uses Google Sign-In. Your password is managed by Google, so you can change it in your Google Account settings.',
    );

    expect(reauthenticate).not.toHaveBeenCalled();
    expect(applyUpdatePassword).not.toHaveBeenCalled();
  });

  it('surfaces clear error for incorrect current password and skips updatePassword', async () => {
    const applyUpdatePassword = vi.fn(async () => undefined);

    await expect(
      executeFirebasePasswordChange({
        user: {
          email: 'citizen@example.com',
          providerData: [{ providerId: 'password' }],
        },
        currentPassword: 'WrongPassword1',
        newPassword: 'NewPassword2',
        makeCredential: (email, password) => ({ email, password }),
        reauthenticate: async () => {
          throw { code: 'auth/wrong-password' };
        },
        applyUpdatePassword,
        mapGenericError: () => 'Generic error',
      }),
    ).rejects.toThrow('Your current password is incorrect. Please check it and try again.');

    expect(applyUpdatePassword).not.toHaveBeenCalled();
  });

  it('handles invalid-credential, weak-password, requires-recent-login, and network errors cleanly', async () => {
    expect(mapChangePasswordError({ code: 'auth/invalid-credential' }, () => 'fallback')).toBe(
      'Your current password is incorrect. Please check it and try again.',
    );
    expect(mapChangePasswordError({ code: 'auth/weak-password' }, () => 'fallback')).toContain(
      'at least 8 characters',
    );
    expect(mapChangePasswordError({ code: 'auth/requires-recent-login' }, () => 'fallback')).toContain(
      'sign out and sign in again',
    );
    expect(mapChangePasswordError({ code: 'auth/network-request-failed' }, () => 'fallback')).toContain(
      'Network error',
    );

    await expect(
      executeFirebasePasswordChange({
        user: {
          email: 'citizen@example.com',
          providerData: [{ providerId: 'password' }],
        },
        currentPassword: 'CurrentPass1',
        newPassword: 'UpdatedPass2',
        makeCredential: (email, password) => ({ email, password }),
        reauthenticate: async () => undefined,
        applyUpdatePassword: async () => {
          throw { code: 'auth/requires-recent-login' };
        },
        mapGenericError: () => 'Generic error',
      }),
    ).rejects.toThrow(
      'For your security, please sign out and sign in again before changing your password.',
    );
  });
});

describe('ProfileView Change Password rendering', () => {
  beforeEach(() => {
    mockUseAuth.mockReset();
  });

  it('renders Google Sign-In guidance and Manage Google Account link without password fields for Google-only users', () => {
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

    const html = renderToStaticMarkup(
      createElement(ProfileView, {
        language: 'en',
        focusSection: 'password',
        onAccountDeleted: vi.fn(),
      }),
    );

    expect(html).toContain(
      'Your account uses Google Sign-In. Your password is managed by Google, so you can change it in your Google Account settings.',
    );
    expect(html).toContain('Manage Google Account');
    expect(html).toContain('href="https://myaccount.google.com/security"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).not.toContain('id="current-pw"');
    expect(html).not.toContain('id="new-pw"');
    expect(html).not.toContain('id="confirm-new-pw"');
  });

  it('renders collapsible Change Password trigger for email/password users and expands when focused', () => {
    mockUseAuth.mockReturnValue({
      profile: buildProfile(),
      updateDisplayName: vi.fn(),
      changePassword: vi.fn(),
      deleteAccount: vi.fn(),
    });

    const collapsedHtml = renderToStaticMarkup(
      createElement(ProfileView, {
        language: 'en',
        focusSection: 'profile',
        onAccountDeleted: vi.fn(),
      }),
    );
    expect(collapsedHtml).toContain('aria-expanded="false"');
    expect(collapsedHtml).not.toContain('id="current-pw"');

    const expandedHtml = renderToStaticMarkup(
      createElement(ProfileView, {
        language: 'en',
        focusSection: 'password',
        onAccountDeleted: vi.fn(),
      }),
    );
    expect(expandedHtml).toContain('aria-expanded="true"');
    expect(expandedHtml).toContain('id="current-pw"');
    expect(expandedHtml).toContain('id="new-pw"');
    expect(expandedHtml).toContain('id="confirm-new-pw"');
    expect(expandedHtml).toContain('Show current password');
    expect(expandedHtml).toContain('Show new password');
    expect(expandedHtml).toContain('Show confirm password');
    expect(expandedHtml).toContain('Update Password');
  });

  it('supports accounts linked with both Google and email/password providers', () => {
    mockUseAuth.mockReturnValue({
      profile: buildProfile({
        authProvider: 'password',
        linkedProviders: ['google.com', 'password'],
        hasPasswordProvider: true,
        hasGoogleProvider: true,
      }),
      updateDisplayName: vi.fn(),
      changePassword: vi.fn(),
      deleteAccount: vi.fn(),
    });

    const html = renderToStaticMarkup(
      createElement(ProfileView, {
        language: 'en',
        focusSection: 'password',
        onAccountDeleted: vi.fn(),
      }),
    );

    expect(html).toContain('Google Sign-In');
    expect(html).toContain('Email &amp; Password');
    expect(html).toContain('Google Sign-In is also linked to your account.');
    expect(html).toContain('id="current-pw"');
    expect(html).toContain('Manage Google Account');
  });
});

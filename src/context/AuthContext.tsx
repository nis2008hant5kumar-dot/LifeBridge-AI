import {
  EmailAuthProvider,
  applyActionCode,
  confirmPasswordReset,
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile,
  verifyPasswordResetCode,
  type User,
} from 'firebase/auth';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  ensureAuthPersistence,
  firebaseAuth,
  googleProvider,
  isFirebaseConfigured,
  mapFirebaseAuthError,
} from '../lib/firebase';
import {
  deleteAllUserDataFromFirestore,
  ensureUserProfileDoc,
  fetchUserProfileDoc,
  updateUserProfileDoc,
} from '../lib/firestoreProfile';
import type { SupportedLanguage, UserProfileSummary } from '../types/lifebridge';
import {
  deleteAccountOnServer,
  fetchAccountSession,
  setAuthTokenProvider,
  updateAccountProfileOnServer,
} from '../utils/apiClient';

interface AuthContextValue {
  user: User | null;
  profile: UserProfileSummary | null;
  authReady: boolean;
  isConfigured: boolean;
  isAuthenticated: boolean;
  isEmailVerified: boolean;
  loginWithEmail: (email: string, password: string) => Promise<User>;
  signupWithEmail: (
    displayName: string,
    email: string,
    password: string,
    preferredLanguage: SupportedLanguage,
  ) => Promise<User>;
  loginWithGoogle: (preferredLanguage: SupportedLanguage) => Promise<User>;
  logout: () => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshVerificationStatus: () => Promise<boolean>;
  requestPasswordReset: (email: string) => Promise<void>;
  checkResetCode: (oobCode: string) => Promise<string>;
  completePasswordReset: (oobCode: string, newPassword: string) => Promise<void>;
  completeEmailVerificationCode: (oobCode: string) => Promise<void>;
  updateDisplayName: (displayName: string, preferredLanguage: SupportedLanguage) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  deleteAccount: (currentPassword?: string) => Promise<void>;
  getFreshIdToken: (forceRefresh?: boolean) => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function toProfileSummary(user: User, overrideName?: string | null): UserProfileSummary {
  const providerData = user.providerData[0]?.providerId;
  const authProvider: 'password' | 'google.com' =
    providerData === 'google.com' ? 'google.com' : 'password';

  return {
    uid: user.uid,
    email: user.email || '',
    displayName:
      (overrideName && overrideName.trim()) ||
      user.displayName?.trim() ||
      user.email?.split('@')[0] ||
      'LifeBridge User',
    emailVerified: user.emailVerified,
    authProvider,
    photoURL: user.photoURL || null,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfileSummary | null>(null);
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured || !firebaseAuth);

  const getFreshIdToken = useCallback(async (forceRefresh = false): Promise<string | null> => {
    const active = firebaseAuth?.currentUser;
    if (!active) return null;
    try {
      return await active.getIdToken(forceRefresh);
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    setAuthTokenProvider(getFreshIdToken);
    return () => setAuthTokenProvider(null);
  }, [getFreshIdToken]);

  useEffect(() => {
    if (!isFirebaseConfigured || !firebaseAuth) {
      setAuthReady(true);
      return;
    }

    let unsubscribed = false;
    let stopAuthListener: (() => void) | undefined;

    ensureAuthPersistence().finally(() => {
      if (unsubscribed || !firebaseAuth) return;
      stopAuthListener = onAuthStateChanged(firebaseAuth, async (nextUser) => {
        if (unsubscribed) return;
        setUser(nextUser);
        if (nextUser) {
          setProfile(toProfileSummary(nextUser));
          // Hydrate minimal profile in background without blocking authReady
          const providerId =
            nextUser.providerData[0]?.providerId === 'google.com' ? 'google.com' : 'password';
          if (nextUser.emailVerified) {
            void ensureUserProfileDoc({
              uid: nextUser.uid,
              displayName:
                nextUser.displayName?.trim() || nextUser.email?.split('@')[0] || 'LifeBridge User',
              email: nextUser.email || '',
              preferredLanguage: 'en',
              authProvider: providerId,
              emailVerified: nextUser.emailVerified,
            });
            void fetchUserProfileDoc(nextUser.uid).then((docProfile) => {
              if (!unsubscribed && docProfile) {
                setProfile((prev) =>
                  prev && prev.uid === nextUser.uid
                    ? { ...prev, displayName: docProfile.displayName || prev.displayName }
                    : prev,
                );
              }
            });
            void fetchAccountSession().catch(() => {
              // Non-blocking backend session sync
            });
          }
        } else {
          setProfile(null);
        }
        setAuthReady(true);
      });
    });

    return () => {
      unsubscribed = true;
      stopAuthListener?.();
    };
  }, []);

  const loginWithEmail = useCallback(async (email: string, password: string): Promise<User> => {
    if (!firebaseAuth) {
      throw new Error('Firebase Authentication is not configured.');
    }
    try {
      await ensureAuthPersistence();
      const cred = await signInWithEmailAndPassword(firebaseAuth, email.trim(), password);
      setUser(cred.user);
      setProfile(toProfileSummary(cred.user));
      return cred.user;
    } catch (err) {
      throw new Error(mapFirebaseAuthError(err));
    }
  }, []);

  const signupWithEmail = useCallback(
    async (
      displayName: string,
      email: string,
      password: string,
      preferredLanguage: SupportedLanguage,
    ): Promise<User> => {
      if (!firebaseAuth) {
        throw new Error('Firebase Authentication is not configured.');
      }
      try {
        await ensureAuthPersistence();
        const cred = await createUserWithEmailAndPassword(firebaseAuth, email.trim(), password);
        const cleanName = displayName.trim();
        if (cleanName) {
          await updateProfile(cred.user, { displayName: cleanName });
        }
        await sendEmailVerification(cred.user);
        setUser(cred.user);
        setProfile(toProfileSummary(cred.user, cleanName));
        if (cred.user.emailVerified) {
          await ensureUserProfileDoc({
            uid: cred.user.uid,
            displayName: cleanName || 'LifeBridge User',
            email: cred.user.email || email.trim(),
            preferredLanguage,
            authProvider: 'password',
            emailVerified: true,
          });
        }
        return cred.user;
      } catch (err) {
        throw new Error(mapFirebaseAuthError(err));
      }
    },
    [],
  );

  const loginWithGoogle = useCallback(
    async (preferredLanguage: SupportedLanguage): Promise<User> => {
      if (!firebaseAuth) {
        throw new Error('Firebase Authentication is not configured.');
      }
      try {
        await ensureAuthPersistence();
        const cred = await signInWithPopup(firebaseAuth, googleProvider);
        setUser(cred.user);
        setProfile(toProfileSummary(cred.user));
        await ensureUserProfileDoc({
          uid: cred.user.uid,
          displayName:
            cred.user.displayName?.trim() || cred.user.email?.split('@')[0] || 'LifeBridge User',
          email: cred.user.email || '',
          preferredLanguage,
          authProvider: 'google.com',
          emailVerified: cred.user.emailVerified,
        });
        return cred.user;
      } catch (err) {
        throw new Error(mapFirebaseAuthError(err));
      }
    },
    [],
  );

  const logout = useCallback(async (): Promise<void> => {
    if (!firebaseAuth) return;
    await signOut(firebaseAuth);
    setUser(null);
    setProfile(null);
  }, []);

  const resendVerificationEmail = useCallback(async (): Promise<void> => {
    const active = firebaseAuth?.currentUser;
    if (!active) {
      throw new Error('Please sign in first to request a verification email.');
    }
    try {
      await sendEmailVerification(active);
    } catch (err) {
      throw new Error(mapFirebaseAuthError(err));
    }
  }, []);

  const refreshVerificationStatus = useCallback(async (): Promise<boolean> => {
    const active = firebaseAuth?.currentUser;
    if (!active) return false;
    try {
      await reload(active);
      await active.getIdToken(true);
      setUser(active);
      setProfile(toProfileSummary(active));
      if (active.emailVerified) {
        const providerId =
          active.providerData[0]?.providerId === 'google.com' ? 'google.com' : 'password';
        await ensureUserProfileDoc({
          uid: active.uid,
          displayName:
            active.displayName?.trim() || active.email?.split('@')[0] || 'LifeBridge User',
          email: active.email || '',
          preferredLanguage: 'en',
          authProvider: providerId,
          emailVerified: true,
        });
      }
      return active.emailVerified;
    } catch (err) {
      throw new Error(mapFirebaseAuthError(err));
    }
  }, []);

  const requestPasswordReset = useCallback(async (email: string): Promise<void> => {
    if (!firebaseAuth) {
      throw new Error('Firebase Authentication is not configured.');
    }
    try {
      await sendPasswordResetEmail(firebaseAuth, email.trim());
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      // Avoid enumerating whether an email exists in the system
      if (code === 'auth/user-not-found') {
        return;
      }
      throw new Error(mapFirebaseAuthError(err));
    }
  }, []);

  const checkResetCode = useCallback(async (oobCode: string): Promise<string> => {
    if (!firebaseAuth) {
      throw new Error('Firebase Authentication is not configured.');
    }
    try {
      return await verifyPasswordResetCode(firebaseAuth, oobCode);
    } catch (err) {
      throw new Error(mapFirebaseAuthError(err));
    }
  }, []);

  const completePasswordReset = useCallback(
    async (oobCode: string, newPassword: string): Promise<void> => {
      if (!firebaseAuth) {
        throw new Error('Firebase Authentication is not configured.');
      }
      try {
        await confirmPasswordReset(firebaseAuth, oobCode, newPassword);
      } catch (err) {
        throw new Error(mapFirebaseAuthError(err));
      }
    },
    [],
  );

  const completeEmailVerificationCode = useCallback(async (oobCode: string): Promise<void> => {
    if (!firebaseAuth) {
      throw new Error('Firebase Authentication is not configured.');
    }
    try {
      await applyActionCode(firebaseAuth, oobCode);
      if (firebaseAuth.currentUser) {
        await reload(firebaseAuth.currentUser);
        await firebaseAuth.currentUser.getIdToken(true);
        setUser(firebaseAuth.currentUser);
        setProfile(toProfileSummary(firebaseAuth.currentUser));
      }
    } catch (err) {
      throw new Error(mapFirebaseAuthError(err));
    }
  }, []);

  const updateDisplayName = useCallback(
    async (displayName: string, preferredLanguage: SupportedLanguage): Promise<void> => {
      const active = firebaseAuth?.currentUser;
      if (!active) {
        throw new Error('You must be signed in to update your profile.');
      }
      const cleanName = displayName.trim();
      if (!cleanName) {
        throw new Error('Display name cannot be empty.');
      }
      try {
        await updateProfile(active, { displayName: cleanName });
        await active.getIdToken(true);
        setUser(active);
        setProfile(toProfileSummary(active, cleanName));
        await updateUserProfileDoc({
          uid: active.uid,
          displayName: cleanName,
          email: active.email || '',
          preferredLanguage,
        });
        await updateAccountProfileOnServer({
          displayName: cleanName,
          preferredLanguage,
        }).catch(() => {
          // Server profile sync is best-effort alongside Firebase Auth + Firestore
        });
      } catch (err) {
        throw new Error(mapFirebaseAuthError(err));
      }
    },
    [],
  );

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string): Promise<void> => {
      const active = firebaseAuth?.currentUser;
      if (!active || !active.email) {
        throw new Error('You must be signed in with an email account to change your password.');
      }
      try {
        const credential = EmailAuthProvider.credential(active.email, currentPassword);
        await reauthenticateWithCredential(active, credential);
        await updatePassword(active, newPassword);
      } catch (err) {
        throw new Error(mapFirebaseAuthError(err));
      }
    },
    [],
  );

  const deleteAccount = useCallback(async (currentPassword?: string): Promise<void> => {
    const active = firebaseAuth?.currentUser;
    if (!active) {
      throw new Error('You must be signed in to delete your account.');
    }

    const isGoogleOnly =
      active.providerData.length > 0 &&
      active.providerData.every((p) => p.providerId === 'google.com');

    try {
      if (isGoogleOnly) {
        await reauthenticateWithPopup(active, googleProvider);
      } else {
        if (!currentPassword || !active.email) {
          throw new Error('Please enter your current password to confirm account deletion.');
        }
        const credential = EmailAuthProvider.credential(active.email, currentPassword);
        await reauthenticateWithCredential(active, credential);
      }

      // Refresh token after re-authentication so backend recent-login check succeeds
      await active.getIdToken(true);
      await deleteAccountOnServer().catch(() => {
        // Continue client Firestore & Auth cleanup even if server IAM is absent
      });
      await deleteAllUserDataFromFirestore(active.uid);
      await deleteUser(active);
      setUser(null);
      setProfile(null);
    } catch (err) {
      if (err instanceof Error && !('code' in err)) {
        throw err;
      }
      throw new Error(mapFirebaseAuthError(err));
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      authReady,
      isConfigured: isFirebaseConfigured,
      isAuthenticated: Boolean(user),
      isEmailVerified: Boolean(user?.emailVerified),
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
      updateDisplayName,
      changePassword,
      deleteAccount,
      getFreshIdToken,
    }),
    [
      user,
      profile,
      authReady,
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
      updateDisplayName,
      changePassword,
      deleteAccount,
      getFreshIdToken,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return ctx;
}

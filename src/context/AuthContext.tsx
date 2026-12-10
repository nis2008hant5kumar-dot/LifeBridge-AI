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
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { getTranslation } from '../i18n/translations';
import { useLanguage } from './LanguageContext';
import {
  ensureAuthPersistence,
  getFirebaseAuth,
  getMissingEnvKeys,
  googleProvider,
  initializeFirebaseWithConfig,
  isFirebaseReady,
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
  fetchPublicFirebaseConfig,
  setAuthTokenProvider,
  updateAccountProfileOnServer,
} from '../utils/apiClient';
import {
  detectAuthProviders,
  executeFirebasePasswordChange,
} from '../utils/passwordSecurity';

interface AuthContextValue {
  user: User | null;
  profile: UserProfileSummary | null;
  authReady: boolean;
  isConfigured: boolean;
  missingEnvKeys: string[];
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
  const detected = detectAuthProviders(user.providerData);

  return {
    uid: user.uid,
    email: user.email || '',
    displayName:
      (overrideName && overrideName.trim()) ||
      user.displayName?.trim() ||
      user.email?.split('@')[0] ||
      'LifeBridge User',
    emailVerified: user.emailVerified,
    authProvider: detected.primaryProvider,
    linkedProviders: detected.linkedProviders,
    hasPasswordProvider: detected.hasPasswordProvider,
    hasGoogleProvider: detected.hasGoogleProvider,
    photoURL: user.photoURL || null,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const { language } = useLanguage();
  const languageRef = useRef<SupportedLanguage>(language);
  languageRef.current = language;

  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfileSummary | null>(null);
  const [isConfigured, setIsConfigured] = useState<boolean>(() => isFirebaseReady());
  const [missingEnvKeys, setMissingEnvKeys] = useState<string[]>(() => getMissingEnvKeys());
  const [authReady, setAuthReady] = useState<boolean>(false);

  const getFreshIdToken = useCallback(async (forceRefresh = false): Promise<string | null> => {
    const active = getFirebaseAuth()?.currentUser;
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
    let unsubscribed = false;
    let stopAuthListener: (() => void) | undefined;

    async function bootstrapAuth(): Promise<void> {
      if (!isFirebaseReady()) {
        try {
          const runtime = await fetchPublicFirebaseConfig();
          if (unsubscribed) return;
          if (runtime.configured) {
            initializeFirebaseWithConfig(runtime.config);
          }
          setIsConfigured(isFirebaseReady());
          setMissingEnvKeys(
            isFirebaseReady() ? [] : runtime.missingKeys || getMissingEnvKeys(),
          );
        } catch {
          if (!unsubscribed) {
            setIsConfigured(isFirebaseReady());
            setMissingEnvKeys(getMissingEnvKeys());
          }
        }
      } else {
        setIsConfigured(true);
        setMissingEnvKeys([]);
      }

      const auth = getFirebaseAuth();
      if (!isFirebaseReady() || !auth) {
        if (!unsubscribed) {
          setAuthReady(true);
        }
        return;
      }

      await ensureAuthPersistence();
      if (unsubscribed) return;

      stopAuthListener = onAuthStateChanged(auth, async (nextUser) => {
        if (unsubscribed) return;
        setUser(nextUser);
        if (nextUser) {
          setProfile(toProfileSummary(nextUser));
          const providerId = detectAuthProviders(nextUser.providerData).primaryProvider;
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
    }

    void bootstrapAuth();

    return () => {
      unsubscribed = true;
      stopAuthListener?.();
    };
  }, []);

  const loginWithEmail = useCallback(async (email: string, password: string): Promise<User> => {
    const auth = getFirebaseAuth();
    if (!auth) {
      throw new Error(getTranslation(languageRef.current).authErrors.notConfigured);
    }
    try {
      await ensureAuthPersistence();
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      setUser(cred.user);
      setProfile(toProfileSummary(cred.user));
      return cred.user;
    } catch (err) {
      throw new Error(mapFirebaseAuthError(err, languageRef.current));
    }
  }, []);

  const signupWithEmail = useCallback(
    async (
      displayName: string,
      email: string,
      password: string,
      preferredLanguage: SupportedLanguage,
    ): Promise<User> => {
      const auth = getFirebaseAuth();
      if (!auth) {
        throw new Error(getTranslation(languageRef.current).authErrors.notConfigured);
      }
      try {
        await ensureAuthPersistence();
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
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
        throw new Error(mapFirebaseAuthError(err, languageRef.current));
      }
    },
    [],
  );

  const loginWithGoogle = useCallback(
    async (preferredLanguage: SupportedLanguage): Promise<User> => {
      const auth = getFirebaseAuth();
      if (!auth) {
        throw new Error(getTranslation(languageRef.current).authErrors.notConfigured);
      }
      try {
        await ensureAuthPersistence();
        const cred = await signInWithPopup(auth, googleProvider);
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
        throw new Error(mapFirebaseAuthError(err, languageRef.current));
      }
    },
    [],
  );

  const logout = useCallback(async (): Promise<void> => {
    const auth = getFirebaseAuth();
    if (!auth) return;
    await signOut(auth);
    setUser(null);
    setProfile(null);
  }, []);

  const resendVerificationEmail = useCallback(async (): Promise<void> => {
    const active = getFirebaseAuth()?.currentUser;
    if (!active) {
      throw new Error(getTranslation(languageRef.current).authErrors.mustSignInResend);
    }
    try {
      await sendEmailVerification(active);
    } catch (err) {
      throw new Error(mapFirebaseAuthError(err, languageRef.current));
    }
  }, []);

  const refreshVerificationStatus = useCallback(async (): Promise<boolean> => {
    const active = getFirebaseAuth()?.currentUser;
    if (!active) return false;
    try {
      await reload(active);
      await active.getIdToken(true);
      setUser(active);
      setProfile(toProfileSummary(active));
      if (active.emailVerified) {
        const providerId = detectAuthProviders(active.providerData).primaryProvider;
        await ensureUserProfileDoc({
          uid: active.uid,
          displayName:
            active.displayName?.trim() || active.email?.split('@')[0] || 'LifeBridge User',
          email: active.email || '',
          preferredLanguage: languageRef.current,
          authProvider: providerId,
          emailVerified: true,
        });
      }
      return active.emailVerified;
    } catch (err) {
      throw new Error(mapFirebaseAuthError(err, languageRef.current));
    }
  }, []);

  const requestPasswordReset = useCallback(async (email: string): Promise<void> => {
    const auth = getFirebaseAuth();
    if (!auth) {
      throw new Error(getTranslation(languageRef.current).authErrors.notConfigured);
    }
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/user-not-found') {
        return;
      }
      throw new Error(mapFirebaseAuthError(err, languageRef.current));
    }
  }, []);

  const checkResetCode = useCallback(async (oobCode: string): Promise<string> => {
    const auth = getFirebaseAuth();
    if (!auth) {
      throw new Error(getTranslation(languageRef.current).authErrors.notConfigured);
    }
    try {
      return await verifyPasswordResetCode(auth, oobCode);
    } catch (err) {
      throw new Error(mapFirebaseAuthError(err, languageRef.current));
    }
  }, []);

  const completePasswordReset = useCallback(
    async (oobCode: string, newPassword: string): Promise<void> => {
      const auth = getFirebaseAuth();
      if (!auth) {
        throw new Error(getTranslation(languageRef.current).authErrors.notConfigured);
      }
      try {
        await confirmPasswordReset(auth, oobCode, newPassword);
      } catch (err) {
        throw new Error(mapFirebaseAuthError(err, languageRef.current));
      }
    },
    [],
  );

  const completeEmailVerificationCode = useCallback(async (oobCode: string): Promise<void> => {
    const auth = getFirebaseAuth();
    if (!auth) {
      throw new Error(getTranslation(languageRef.current).authErrors.notConfigured);
    }
    try {
      await applyActionCode(auth, oobCode);
      if (auth.currentUser) {
        await reload(auth.currentUser);
        await auth.currentUser.getIdToken(true);
        setUser(auth.currentUser);
        setProfile(toProfileSummary(auth.currentUser));
      }
    } catch (err) {
      throw new Error(mapFirebaseAuthError(err, languageRef.current));
    }
  }, []);

  const updateDisplayName = useCallback(
    async (displayName: string, preferredLanguage: SupportedLanguage): Promise<void> => {
      const active = getFirebaseAuth()?.currentUser;
      const msgs = getTranslation(languageRef.current).authErrors;
      if (!active) {
        throw new Error(msgs.mustSignInUpdateProfile);
      }
      const cleanName = displayName.trim();
      if (!cleanName) {
        throw new Error(msgs.displayNameEmpty);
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
        throw new Error(mapFirebaseAuthError(err, languageRef.current));
      }
    },
    [],
  );

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string): Promise<void> => {
      const active = getFirebaseAuth()?.currentUser;
      const currentLang = languageRef.current;
      await executeFirebasePasswordChange({
        user: active,
        currentPassword,
        newPassword,
        language: currentLang,
        makeCredential: (email, password) => EmailAuthProvider.credential(email, password),
        reauthenticate: (targetUser, credential) =>
          reauthenticateWithCredential(targetUser, credential),
        applyUpdatePassword: (targetUser, nextPassword) => updatePassword(targetUser, nextPassword),
        mapGenericError: (err) => mapFirebaseAuthError(err, currentLang),
      });
    },
    [],
  );

  const deleteAccount = useCallback(async (currentPassword?: string): Promise<void> => {
    const active = getFirebaseAuth()?.currentUser;
    const msgs = getTranslation(languageRef.current).authErrors;
    if (!active) {
      throw new Error(msgs.mustSignInDelete);
    }

    const { isGoogleOnly } = detectAuthProviders(active.providerData);

    try {
      if (isGoogleOnly) {
        await reauthenticateWithPopup(active, googleProvider);
      } else {
        if (!currentPassword || !active.email) {
          throw new Error(msgs.deleteConfirmPasswordRequired);
        }
        const credential = EmailAuthProvider.credential(active.email, currentPassword);
        await reauthenticateWithCredential(active, credential);
      }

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
      throw new Error(mapFirebaseAuthError(err, languageRef.current));
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      authReady,
      isConfigured,
      missingEnvKeys,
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
      isConfigured,
      missingEnvKeys,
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

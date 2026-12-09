import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import type { SavedReportEntry, SupportedLanguage } from '../types/lifebridge';
import { getFirestoreDb } from './firebase';

export interface FirestoreUserProfile {
  uid: string;
  displayName: string;
  email: string;
  preferredLanguage: SupportedLanguage;
  authProvider: 'password' | 'google.com';
}

export async function ensureUserProfileDoc(params: {
  uid: string;
  displayName: string;
  email: string;
  preferredLanguage: SupportedLanguage;
  authProvider: 'password' | 'google.com';
  emailVerified: boolean;
}): Promise<void> {
  const firestoreDb = getFirestoreDb();
  if (!firestoreDb || !params.emailVerified) return;

  try {
    const ref = doc(firestoreDb, 'users', params.uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: params.uid,
        displayName: params.displayName.slice(0, 100) || 'LifeBridge User',
        email: params.email.slice(0, 254),
        preferredLanguage: params.preferredLanguage,
        authProvider: params.authProvider,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch {
    // Graceful no-op if Firestore database or rules are not enabled yet in user's Firebase project
  }
}

export async function fetchUserProfileDoc(uid: string): Promise<FirestoreUserProfile | null> {
  const firestoreDb = getFirestoreDb();
  if (!firestoreDb) return null;
  try {
    const snap = await getDoc(doc(firestoreDb, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      uid,
      displayName: typeof data.displayName === 'string' ? data.displayName : 'LifeBridge User',
      email: typeof data.email === 'string' ? data.email : '',
      preferredLanguage: data.preferredLanguage === 'hi' ? 'hi' : 'en',
      authProvider: data.authProvider === 'google.com' ? 'google.com' : 'password',
    };
  } catch {
    return null;
  }
}

export async function updateUserProfileDoc(params: {
  uid: string;
  displayName: string;
  email: string;
  preferredLanguage: SupportedLanguage;
}): Promise<void> {
  const firestoreDb = getFirestoreDb();
  if (!firestoreDb) return;
  try {
    const ref = doc(firestoreDb, 'users', params.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        displayName: params.displayName.slice(0, 100),
        email: params.email.slice(0, 254),
        preferredLanguage: params.preferredLanguage,
        updatedAt: serverTimestamp(),
      });
    }
  } catch {
    // Graceful no-op when Firestore is unprovisioned
  }
}

export async function saveReportToFirestore(uid: string, entry: SavedReportEntry): Promise<void> {
  const firestoreDb = getFirestoreDb();
  if (!firestoreDb) return;
  try {
    const reportRef = doc(firestoreDb, 'users', uid, 'savedReports', entry.id);
    await setDoc(reportRef, {
      id: entry.id,
      ownerUid: uid,
      title: entry.report.analysis.reportTitle.slice(0, 240),
      category: entry.report.analysis.category,
      language: entry.report.language,
      overallConfidence: entry.report.analysis.overallConfidence,
      reportPayload: entry.report,
      savedAt: serverTimestamp(),
    });
  } catch {
    // Graceful fallback when Firestore isn't provisioned yet
  }
}

export async function loadReportsFromFirestore(uid: string): Promise<SavedReportEntry[]> {
  const firestoreDb = getFirestoreDb();
  if (!firestoreDb) return [];
  try {
    const q = query(
      collection(firestoreDb, 'users', uid, 'savedReports'),
      orderBy('savedAt', 'desc'),
      limit(25),
    );
    const snap = await getDocs(q);
    const items: SavedReportEntry[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data();
      if (data?.reportPayload && typeof data.id === 'string') {
        const ts = data.savedAt as { toDate?: () => Date } | undefined;
        items.push({
          id: data.id,
          savedAt: ts?.toDate ? ts.toDate().toISOString() : new Date().toISOString(),
          report: data.reportPayload,
        });
      }
    });
    return items;
  } catch {
    return [];
  }
}

export async function deleteReportFromFirestore(uid: string, reportId: string): Promise<void> {
  const firestoreDb = getFirestoreDb();
  if (!firestoreDb) return;
  try {
    await deleteDoc(doc(firestoreDb, 'users', uid, 'savedReports', reportId));
  } catch {
    // ignore
  }
}

export async function clearSavedReportsInFirestore(uid: string): Promise<void> {
  const firestoreDb = getFirestoreDb();
  if (!firestoreDb) return;
  try {
    const reportsSnap = await getDocs(
      query(collection(firestoreDb, 'users', uid, 'savedReports'), limit(50)),
    );
    if (reportsSnap.empty) return;
    const batch = writeBatch(firestoreDb);
    reportsSnap.forEach((d) => batch.delete(d.ref));
    await batch.commit();
  } catch {
    // ignore if Firestore is not configured
  }
}

export async function deleteAllUserDataFromFirestore(uid: string): Promise<void> {
  const firestoreDb = getFirestoreDb();
  if (!firestoreDb) return;
  try {
    const reportsSnap = await getDocs(
      query(collection(firestoreDb, 'users', uid, 'savedReports'), limit(50)),
    );
    const batch = writeBatch(firestoreDb);
    reportsSnap.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(firestoreDb, 'users', uid));
    await batch.commit();
  } catch {
    // ignore if Firestore is not configured
  }
}

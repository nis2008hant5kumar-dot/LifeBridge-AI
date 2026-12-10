import { Router } from 'express';
import { z } from 'zod';
import { getOptionalAdminFirestore } from '../lib/firebaseAdmin.js';
import { requireFirebaseAuth, requireVerifiedEmail } from '../middleware/auth.js';

export const accountRouter = Router();

const ProfileUpdateSchema = z
  .object({
    uid: z.string().min(1).max(128).optional(),
    userId: z.string().min(1).max(128).optional(),
    displayName: z.string().trim().min(1, 'Display name cannot be empty.').max(100),
    preferredLanguage: z.enum(['en', 'hi']).optional(),
  })
  .strict();

const SaveReportPayloadSchema = z
  .object({
    id: z
      .string()
      .min(1)
      .max(128)
      .regex(/^[a-zA-Z0-9_-]+$/),
    ownerUid: z.string().min(1).max(128).optional(),
    title: z.string().trim().min(1).max(240),
    category: z.enum([
      'emergency',
      'public_notice',
      'government_document',
      'health_information',
      'education',
      'community_issue',
      'general',
    ]),
    language: z.enum(['en', 'hi']),
    overallConfidence: z.enum(['high', 'medium', 'low']),
    reportPayload: z.record(z.string(), z.unknown()),
  })
  .strict();

const DeleteAccountBodySchema = z
  .object({
    uid: z.string().min(1).max(128).optional(),
    userId: z.string().min(1).max(128).optional(),
  })
  .strict()
  .optional();

accountRouter.get('/account/me', requireFirebaseAuth, async (req, res) => {
  const requestId = req.requestId || 'unknown';
  const authUser = req.authUser!;

  let profile: Record<string, unknown> | null = null;
  const db = await getOptionalAdminFirestore();
  if (db) {
    try {
      const snap = await db.collection('users').doc(authUser.uid).get();
      if (snap.exists) {
        const data = snap.data() || {};
        profile = {
          uid: authUser.uid,
          displayName: typeof data.displayName === 'string' ? data.displayName : authUser.name,
          email: authUser.email,
          preferredLanguage: data.preferredLanguage === 'hi' ? 'hi' : 'en',
        };
      }
    } catch {
      // Admin Firestore access may require IAM roles not present in preview; token identity remains authoritative
      profile = null;
    }
  }

  res.status(200).json({
    requestId,
    user: {
      uid: authUser.uid,
      email: authUser.email,
      emailVerified: authUser.emailVerified,
      displayName: (profile?.displayName as string | null) ?? authUser.name,
      authProvider: authUser.signInProvider,
      preferredLanguage: (profile?.preferredLanguage as 'en' | 'hi' | undefined) ?? 'en',
    },
  });
});

accountRouter.patch(
  '/account/profile',
  requireFirebaseAuth,
  requireVerifiedEmail,
  async (req, res) => {
    const requestId = req.requestId || 'unknown';
    const authUser = req.authUser!;

    const parsed = ProfileUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid profile update payload.',
        code: 'INVALID_INPUT',
        requestId,
      });
      return;
    }

    const suppliedUid = parsed.data.uid || parsed.data.userId;
    if (suppliedUid && suppliedUid !== authUser.uid) {
      res.status(403).json({
        error: 'You are not authorized to modify another user profile.',
        code: 'FORBIDDEN',
        requestId,
      });
      return;
    }

    const db = await getOptionalAdminFirestore();
    let syncedToServerStore = false;
    if (db) {
      try {
        const ref = db.collection('users').doc(authUser.uid);
        await ref.set(
          {
            uid: authUser.uid,
            displayName: parsed.data.displayName,
            email: authUser.email || '',
            preferredLanguage: parsed.data.preferredLanguage || 'en',
            authProvider: authUser.signInProvider === 'google.com' ? 'google.com' : 'password',
            updatedAt: new Date(),
          },
          { merge: true },
        );
        syncedToServerStore = true;
      } catch {
        syncedToServerStore = false;
      }
    }

    res.status(200).json({
      requestId,
      syncedToServerStore,
      profile: {
        uid: authUser.uid,
        displayName: parsed.data.displayName,
        email: authUser.email,
        preferredLanguage: parsed.data.preferredLanguage || 'en',
      },
    });
  },
);

accountRouter.delete('/account/me', requireFirebaseAuth, async (req, res) => {
  const requestId = req.requestId || 'unknown';
  const authUser = req.authUser!;

  const parsed = DeleteAccountBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Invalid account deletion request.',
      code: 'INVALID_INPUT',
      requestId,
    });
    return;
  }

  const suppliedUid = parsed.data?.uid || parsed.data?.userId;
  if (suppliedUid && suppliedUid !== authUser.uid) {
    res.status(403).json({
      error: 'You are not authorized to delete another user account.',
      code: 'FORBIDDEN',
      requestId,
    });
    return;
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  if (!authUser.authTime || nowSeconds - authUser.authTime > 300) {
    res.status(403).json({
      error: 'Recent sign-in is required before deleting your account. Please re-authenticate.',
      code: 'RECENT_LOGIN_REQUIRED',
      requestId,
    });
    return;
  }

  const db = await getOptionalAdminFirestore();
  let serverDataRemoved = false;
  if (db) {
    try {
      const userRef = db.collection('users').doc(authUser.uid);
      const reportsSnap = await userRef.collection('savedReports').limit(50).get();
      const batch = db.batch();
      reportsSnap.docs.forEach((docSnap) => batch.delete(docSnap.ref));
      batch.delete(userRef);
      await batch.commit();
      serverDataRemoved = true;
    } catch {
      serverDataRemoved = false;
    }
  }

  res.status(200).json({
    requestId,
    uid: authUser.uid,
    serverDataRemoved,
    message: 'Account deletion authorized for authenticated user.',
  });
});

accountRouter.get('/reports', requireFirebaseAuth, requireVerifiedEmail, async (req, res) => {
  const requestId = req.requestId || 'unknown';
  const authUser = req.authUser!;
  const requestedUid = typeof req.query.userId === 'string' ? req.query.userId : undefined;

  if (requestedUid && requestedUid !== authUser.uid) {
    res.status(403).json({
      error: 'You are not authorized to access another user’s reports.',
      code: 'FORBIDDEN',
      requestId,
    });
    return;
  }

  const db = await getOptionalAdminFirestore();
  if (!db) {
    res.status(200).json({ requestId, source: 'client_firestore', reports: [] });
    return;
  }

  try {
    const snap = await db
      .collection('users')
      .doc(authUser.uid)
      .collection('savedReports')
      .orderBy('savedAt', 'desc')
      .limit(25)
      .get();

    const reports = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    res.status(200).json({ requestId, source: 'server_firestore', reports });
  } catch {
    res.status(200).json({ requestId, source: 'client_firestore', reports: [] });
  }
});

accountRouter.post('/reports', requireFirebaseAuth, requireVerifiedEmail, async (req, res) => {
  const requestId = req.requestId || 'unknown';
  const authUser = req.authUser!;

  const parsed = SaveReportPayloadSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Invalid saved report payload.',
      code: 'INVALID_INPUT',
      requestId,
    });
    return;
  }

  if (parsed.data.ownerUid && parsed.data.ownerUid !== authUser.uid) {
    res.status(403).json({
      error: 'You are not authorized to save reports under another user ID.',
      code: 'FORBIDDEN',
      requestId,
    });
    return;
  }

  const db = await getOptionalAdminFirestore();
  let storedOnServer = false;
  if (db) {
    try {
      await db
        .collection('users')
        .doc(authUser.uid)
        .collection('savedReports')
        .doc(parsed.data.id)
        .set({
          id: parsed.data.id,
          ownerUid: authUser.uid,
          title: parsed.data.title,
          category: parsed.data.category,
          language: parsed.data.language,
          overallConfidence: parsed.data.overallConfidence,
          reportPayload: parsed.data.reportPayload,
          savedAt: new Date(),
        });
      storedOnServer = true;
    } catch {
      storedOnServer = false;
    }
  }

  res.status(201).json({
    requestId,
    storedOnServer,
    reportId: parsed.data.id,
    ownerUid: authUser.uid,
  });
});

accountRouter.delete(
  '/reports/:reportId',
  requireFirebaseAuth,
  requireVerifiedEmail,
  async (req, res) => {
    const requestId = req.requestId || 'unknown';
    const authUser = req.authUser!;
    const rawReportId = Array.isArray(req.params.reportId)
      ? req.params.reportId[0]
      : req.params.reportId;
    const reportId = (rawReportId || '').trim();

    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(reportId)) {
      res.status(400).json({
        error: 'Invalid report identifier.',
        code: 'INVALID_INPUT',
        requestId,
      });
      return;
    }

    const db = await getOptionalAdminFirestore();
    let deletedOnServer = false;
    if (db) {
      try {
        await db
          .collection('users')
          .doc(authUser.uid)
          .collection('savedReports')
          .doc(reportId)
          .delete();
        deletedOnServer = true;
      } catch {
        deletedOnServer = false;
      }
    }

    res.status(200).json({
      requestId,
      reportId,
      deletedOnServer,
    });
  },
);

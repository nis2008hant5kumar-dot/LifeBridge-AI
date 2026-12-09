# LifeBridge AI — From Chaos to Action

LifeBridge AI transforms unstructured real-world notices, messages, images, PDFs, and spoken transcripts into plain-language summaries, verification-checked facts, and prioritized, safety-gated action plans.

## Architecture

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4 (`src/`)
- **Authentication & User Scope**: Firebase Authentication (`Email/Password` + `Google Sign-In`, verified-email gate, password reset, re-authenticated password change & account deletion) and hardened owner-only Firestore rules (`firestore.rules`)
- **Backend**: Node.js, Express, TypeScript (`server.ts`, `server/src/`) verifying Firebase ID tokens on protected API routes (`/api/analyze`, `/api/verify`, `/api/translate`, `/api/account/*`, `/api/reports/*`) while keeping `GET /api/health` public
- **AI Engine**: Official `@google/genai` SDK (`gemini-4-hydrogen` default via `GEMINI_MODEL`)
- **Verification Engine**: Multi-stage pipeline (`server/src/services/verification.service.ts`) performing verbatim source comparison, deterministic date/contact/contradiction checks, optional Google Search grounding (`ENABLE_EXTERNAL_VERIFICATION=true`), and action eligibility gating
- **Security**: Helmet CSP headers, strict origin CORS policy, API rate limiting, memory-only Multer uploads with magic-byte verification, prompt-injection detection, and zero server-side raw document retention

## Firebase Console Setup

In [Firebase Console](https://console.firebase.google.com/) for your project:

1. **Authentication > Sign-in method**:
   - Enable **Email/Password**.
   - Enable **Google** (select a support email).
2. **Authentication > Settings > Authorized domains**:
   - Ensure `localhost` and your Firebase hosting domain are present.
   - Add your Google AI Studio preview domains (for example `ais-dev-*.run.app` / exact `ais-dev-...run.app` and `ais-pre-...run.app` hostnames) and your production Cloud Run domain (`*.run.app`).
3. **Cloud Firestore & Rules** (for user profiles and opt-in saved reports):
   - Create a Firestore database if using cloud persistence.
   - Deploy `firestore.rules` (using `firebase deploy --only firestore:rules` or copying into Firebase Console **Firestore > Rules**).

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables (never commit `.env` or `.env.local`):
   ```bash
   cp .env.example .env.local
   ```
   Fill in `GEMINI_API_KEY`, `FIREBASE_PROJECT_ID`, and `VITE_FIREBASE_*` values in `.env.local` (or AI Studio **Settings > Secrets**).
3. Start the full-stack server (Express API + Vite middleware on port 3000):
   ```bash
   npm run dev
   ```

## Build, Lint & Automated Tests

```bash
npm run lint
npm run build
npm test
```

All unit and API tests mock `@google/genai` and Firebase ID token verification so they run offline without requiring live keys.

## Google Cloud Run Deployment (Single Service)

### 1. Enable Required APIs & Billing
Ensure your Google Cloud project has billing linked, then enable:
```bash
gcloud services enable \
  run.googleapis.com \
  cloudbuild.googleapis.com \
  artifactregistry.googleapis.com \
  secretmanager.googleapis.com
```

### 2. Store `GEMINI_API_KEY` in Secret Manager
Never bake private API keys or Firebase service-account JSON keys into the Docker image:
```bash
printf "YOUR_ACTUAL_GEMINI_API_KEY" | gcloud secrets create gemini-api-key --data-file=-
```

### 3. Authentication & IAM (Application Default Credentials)
- Backend ID token verification uses `firebase-admin` `verifyIdToken()` initialized with `FIREBASE_PROJECT_ID` and requires **no service-account JSON file** and no elevated IAM roles.
- If using server-side Firestore Admin SDK calls in Cloud Run, grant the Cloud Run runtime service account `roles/datastore.user` (Application Default Credentials / ADC automatically provides credentials without JSON keyfiles).
- Grant the Cloud Run runtime service account `roles/secretmanager.secretAccessor` on the `gemini-api-key` secret.

### 4. Build & Deploy to Cloud Run
Vite bundles `VITE_FIREBASE_*` at build time, so build with your `VITE_FIREBASE_*` build arguments (or `.env.production` excluded from git) and deploy with runtime secrets/env vars:
```bash
gcloud run deploy lifebridge-ai \
  --source . \
  --region asia-southeast1 \
  --platform managed \
  --allow-unauthenticated \
  --port 8080 \
  --set-env-vars="NODE_ENV=production,GEMINI_MODEL=gemini-4-hydrogen,ENABLE_EXTERNAL_VERIFICATION=false,FIREBASE_PROJECT_ID=YOUR_FIREBASE_PROJECT_ID" \
  --set-secrets="GEMINI_API_KEY=gemini-api-key:latest"
```
After deployment, set `APP_URL` to your Cloud Run service URL:
```bash
gcloud run services update lifebridge-ai \
  --region asia-southeast1 \
  --update-env-vars="APP_URL=https://YOUR-SERVICE-URL.run.app"
```
And add your Cloud Run hostname (`YOUR-SERVICE-URL.run.app`) under Firebase Console **Authentication > Settings > Authorized domains**.

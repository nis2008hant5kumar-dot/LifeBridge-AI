# LifeBridge AI — From Chaos to Action

LifeBridge AI transforms unstructured real-world notices, messages, images, PDFs, and spoken transcripts into plain-language summaries, verification-checked facts, and prioritized, safety-gated action plans.

## Architecture

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4 (`src/`)
- **Authentication & User Scope**: Firebase Authentication (`Email/Password` + `Google Sign-In`, verified-email gate, password reset, re-authenticated password change & account deletion) and hardened owner-only Firestore rules (`firestore.rules`)
- **Backend**: Node.js + Express (`server.ts`, `server/src/`), exposed both as a unified Express/Cloud Run server and as a Vercel Serverless Function (`api/[...route].ts`). All analysis and account endpoints verify Firebase ID tokens server-side while keeping `GET /api/health` and `GET /api/auth/config` public.
- **AI Engine**: Official `@google/genai` SDK (`gemini-4-hydrogen` default via `GEMINI_MODEL`)
- **Verification Engine**: Multi-stage pipeline (`server/src/services/verification.service.ts`) performing verbatim source comparison, deterministic date/contact/contradiction checks, optional Google Search grounding (`ENABLE_EXTERNAL_VERIFICATION=true`), and action eligibility gating
- **Security**: Helmet CSP headers, strict origin CORS policy, API rate limiting, memory-only Multer uploads with magic-byte verification, prompt-injection detection, and zero server-side raw document retention

## Firebase Console Setup (`lifebridge-ai-27945`)

In [Firebase Console](https://console.firebase.google.com/) for project `lifebridge-ai-27945`:

1. **Authentication > Sign-in method**:
   - Enable **Email/Password**.
   - Enable **Google** (select a support email).
2. **Authentication > Settings > Authorized domains**:
   - Ensure `localhost` is present.
   - Add your Vercel production hostname: `lifebridge-eight.vercel.app`
   - Add any AI Studio preview / Cloud Run hostnames you use (`ais-dev-*.run.app` / `ais-pre-*.run.app` exact hostnames).
3. **Cloud Firestore & Rules** (for user profiles and opt-in saved reports):
   - Ensure Firestore is created in the project.
   - Deploy `firestore.rules` (using `firebase deploy --only firestore:rules` or pasting into **Firestore > Rules**).

## Vercel Deployment (`lifebridge-eight.vercel.app`)

- `vercel.json` configures:
  - Build command: `npm run build`
  - Output directory: `dist`
  - SPA fallback rewrite `/((?!api/|assets/).*) -> /index.html` so direct links and page refreshes on `/login`, `/signup`, `/dashboard`, `/profile`, `/reset-password`, and `/verify-email` return `200 OK` instead of `404`.
  - `/api/*` handled directly by `api/[...route].ts` (`maxDuration: 60`, `bodyParser: false` so Express JSON and Multer file uploads work identically to local/Cloud Run).

### Vercel Environment Variables (**Project > Settings > Environment Variables**)

Configure these for **Production**, **Preview**, and **Development** (then trigger a **Redeploy** without build cache):

- **Server-only** (never expose to browser; never prefix with `VITE_`):
  - `GEMINI_API_KEY` — Your Google Gemini API key
  - `GEMINI_MODEL` — `gemini-4-hydrogen`
  - `FIREBASE_PROJECT_ID` — `lifebridge-ai-27945`
  - `APP_URL` — `https://lifebridge-eight.vercel.app`
  - `ENABLE_EXTERNAL_VERIFICATION` — `false` (or `true` if enabling Search grounding)
- **Frontend Vite variables** (needed at build time and runtime):
  - `VITE_FIREBASE_API_KEY` — Your Firebase Web App API key
  - `VITE_FIREBASE_AUTH_DOMAIN` — `lifebridge-ai-27945.firebaseapp.com`
  - `VITE_FIREBASE_PROJECT_ID` — `lifebridge-ai-27945`
  - `VITE_FIREBASE_STORAGE_BUCKET` — `lifebridge-ai-27945.firebasestorage.app`
  - `VITE_FIREBASE_MESSAGING_SENDER_ID` — `435156544047`
  - `VITE_FIREBASE_APP_ID` — `1:435156544047:web:79cc36e75581972bc7b4da`

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables (never commit `.env` or `.env.local`):
   ```bash
   cp .env.example .env.local
   ```
   Fill in `GEMINI_API_KEY`, `FIREBASE_PROJECT_ID`, and `VITE_FIREBASE_*` values in `.env.local`.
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

## Google Cloud Run Deployment (Alternative Single Container)

1. Store `GEMINI_API_KEY` in Google Secret Manager (`roles/secretmanager.secretAccessor` on the Cloud Run runtime service account).
2. Server-side `verifyIdToken()` uses `FIREBASE_PROJECT_ID` with no service-account JSON keyfile required; grant `roles/datastore.user` via ADC if enabling server-side Firestore access.
3. Deploy:
   ```bash
   gcloud run deploy lifebridge-ai \
     --source . \
     --region asia-southeast1 \
     --platform managed \
     --allow-unauthenticated \
     --port 8080 \
     --set-env-vars="NODE_ENV=production,GEMINI_MODEL=gemini-4-hydrogen,ENABLE_EXTERNAL_VERIFICATION=false,FIREBASE_PROJECT_ID=lifebridge-ai-27945" \
     --set-secrets="GEMINI_API_KEY=gemini-api-key:latest"
   ```

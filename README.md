# LifeBridge AI — From Chaos to Action

LifeBridge AI transforms unstructured real-world notices, messages, images, PDFs, and spoken transcripts into plain-language summaries, verification-checked facts, and prioritized, safety-gated action plans.

## Architecture

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4 (`src/`)
- **Backend**: Node.js, Express, TypeScript (`server.ts`, `server/src/`)
- **AI Engine**: Official `@google/genai` SDK (`gemini-4-hydrogen` default via `GEMINI_MODEL`)
- **Verification Engine**: Multi-stage pipeline (`server/src/services/verification.service.ts`) performing verbatim source comparison, deterministic date/contact/contradiction checks, optional Google Search grounding (`ENABLE_EXTERNAL_VERIFICATION=true`), and action eligibility gating.
- **Security**: Helmet security headers, strict origin CORS policy, API rate limiting, memory-only Multer uploads with magic-byte verification, prompt-injection detection, and zero server-side document retention.

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables (never commit `.env`):
   ```bash
   cp .env.example .env
   ```
   Set `GEMINI_API_KEY` in `.env` (or in AI Studio **Settings > Secrets**).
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

All unit and API tests mock `@google/genai` so they run offline without requiring a live `GEMINI_API_KEY`.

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
Never bake API keys into the Docker image or `.env` inside containers:
```bash
printf "YOUR_ACTUAL_GEMINI_API_KEY" | gcloud secrets create gemini-api-key --data-file=-
```

### 3. Minimum IAM Permissions
- Deployer user/CI service account:
  - `roles/run.admin`
  - `roles/cloudbuild.builds.builder`
  - `roles/artifactregistry.writer`
  - `roles/iam.serviceAccountUser`
- Cloud Run runtime service account:
  - `roles/secretmanager.secretAccessor` (on the `gemini-api-key` secret)

### 4. Build & Deploy to Cloud Run
```bash
gcloud run deploy lifebridge-ai \
  --source . \
  --region asia-southeast1 \
  --platform managed \
  --allow-unauthenticated \
  --port 8080 \
  --set-env-vars="NODE_ENV=production,GEMINI_MODEL=gemini-4-hydrogen,ENABLE_EXTERNAL_VERIFICATION=false" \
  --set-secrets="GEMINI_API_KEY=gemini-api-key:latest"
```
After deployment, set `APP_URL` to your Cloud Run service URL if you restrict cross-origin requests:
```bash
gcloud run services update lifebridge-ai \
  --region asia-southeast1 \
  --update-env-vars="APP_URL=https://YOUR-SERVICE-URL.run.app"
```

### Troubleshooting
- **503 `GEMINI_API_KEY_MISSING`**: Verify the secret `GEMINI_API_KEY` is mounted in Cloud Run and the runtime service account has `roles/secretmanager.secretAccessor`.
- **Health check**: `GET /api/health` returns `200 OK` with `{ "status": "ok", "modelConfigured": true }`.
- **Large files**: Default limit is 10 MB (`MAX_UPLOAD_MB`). Cloud Run HTTP/1 requests allow up to 32 MB.

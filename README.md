# MyMickey.ai

MyMickey.ai reuses the Universal Chat interface while running its own Cloudflare
frontend and backend. The Next.js app uses static export for Cloudflare Pages;
the `mymickey-api` Worker handles `/api/*`.

## Architecture

- `app/`, `components/`, `contexts/`, `lib/`, and the extracted UI folders
  contain the app pages and chat interface.
- `mymickey-api` provides anonymous 72-hour sessions, chat/session APIs,
  preferences, uploads, AI routing, and request analytics.
- `SessionBrainDO` stores per-session messages, summaries, reminders, artifacts,
  and stream checkpoints. It removes the session and its R2 objects at expiry.
- `BudgetControlDO` coordinates spending reservations and rate limits.
- `mymickey-heavy` processes queued image/document jobs and is bound to the
  `mymickey-workflows` workflow.
- Cloudflare D1 stores guest identity/session metadata and API request metrics;
  KV stores model settings and feature flags; R2 stores session files.
- Workers AI is the default for chat, moderation, image generation, and
  transcription. Native AI binding requests use the configured AI Gateway.
  Optional provider keys are server-side Worker secrets, never frontend values.

## API overview

| Endpoint | Behavior |
| --- | --- |
| `GET /api/health` | Worker health and default provider. |
| `GET /api/auth/session` | Initializes or returns the anonymous 72-hour session. |
| `POST /api/agent/chat`, `POST /api/agent/chat-stream` | Moderated chat; JSON or SSE response. |
| `POST /api/studio/chat` | Studio chat; JSON or SSE response. |
| `POST /api/agent/:id/{chat,code,images,search}-stream` | Per-agent streamed chat contract. |
| `/api/chat/sessions` and `/api/chat/sessions/:id` | Create/list/read/update/delete session history. |
| `/api/user/preferences`, `/api/user/memory` | Read or save session preferences and memory. |
| `/api/uploads/*` | Session-scoped R2 upload and retrieval. Remote URL proxying is disabled. |
| `POST /api/media/generate-image` | Generate an image with Workers AI. |
| `POST /api/audio/transcribe` | Transcribe audio with Workers AI. |
| `POST /api/tts` | Uses OpenAI Gateway TTS when its key is configured. |
| `POST /api/agent/:id/realtime/token` | Uses OpenAI Realtime when configured; enhanced voice falls back to browser speech and Workers AI chat. |
| `POST /api/agent/:id/search` | OpenAI Responses web search through AI Gateway; requires `OPENAI_API_KEY`, otherwise returns `503` and chat remains available. |
| `GET /api/status/analytics` | D1-backed request totals, success rate, response time, and active sessions. |
| `GET /api/og-preview` | Safe metadata response; arbitrary URLs are not fetched. |

## Environment and secrets

`.env.example` contains placeholders only. Do not copy real values into source
control. Runtime secrets belong in Cloudflare Worker secrets; Pages build
variables belong in the existing Pages project; the deployment token belongs in
GitHub Actions secrets.

| Name | Purpose | Configure in |
| --- | --- | --- |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare account identifier; not a secret. | `wrangler*.jsonc`. |
| `AI_GATEWAY_ID` | Gateway used by Workers AI and optional providers. | Worker `vars` in Wrangler config. |
| `SESSION_TTL_SECONDS` | Anonymous session lifetime (72 hours by default). | API Worker `vars`. |
| `NEXT_PUBLIC_MAX_FILE_SIZE` | Frontend upload limit in MiB. | Pages production and preview build variables. |
| `CLOUDFLARE_API_TOKEN` | CI deploys Workers and applies D1 migrations. | GitHub repository secret; do not set as a Pages variable. |
| `SESSION_SIGNING_KEY` | Optional HMAC signing secret; when absent the API initializes a persistent key in `BudgetControlDO`. | API Worker secret. |
| `OPENAI_API_KEY` | OpenAI chat routing, web search, TTS, and Realtime voice. These provider features remain unavailable until configured. | API Worker secret. |
| `GEMINI_API_KEY` | Optional Gemini chat provider. | API Worker secret. |
| `ANTHROPIC_API_KEY` | Optional Anthropic chat provider. | API Worker secret. |
| `XAI_API_KEY` | Optional xAI chat provider. | API Worker secret. |
| `MISTRAL_API_KEY` | Optional Mistral chat provider. | API Worker secret. |
| `TURNSTILE_SECRET` | Optional server verification when the `turnstile_enabled` KV flag is enabled. | API Worker secret; enable only when the UI supplies a Turnstile response. |

`AI`, `DB`, `SESSION_BRAIN`, `BUDGET_CONTROL`, `FILES`, `CONFIG`, `JOBS`, and
`WORKFLOWS` are Cloudflare resource bindings, not `.env` values. They are
declared in the Wrangler configs. Cloudflare authentication for local CLI use
is through `wrangler login`; Pages Git integration uses the authorized
Cloudflare GitHub App.

Configure Worker secrets with:

```powershell
npx wrangler secret put OPENAI_API_KEY --config wrangler.jsonc
```

The GitHub Actions Worker deployment waits for the `CLOUDFLARE_API_TOKEN`
repository secret. Grant it only the account permissions needed to edit Workers,
D1, KV, R2, Queues, Workflows, and AI resources, plus Workers Routes edit/read
access to the `mymickey.ai` zone.
Until configured, Pages builds can run, but automatic Worker deployments and
remote migrations are skipped with a workflow warning.

## Cloudflare resources

The production Wrangler configurations are `wrangler.jsonc` and
`wrangler.heavy.jsonc`. They bind:

- D1 database `mymickey-db`
- Durable Objects `SessionBrainDO` and `BudgetControlDO`
- KV namespace `mymickey-config`
- R2 bucket `mymickey-files`
- Queue `mymickey-jobs`
- Workflow `mymickey-workflows`
- Workers AI and AI Gateway `mymickey-ai-gateway`

Database migrations are in `migrations/`. The `main` branch deploy pipeline
validates the TypeScript and static build, applies remote migrations, and
deploys the API and background Workers when the CI token is available.

## Pages build settings

The existing `mymickey-ai` Pages project is connected to
`aidigitalfriend/mymickeyai` and uses:

- Production branch: `main`
- Framework: Next.js static export
- Root directory: `/`
- Build command: `npm run build`
- Build output directory: `out`
- Node.js: `22`

The Cloudflare Pages Git integration handles automatic frontend deployments;
`.github/workflows/deploy-cloudflare-workers.yml` validates changes and handles
Worker/D1 deployments. The site uses the existing `mymickey.ai` custom domain.

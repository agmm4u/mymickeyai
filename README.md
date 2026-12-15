# MyMickey.ai

MyMickey.ai reuses the existing Universal Chat interface while running its own
frontend build and Cloudflare backend. The app is a static Next.js export for
Cloudflare Pages; `/api/*` requests are handled by the `mymickey-api` Worker.

## Architecture

- `app/`, `components/`, `contexts/`, `lib/`, and the extracted UI folders provide
  the application pages and retained chat interface.
- `mymickey-api` provides the anonymous session cookie, chat/session APIs,
  preferences, uploads, AI routing, and request analytics.
- `SessionBrainDO` stores per-session messages, summaries, reminders, artifacts,
  and stream checkpoints. Sessions and their R2 files expire after 72 hours.
- `BudgetControlDO` coordinates per-session spending reservations and rate
  limits.
- `mymickey-heavy` processes queued image/document jobs and is bound to the
  `mymickey-workflows` workflow.
- Cloudflare D1 stores guest identity/session metadata and API request metrics;
  KV stores model settings and feature flags; R2 stores session files.
- Workers AI is the default for chat, moderation, image generation, and
  transcription. Native AI binding requests use the configured AI Gateway.
  Optional OpenAI, Gemini, Anthropic, xAI, and Mistral secrets are read only by
  the Worker and are never bundled into the frontend.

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
| `POST /api/tts` | Uses OpenAI Gateway TTS when its secret is configured; browser speech is the fallback. |
| `POST /api/agent/:id/realtime/token` | Uses OpenAI Realtime when configured; enhanced voice falls back to browser speech and Workers AI chat. |
| `POST /api/agent/:id/search` | Returns `501` until a search provider/index is configured. |
| `GET /api/status/analytics` | D1-backed request totals, success rate, response time, and active sessions. |
| `GET /api/og-preview` | Safe metadata response; arbitrary URLs are not fetched. |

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

Migrations are in `migrations/`. Worker secrets are optional and should be set
with `wrangler secret put`; never add provider keys to source control.

## Build and deploy

```powershell
npm install
npm run typecheck
npm run build
npx wrangler deploy --config wrangler.jsonc
npx wrangler deploy --config wrangler.heavy.jsonc
npx wrangler pages deploy out --project-name mymickey-ai --branch main
```

The Pages build is output to `out/`. The API Worker route is
`mymickey.ai/api/*`. Pages currently deploys successfully to
`mymickey-ai.pages.dev`; the custom domain `mymickey.ai` is registered to the
Pages project but remains pending until its apex CNAME points to
`mymickey-ai.pages.dev`.

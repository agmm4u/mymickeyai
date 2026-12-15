# MyMickey.ai Cloudflare Workers

The existing UI components remain unchanged. The API Worker is routed only to
`mymickey.ai/api/*`; it does not claim the apex route or serve static assets.
This checkout contains UI components but no frontend application entry point or
build output, so the existing site must continue to be served by its current
static host.

## Frontend API contract audit

The current UI calls these same-origin endpoints:

| Endpoint | Contract |
| --- | --- |
| `POST /api/agent/chat` | `{message, conversationHistory, agentId, provider}`; JSON response includes `message` and `response`. |
| `POST /api/agent/chat-stream` | `{message, conversationHistory, agentId, settings, attachments}`; SSE `data: {"token":"..."}` events, then `data: [DONE]`. |
| `POST /api/agent/:agentId/{chat,code,images,search}-stream` | Same stream contract for isolated agents. |
| `POST /api/studio/chat` | `{message, conversationHistory, provider, systemPrompt, stream?}`; JSON `{response, provider, durationMs}` or SSE `{"delta":"..."}`. |
| `GET/POST /api/chat/sessions` | Lists `{success,sessions}` or creates `{success,session:{id,name,updatedAt}}`. |
| `GET/POST/PUT/DELETE /api/chat/sessions/:id` | Reads session/messages, appends a message, renames, or deletes. `POST /:id/messages` accepts `{messages:[{role,content,metadata?}]}`. |
| `PATCH /api/chat/messages/:id/{pin,save}` | Toggles the pinned/saved flag. |
| `GET/PUT /api/user/preferences` | Loads/saves the anonymous preference object, including `chatHistory`, `uiFlags`, `agentSettings`, `agentThemes`, and `messageFeedback`. |
| `GET/PUT /api/user/memory` | Loads/saves memory settings. |
| `PUT /api/user/preferences/{ui-flags,message-feedback,agent-settings/:id,agent-theme/:id}` | Saves the corresponding preference field. |
| `POST /api/uploads/presign` | `{filename,contentType,size}` → `{uploadUrl,fileUrl,fileId}`; the UI PUTs the file to `uploadUrl`. |
| `GET /api/uploads/file/:id` | Reads a session-owned R2 object. |
| `POST /api/media/generate-image` | `{prompt,size?,quality?,style?}` → `{success,url,data:[{url}],provider}`. |
| `POST /api/live-support/ticket` | Stores the submitted ticket and message payload. |
| `GET /api/status/analytics` | Returns `{overview:{totalRequests,successRate,avgResponseTime,activeUsers}}`. |
| `GET /api/og-preview?url=...` | Returns `{url,title,description,image}`; does not fetch arbitrary URLs. |
| `POST /api/agent/:id/realtime/token` | The UI expects `{token,wsUrl}` and opens an OpenAI Realtime WebSocket; currently returns `503` because no Cloudflare-only realtime service is configured. |
| `POST /api/agent/:id/search` | The UI expects `{success,summary}`; currently returns `501` because Workers AI does not provide web search. |
| `POST /api/tts` | The UI expects audio bytes; currently returns `501` so its browser speech-synthesis fallback remains available. |
| `/api/uploads/proxy-download` | Disabled (`403`) rather than exposing an unrestricted server-side URL proxy. |

Chat streaming uses `fetch` and Server-Sent Events; the UI does not use
`EventSource`. Per-agent RealtimeVoiceChat obtains a token and WebSocket URL
from the token endpoint above. The separate App Live Mode currently uses the
Gemini Live SDK directly in the browser with
`NEXT_PUBLIC_GEMINI_API_KEY`; that call bypasses `/api` and cannot be routed
through AI Gateway without changing the frontend integration. The UI was left
untouched.

## Workers and resources

- `wrangler.jsonc`: `mymickey-api`, anonymous session APIs, SQLite Durable
  Objects, Workers AI, KV, R2, Queue producer, and `/api/*` route.
- `wrangler.heavy.jsonc`: `mymickey-heavy`, Queue consumer and
  `mymickey-workflows` workflow for image/document jobs.
- `src/ai-router.ts`: central model routing. Workers AI calls use the native
  `env.AI` binding through the configured AI Gateway. Optional provider secrets
  are `OPENAI_API_KEY`, `GEMINI_API_KEY`, `ANTHROPIC_API_KEY`, `XAI_API_KEY`,
  and `MISTRAL_API_KEY`; missing keys fall back to Workers AI. No key is
  hardcoded.
- `SessionBrainDO` stores messages, summaries, reminders, artifacts, and stream
  checkpoints; its alarm purges the session and R2 prefix at the fixed 72-hour
  expiry. `BudgetControlDO` atomically reserves/settles daily micro-USD limits
  and rate limits.

Model defaults are Workers AI Llama 3.3, Llama Guard 3, FLUX.1 Schnell, and
Whisper Large v3 Turbo. The optional KV `model_registry` can override model
names; `feature_flags` can disable `chat`, `imageGeneration`, `audioTranscription`,
or `asyncJobs`; `turnstile_enabled` enables Turnstile verification; and
`daily_budget_microusd` sets the anonymous session's daily budget.

## Deployment

Install dependencies, regenerate binding types after changing Wrangler config,
and deploy the API Worker before the heavy Worker:

```powershell
npm install
npm run types
npm run typecheck
npm run deploy:api
npm run deploy:heavy
```

Add provider credentials after deployment with `npx wrangler secret put
<SECRET_NAME> --config wrangler.jsonc`. These secrets are optional; Workers AI
is the default.

The current Cloudflare account must first have R2 enabled, then create the
`mymickey-files` bucket. The configured AI Gateway must also exist with ID
`mymickey-ai-gateway` and AI Gateway Write permission must be available to
provision it. These are account prerequisites; do not deploy the API route
until its configured bindings and gateway exist.
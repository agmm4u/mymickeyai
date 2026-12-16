# My Mickey AI - Universal Chat Integration

## Runtime

- The Next.js home page mounts `UniversalAgentChat.tsx`, which wraps `App.tsx`.
- Chat requests use the same-origin Cloudflare Worker route `/api/studio/chat`.
- Streaming requests send `stream: true` and consume Server-Sent Events. The client handles `delta`, `token`, and `content` payload fields.
- Provider credentials remain in Cloudflare Worker secrets. The Worker can fall back to its configured Workers AI model when a selected external provider is unavailable.
- Real-time voice requests obtain a short-lived connection token from `/api/agent/:id/realtime/token`. This feature requires `OPENAI_API_KEY` to be configured as a Worker secret.

## Current persistence boundary

The chat interface keeps its active conversation/session state client-side. It sends conversation history with chat requests, but full session CRUD and durable conversation-history synchronization are not yet connected to the backend.

## Configuration and security

- Configure provider credentials as Cloudflare Worker secrets; never put real credentials in frontend environment variables or source files.
- The browser calls same-origin `/api/*` routes and must not call provider APIs directly with secret keys.
- Features that depend on an unavailable provider secret should report the Worker error; they are not operational until that secret and provider configuration are verified.

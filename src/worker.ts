import { chat, createRealtimeSession, generateImage, moderate, synthesizeSpeech, transcribe, webSearch } from "./ai-router";
import { BudgetControlDO } from "./durable/budget-control";
import { SessionBrainDO } from "./durable/session-brain";
import type { AiMessage, Env, HeavyJob, SessionIdentity } from "./types";

const SESSION_COOKIE = "__Host-mymickey_session";
const SESSION_TTL_SECONDS = 72 * 60 * 60;
const MAX_JSON_BYTES = 2 * 1024 * 1024;
const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;
let sessionSigningKeyPromise: Promise<CryptoKey> | undefined;

export { BudgetControlDO, SessionBrainDO };

interface VisitorCfMetadata {
  asn?: number;
  asOrganization?: string;
  city?: string;
  country?: string;
  httpProtocol?: string;
  region?: string;
  regionCode?: string;
  timezone?: string;
}

function json(data: unknown, status = 200, headers?: HeadersInit): Response {
  const resultHeaders = new Headers(headers);
  resultHeaders.set("Content-Type", "application/json; charset=utf-8");
  return new Response(JSON.stringify(data), { status, headers: resultHeaders });
}

function visitorIntelligence(request: Request): Response {
  const cloudflareRequest = request as Request & { cf?: VisitorCfMetadata };
  const metadata = cloudflareRequest.cf;
  const ip = request.headers.get("CF-Connecting-IP");
  const countryCode = metadata?.country ?? request.headers.get("CF-IPCountry");
  const headers = {
    "Cache-Control": "private, no-store, max-age=0",
    "Referrer-Policy": "no-referrer",
    "X-Content-Type-Options": "nosniff",
  };

  return json({
    ip,
    ipVersion: ip ? (ip.includes(":") ? "IPv6" : "IPv4") : null,
    countryCode: countryCode && /^[A-Z]{2}$/.test(countryCode) ? countryCode : null,
    region: metadata?.region ?? null,
    regionCode: metadata?.regionCode ?? null,
    city: metadata?.city ?? null,
    timezone: metadata?.timezone ?? null,
    asn: metadata?.asn ?? null,
    isp: metadata?.asOrganization ?? null,
    httpProtocol: metadata?.httpProtocol ?? null,
    secure: new URL(request.url).protocol === "https:",
  }, 200, headers);
}

function safeError(error: unknown): Response {
  if (error instanceof Response) return error;
  console.error("API request failed", error);
  return json({ error: "The request could not be completed. Please try again." }, 500);
}

async function hmacKey(env: Env): Promise<CryptoKey> {
  if (!sessionSigningKeyPromise) {
    sessionSigningKeyPromise = (async () => {
      let secret = env.SESSION_SIGNING_KEY;
      if (!secret) {
        const stub = env.BUDGET_CONTROL.get(env.BUDGET_CONTROL.idFromName("session-cookie-signing-key"));
        const response = await stub.fetch("https://budget-control/signing-key");
        if (!response.ok) throw new Error("Unable to initialize the anonymous session signing key.");
        const result = await response.json() as { key?: string };
        secret = result.key;
      }
      if (!secret || secret.length < 32) throw new Error("Session signing key is not configured correctly.");
      return crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
    })();
  }
  return sessionSigningKeyPromise;
}

function base64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function decodeBase64Url(value: string): ArrayBuffer {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(normalized + "=".repeat((4 - normalized.length % 4) % 4));
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return buffer;
}

async function signIdentity(identity: SessionIdentity, env: Env): Promise<string> {
  const payload = base64Url(new TextEncoder().encode(JSON.stringify(identity)));
  const signature = await crypto.subtle.sign("HMAC", await hmacKey(env), new TextEncoder().encode(payload));
  return `${payload}.${base64Url(new Uint8Array(signature))}`;
}

async function readIdentity(request: Request, env: Env): Promise<SessionIdentity | null> {
  const cookie = request.headers.get("Cookie")?.split(";").map(item => item.trim()).find(item => item.startsWith(`${SESSION_COOKIE}=`));
  if (!cookie) return null;
  const token = cookie.slice(SESSION_COOKIE.length + 1);
  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra) return null;
  try {
    const valid = await crypto.subtle.verify("HMAC", await hmacKey(env), decodeBase64Url(signature), new TextEncoder().encode(payload));
    if (!valid) return null;
    const identity = JSON.parse(new TextDecoder().decode(decodeBase64Url(payload))) as SessionIdentity;
    return typeof identity.id === "string" && Number.isSafeInteger(identity.expiresAt) && identity.expiresAt > Date.now() ? identity : null;
  } catch {
    return null;
  }
}

async function identityFor(request: Request, env: Env): Promise<{ identity: SessionIdentity; isNew: boolean }> {
  const existing = await readIdentity(request, env);
  if (existing) return { identity: existing, isNew: false };
  const ttl = Math.max(60, Math.min(SESSION_TTL_SECONDS, Number(env.SESSION_TTL_SECONDS) || SESSION_TTL_SECONDS));
  return { identity: { id: crypto.randomUUID(), expiresAt: Date.now() + ttl * 1000 }, isNew: true };
}

async function withCookie(response: Response, identity: SessionIdentity, isNew: boolean, env: Env): Promise<Response> {
  if (!isNew) return response;
  const headers = new Headers(response.headers);
  headers.append("Set-Cookie", `${SESSION_COOKIE}=${await signIdentity(identity, env)}; Max-Age=${SESSION_TTL_SECONDS}; Path=/; HttpOnly; Secure; SameSite=Strict`);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

function getBrain(env: Env, identity: SessionIdentity): DurableObjectStub {
  return env.SESSION_BRAIN.get(env.SESSION_BRAIN.idFromName(identity.id));
}

async function brainRequest(env: Env, identity: SessionIdentity, path: string, method = "GET", body?: unknown): Promise<Response> {
  return getBrain(env, identity).fetch(new Request(`https://session-brain${path}`, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  }));
}

async function touchSession(env: Env, identity: SessionIdentity): Promise<void> {
  const now = Date.now();
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO guest_users (id, created_at, expires_at) VALUES (?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET expires_at = excluded.expires_at`)
      .bind(identity.id, now, identity.expiresAt),
    env.DB.prepare(`INSERT INTO auth_sessions (id, user_id, created_at, last_seen_at, expires_at)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET last_seen_at = excluded.last_seen_at, expires_at = excluded.expires_at`)
      .bind(identity.id, identity.id, now, now, identity.expiresAt),
  ]);
  const response = await brainRequest(env, identity, "/touch", "POST", identity);
  if (!response.ok) throw new Error("Unable to initialize the anonymous session.");
}

async function readBoundedBody(request: Request, maxBytes: number): Promise<ArrayBuffer> {
  const length = Number(request.headers.get("Content-Length") || 0);
  if (length > maxBytes) throw new Response(JSON.stringify({ error: "Request body is too large." }), { status: 413 });
  if (!request.body) return new ArrayBuffer(0);
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      throw new Response(JSON.stringify({ error: "Request body is too large." }), { status: 413 });
    }
    chunks.push(value);
  }
  const buffer = new ArrayBuffer(total);
  const output = new Uint8Array(buffer);
  let offset = 0;
  for (const chunk of chunks) {
    output.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return buffer;
}

async function readJson(request: Request): Promise<any> {
  const buffer = await readBoundedBody(request, MAX_JSON_BYTES);
  const text = new TextDecoder().decode(buffer);
  try {
    return JSON.parse(text);
  } catch {
    throw new Response(JSON.stringify({ error: "A valid JSON request body is required." }), { status: 400 });
  }
}

async function hash(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return base64Url(new Uint8Array(digest));
}

async function budgetRequest(env: Env, name: string, payload: Record<string, unknown>): Promise<Response> {
  const stub = env.BUDGET_CONTROL.get(env.BUDGET_CONTROL.idFromName(name));
  return stub.fetch(new Request("https://budget-control/reserve", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  }));
}

async function consumeIpRateLimit(env: Env, request: Request): Promise<void> {
  const address = request.headers.get("CF-Connecting-IP") || "unknown";
  const asn = request.cf?.asn || "unknown";
  const ipKey = `rate-${await hash(`${address}:${asn}`)}`;
  const rate = await budgetRequest(env, ipKey, { action: "reserve", id: crypto.randomUUID(), units: 1, limit: 100 });
  if (!rate.ok) throw new Response(JSON.stringify({ error: "Daily request limit reached." }), { status: 429 });
}

async function reserveAi(env: Env, identity: SessionIdentity, units = 100): Promise<string> {
  const reservationId = crypto.randomUUID();
  const dailyLimit = Number(await env.CONFIG.get("daily_budget_microusd")) || 1_000_000;
  const reservation = await budgetRequest(env, `budget-${identity.id}`, {
    action: "reserve",
    id: reservationId,
    units,
    limit: dailyLimit,
  });
  if (!reservation.ok) throw new Response(JSON.stringify({ error: "Daily anonymous session budget reached." }), { status: 429 });
  return reservationId;
}

async function settleAi(env: Env, identity: SessionIdentity, reservationId: string, action: "execute" | "settle" | "release"): Promise<void> {
  const response = await budgetRequest(env, `budget-${identity.id}`, { action, id: reservationId });
  if (!response.ok) throw new Error("Could not settle the AI usage reservation.");
}

async function estimateChatCost(env: Env, body: any, messages: AiMessage[]): Promise<number> {
  const provider = String(body.provider || body.settings?.provider || "workers-ai").toLowerCase();
  const defaultPricing: Record<string, { input: number; output: number }> = {
    "workers-ai": { input: 1, output: 5 },
    openai: { input: 2, output: 10 },
    gemini: { input: 1, output: 10 },
    anthropic: { input: 5, output: 25 },
    xai: { input: 5, output: 25 },
    mistral: { input: 2, output: 10 },
  };
  const registry = await env.CONFIG.get<{
    pricing?: Record<string, { inputMicrousdPerToken?: number; outputMicrousdPerToken?: number }>;
  }>("model_registry", { type: "json" });
  const configured = registry?.pricing?.[provider];
  const defaults = defaultPricing[provider] || defaultPricing["workers-ai"];
  const configuredInput = Number(configured?.inputMicrousdPerToken);
  const configuredOutput = Number(configured?.outputMicrousdPerToken);
  const inputRate = Number.isFinite(configuredInput) && configuredInput >= 0 ? configuredInput : defaults.input;
  const outputRate = Number.isFinite(configuredOutput) && configuredOutput >= 0 ? configuredOutput : defaults.output;
  const inputTokens = Math.ceil(messages.reduce((total, message) => total + message.content.length, 0) / 4);
  const outputTokens = Math.max(1, Math.min(8192, Math.floor(Number(body.settings?.maxTokens || body.maxTokens) || 2048)));
  return Math.max(100, Math.ceil(inputTokens * inputRate + outputTokens * outputRate));
}

async function checkTurnstile(env: Env, request: Request, body: Record<string, any>): Promise<void> {
  const enabled = await env.CONFIG.get("turnstile_enabled");
  if (enabled !== "true") return;
  if (!env.TURNSTILE_SECRET) throw new Error("Turnstile is enabled but TURNSTILE_SECRET is not configured.");
  const token = body.turnstileToken || request.headers.get("cf-turnstile-response");
  if (typeof token !== "string" || !token) throw new Response(JSON.stringify({ error: "Turnstile verification is required." }), { status: 403 });
  const form = new FormData();
  form.set("secret", env.TURNSTILE_SECRET);
  form.set("response", token);
  const ip = request.headers.get("CF-Connecting-IP");
  if (ip) form.set("remoteip", ip);
  const result = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: form });
  const verification = await result.json() as { success?: boolean };
  if (!result.ok || !verification.success) throw new Response(JSON.stringify({ error: "Turnstile verification failed." }), { status: 403 });
}

function parseMessages(input: any): AiMessage[] {
  const history = Array.isArray(input.conversationHistory) ? input.conversationHistory : [];
  const prompt = typeof input.message === "string" ? input.message : "";
  if (!prompt.trim() || prompt.length > 100_000) throw new Response(JSON.stringify({ error: "A message between 1 and 100000 characters is required." }), { status: 400 });
  const system = input.settings?.systemPrompt || input.systemPrompt;
  const messages: AiMessage[] = [];
  if (typeof system === "string" && system.trim()) messages.push({ role: "system", content: system.slice(0, 20_000) });
  for (const message of history.slice(-40)) {
    if (message && ["user", "assistant"].includes(message.role) && typeof message.content === "string") {
      messages.push({ role: message.role, content: message.content.slice(0, 100_000) });
    }
  }
  messages.push({ role: "user", content: prompt });
  return messages;
}

function sseSettle(response: Response, settle: () => Promise<void>): Response {
  if (!response.body) return response;
  const reader = response.body.getReader();
  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const { value, done } = await reader.read();
        if (done) {
          await settle();
          controller.close();
        } else {
          controller.enqueue(value);
        }
      } catch (error) {
        try {
          await settle();
        } catch (settlementError) {
          console.error("Could not settle failed AI stream", settlementError);
        }
        controller.error(error);
      }
    },
    async cancel(reason) {
      await reader.cancel(reason);
      await settle();
    },
  });
  return new Response(body, { status: response.status, headers: response.headers });
}

function persistStream(response: Response, env: Env, identity: SessionIdentity): Response {
  if (!response.body) return response;
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  const checkpointId = `stream-${crypto.randomUUID()}`;
  let pending = "";
  let content = "";
  let sinceWrite = 0;
  let lastWrite = Date.now();
  let pendingRead: Promise<ReadableStreamReadResult<Uint8Array>> | undefined;
  const writeCheckpoint = async (status: string) => {
    const write = await brainRequest(env, identity, "/checkpoint", "POST", { id: checkpointId, content, status });
    if (!write.ok) throw new Error("Unable to persist the resumable response checkpoint.");
    sinceWrite = 0;
    lastWrite = Date.now();
  };
  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        pendingRead ||= reader.read();
        const readResult = await Promise.race([
          pendingRead.then(result => ({ type: "read" as const, result })),
          new Promise<{ type: "timer" }>(resolve => setTimeout(() => resolve({ type: "timer" }), Math.max(1, 500 - (Date.now() - lastWrite)))),
        ]);
        if (readResult.type === "timer") {
          await writeCheckpoint("streaming");
          return;
        }
        pendingRead = undefined;
        const { value, done } = readResult.result;
        pending += decoder.decode(value, { stream: !done });
        const lines = pending.split(/\r?\n/);
        pending = done ? "" : lines.pop() || "";
        for (const line of lines) {
          if (!line.startsWith("data:")) continue;
          const data = line.slice(5).trim();
          if (data === "[DONE]") continue;
          try {
            const event = JSON.parse(data) as { delta?: string; token?: string };
            const piece = event.delta || event.token;
            if (piece) {
              content += piece;
              sinceWrite += piece.trim().split(/\s+/).filter(Boolean).length;
            }
          } catch {
            continue;
          }
        }
        if (sinceWrite >= 50 || Date.now() - lastWrite >= 500) await writeCheckpoint("streaming");
        if (done) {
          if (content) await writeCheckpoint("completed");
          controller.close();
          return;
        }
        if (value) controller.enqueue(value);
        else if (pending) controller.enqueue(encoder.encode(pending));
      } catch (error) {
        try {
          await writeCheckpoint("interrupted");
        } catch (checkpointError) {
          console.error("Could not save interrupted AI stream", checkpointError);
        }
        controller.error(error);
      }
    },
    async cancel(reason) {
      await reader.cancel(reason);
      if (content) await writeCheckpoint("cancelled");
    },
  });
  return new Response(body, { status: response.status, headers: response.headers });
}

async function handleChat(env: Env, request: Request, identity: SessionIdentity, body: any): Promise<Response> {
  const messages = parseMessages(body);
  await checkTurnstile(env, request, body);
  await assertFeature(env, "chat");
  await consumeIpRateLimit(env, request);
  await moderate(env, messages[messages.length - 1].content);
  const reservationId = await reserveAi(env, identity, await estimateChatCost(env, body, messages));
  try {
    await settleAi(env, identity, reservationId, "execute");
    const maxTokens = Math.max(1, Math.min(8192, Math.floor(Number(body.settings?.maxTokens || body.maxTokens) || 2048)));
    const wantsStream = body.stream === true || new URL(request.url).pathname.endsWith("-stream");
    const { provider, response } = await chat(env, messages, {
      provider: body.provider || body.settings?.provider,
      model: body.model || body.settings?.model,
      temperature: Number(body.settings?.temperature) || 0.7,
      maxTokens,
      stream: wantsStream,
      streamField: new URL(request.url).pathname === "/api/studio/chat" ? "delta" : "token",
    });
    if (!response.ok) throw new Error(`AI inference failed (${response.status}).`);
    if (wantsStream) {
      const persisted = persistStream(response, env, identity);
      return sseSettle(persisted, () => settleAi(env, identity, reservationId, "settle"));
    }
    const output = await response.json() as { response?: string };
    if (typeof output.response !== "string") throw new Error("AI returned an invalid response.");
    await settleAi(env, identity, reservationId, "settle");
    return json({
      response: output.response,
      ...(new URL(request.url).pathname === "/api/agent/chat" ? { message: output.response } : {}),
      provider,
      durationMs: 0,
      success: true,
    });
  } catch (error) {
    await settleAi(env, identity, reservationId, "release");
    throw error;
  }
}

async function handleAgentSearch(env: Env, request: Request, identity: SessionIdentity): Promise<Response> {
  const body = await readJson(request);
  const query = typeof body.query === "string" ? body.query.trim() : "";
  if (!query || query.length > 2_000) {
    return json({ error: "A search query between 1 and 2000 characters is required." }, 400);
  }
  await checkTurnstile(env, request, body);
  await assertFeature(env, "webSearch");
  await consumeIpRateLimit(env, request);
  await moderate(env, query);
  if (!env.OPENAI_API_KEY) {
    return json({ error: "Web search requires OPENAI_API_KEY. Chat remains available through Workers AI." }, 503);
  }

  const messages: AiMessage[] = [{ role: "user", content: query }];
  const estimatedCost = await estimateChatCost(env, { provider: "openai", maxTokens: 1_200 }, messages);
  const reservationId = await reserveAi(env, identity, estimatedCost + 10_000);
  try {
    await settleAi(env, identity, reservationId, "execute");
    const summary = await webSearch(env, query);
    if (!summary) {
      await settleAi(env, identity, reservationId, "release");
      return json({ error: "Web search requires OPENAI_API_KEY." }, 503);
    }
    await settleAi(env, identity, reservationId, "settle");
    return json({ success: true, summary });
  } catch (error) {
    await settleAi(env, identity, reservationId, "release");
    throw error;
  }
}

async function assertFeature(env: Env, feature: string): Promise<void> {
  const flags = await env.CONFIG.get<Record<string, boolean>>("feature_flags", { type: "json" });
  if (flags?.[feature] === false) {
    throw new Response(JSON.stringify({ error: `The ${feature} feature is currently disabled.` }), { status: 503 });
  }
}

async function storeFile(env: Env, identity: SessionIdentity, fileId: string, body: ReadableStream<Uint8Array> | ArrayBuffer, contentType: string, filename?: string): Promise<string> {
  const key = `sessions/${identity.id}/${fileId}`;
  await env.FILES.put(key, body, {
    httpMetadata: { contentType },
    customMetadata: { filename: filename || fileId, expiresAt: String(identity.expiresAt) },
  });
  return `/api/uploads/file/${encodeURIComponent(fileId)}`;
}

async function handleUpload(env: Env, request: Request, identity: SessionIdentity, pathname: string): Promise<Response> {
  const uploadMatch = pathname.match(/^\/api\/uploads\/upload\/([a-zA-Z0-9_-]{1,120})$/);
  if (uploadMatch && request.method === "PUT") {
    const size = Number(request.headers.get("Content-Length") || 0);
    if (size > MAX_UPLOAD_BYTES) return json({ error: "File exceeds the 25 MB upload limit." }, 413);
    const id = decodeURIComponent(uploadMatch[1]);
    const key = `sessions/${identity.id}/${id}`;
    let received = 0;
    const limitedBody = request.body?.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        received += chunk.byteLength;
        if (received > MAX_UPLOAD_BYTES) {
          throw new Response(JSON.stringify({ error: "File exceeds the 25 MB upload limit." }), { status: 413 });
        }
        controller.enqueue(chunk);
      },
    }));
    await env.FILES.put(key, limitedBody || new Uint8Array(), {
      httpMetadata: { contentType: request.headers.get("Content-Type") || "application/octet-stream" },
      customMetadata: { expiresAt: String(identity.expiresAt) },
    });
    return json({ success: true });
  }
  const fileMatch = pathname.match(/^\/api\/uploads\/file\/([a-zA-Z0-9_-]{1,120})$/);
  if (fileMatch && request.method === "GET") {
    const object = await env.FILES.get(`sessions/${identity.id}/${decodeURIComponent(fileMatch[1])}`);
    if (!object) return json({ error: "File not found." }, 404);
    const headers = new Headers();
    object.writeHttpMetadata(headers);
    headers.set("ETag", object.httpEtag);
    headers.set("Cache-Control", "private, no-store");
    headers.set("X-Content-Type-Options", "nosniff");
    if (/^(text\/html|text\/css|text\/javascript|application\/javascript|image\/svg\+xml)$/i.test(headers.get("Content-Type") || "")) {
      headers.set("Content-Disposition", 'attachment; filename="download"');
    }
    return new Response(object.body, { headers });
  }
  if (pathname === "/api/uploads/presign" && request.method === "POST") {
    const body = await readJson(request);
    const filename = typeof body.filename === "string" ? body.filename.slice(0, 200) : "upload";
    const size = Number(body.size);
    if (!Number.isSafeInteger(size) || size < 0 || size > MAX_UPLOAD_BYTES) return json({ message: "Invalid file size. Maximum upload is 25 MB." }, 400);
    const id = crypto.randomUUID();
    const base = new URL(request.url).origin;
    return json({
      uploadUrl: `${base}/api/uploads/upload/${id}`,
      fileUrl: `${base}/api/uploads/file/${id}`,
      fileId: id,
      filename,
    });
  }
  return json({ error: "Upload route not found." }, 404);
}

async function handleImage(env: Env, request: Request, identity: SessionIdentity): Promise<Response> {
  await assertFeature(env, "imageGeneration");
  const body = await readJson(request);
  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  if (!prompt || prompt.length > 4_000) return json({ error: "An image prompt of 1-4000 characters is required." }, 400);
  await checkTurnstile(env, request, body);
  await consumeIpRateLimit(env, request);
  await moderate(env, prompt);
  const reservationId = await reserveAi(env, identity, 10_000);
  try {
    await settleAi(env, identity, reservationId, "execute");
    const image = await generateImage(env, prompt);
    await settleAi(env, identity, reservationId, "settle");
    const fileId = crypto.randomUUID();
    const imageBuffer = new ArrayBuffer(image.byteLength);
    new Uint8Array(imageBuffer).set(image);
    const url = await storeFile(env, identity, fileId, imageBuffer, "image/png", `${fileId}.png`);
    return json({ success: true, url, data: [{ url }], provider: "workers-ai" });
  } catch (error) {
    await settleAi(env, identity, reservationId, "release");
    throw error;
  }
}

async function handleApi(request: Request, env: Env, identity: SessionIdentity): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;
  if (path === "/api/auth/session" && request.method === "GET") {
    return json({
      success: true,
      authenticated: true,
      user: { id: identity.id, name: "Guest", email: null, role: "guest" },
      expiresAt: identity.expiresAt,
    });
  }
  if (path === "/api/health" || path === "/api/status") return json({ success: true, status: "ok", provider: "workers-ai" });
  if (path === "/api/agent/chat-stream" || path === "/api/agent/chat" || path === "/api/studio/chat") {
    return handleChat(env, request, identity, await readJson(request));
  }

  const agentStream = path.match(/^\/api\/agent\/([^/]+)\/(chat|code|images|search)-stream$/);
  if (agentStream) return handleChat(env, request, identity, await readJson(request));
  const agentRealtime = path.match(/^\/api\/agent\/([^/]+)\/realtime\/token$/);
  if (agentRealtime && request.method === "POST") {
    const body = await readJson(request);
    await checkTurnstile(env, request, body);
    await assertFeature(env, "realtimeVoice");
    await consumeIpRateLimit(env, request);
    const session = await createRealtimeSession(
      env,
      typeof body.systemPrompt === "string" ? body.systemPrompt : "You are a helpful conversational assistant.",
    );
    if (!session) return json({ error: "Realtime voice is unavailable until OPENAI_API_KEY is configured. Browser speech is available as a fallback." }, 503);
    return json(session);
  }
  const agentSearch = path.match(/^\/api\/agent\/([^/]+)\/search$/);
  if (agentSearch && request.method === "POST") return handleAgentSearch(env, request, identity);

  if (path === "/api/media/generate-image" && request.method === "POST") return handleImage(env, request, identity);
  if (path === "/api/jobs" && request.method === "POST") {
    await assertFeature(env, "asyncJobs");
    const body = await readJson(request);
    if (!["image", "document"].includes(body.type)) return json({ error: "Only asynchronous image and document jobs are currently supported." }, 501);
    if (!body.input || typeof body.input !== "object" || JSON.stringify(body.input).length > 100_000) return json({ error: "Invalid job input." }, 400);
    await checkTurnstile(env, request, body);
    await consumeIpRateLimit(env, request);
    const prompt = typeof body.input.prompt === "string" ? body.input.prompt : "";
    if (!prompt.trim() || prompt.length > 100_000) return json({ error: "A valid prompt is required." }, 400);
    await moderate(env, prompt);
    const reservationId = await reserveAi(env, identity, body.type === "image" ? 10_000 : 100_000);
    const job: HeavyJob = {
      id: crypto.randomUUID(),
      sessionId: identity.id,
      type: body.type,
      input: body.input,
      createdAt: Date.now(),
      expiresAt: identity.expiresAt,
      budgetReservationId: reservationId,
    };
    try {
      await env.JOBS.send(job);
      return json({ success: true, jobId: job.id, status: "queued" }, 202);
    } catch (error) {
      await settleAi(env, identity, reservationId, "release");
      throw error;
    }
  }
  if (path === "/api/audio/transcribe" && request.method === "POST") {
    const size = Number(request.headers.get("Content-Length") || 0);
    if (size > MAX_UPLOAD_BYTES) return json({ error: "Audio exceeds the 25 MB limit." }, 413);
    await assertFeature(env, "audioTranscription");
    await checkTurnstile(env, request, {});
    await consumeIpRateLimit(env, request);
    let audio: ArrayBuffer;
    try {
      audio = await readBoundedBody(request, MAX_UPLOAD_BYTES);
    } catch (error) {
      if (error instanceof Response && error.status === 413) return json({ error: "Audio exceeds the 25 MB limit." }, 413);
      throw error;
    }
    const reservationId = await reserveAi(env, identity, 50_000);
    try {
      await settleAi(env, identity, reservationId, "execute");
      const result = await transcribe(env, audio);
      await settleAi(env, identity, reservationId, "settle");
      const text = typeof result === "string" ? result : JSON.stringify(result);
      await moderate(env, text);
      return json({ success: true, result, provider: "workers-ai" });
    } catch (error) {
      await settleAi(env, identity, reservationId, "release");
      throw error;
    }
  }
  const jobMatch = path.match(/^\/api\/jobs\/([a-zA-Z0-9_-]{1,120})$/);
  if (jobMatch && request.method === "GET") {
    const result = await env.FILES.get(`sessions/${identity.id}/jobs/${jobMatch[1]}`);
    if (!result) return json({ success: true, status: "pending" }, 202);
    return new Response(result.body, { headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store" } });
  }
  if (path === "/api/tts" && request.method === "POST") {
    const body = await readJson(request);
    const text = typeof body.text === "string" ? body.text.trim() : "";
    if (!text || text.length > 10_000) return json({ error: "Text-to-speech requires 1-10000 characters." }, 400);
    await checkTurnstile(env, request, body);
    await assertFeature(env, "textToSpeech");
    await consumeIpRateLimit(env, request);
    await moderate(env, text);
    const audio = await synthesizeSpeech(env, text);
    if (!audio) return json({ error: "Server text-to-speech requires OPENAI_API_KEY; browser speech synthesis is available." }, 503);
    return audio;
  }
  if (path.startsWith("/api/uploads/") && path !== "/api/uploads/proxy-download") return handleUpload(env, request, identity, path);
  if (path === "/api/uploads/proxy-download") return json({ error: "Remote URL proxying is disabled to prevent server-side request forgery." }, 403);
  if (path === "/api/og-preview" && request.method === "GET") {
    const remote = url.searchParams.get("url");
    if (!remote) return json({ error: "URL is required." }, 400);
    try {
      const parsed = new URL(remote);
      if (parsed.protocol !== "https:" || parsed.username || parsed.password) return json({ error: "Only public HTTPS URLs are accepted." }, 400);
      return json({ url: parsed.href, title: parsed.hostname, description: "", image: "" });
    } catch {
      return json({ error: "A valid HTTPS URL is required." }, 400);
    }
  }

  if (path === "/api/chat/sessions" && request.method === "GET") {
    return getBrain(env, identity).fetch(new Request(`https://session-brain/sessions${url.search}`, { method: "GET" }));
  }
  if (path === "/api/chat/sessions" && request.method === "POST") {
    return getBrain(env, identity).fetch(new Request("https://session-brain/sessions", { method: "POST", headers: request.headers, body: JSON.stringify(await readJson(request)) }));
  }
  const sessionRoute = path.match(/^\/api\/chat\/sessions\/([^/]+)(?:\/messages)?$/);
  if (sessionRoute) {
    const internalPath = path.replace(/^\/api\/chat/, "");
    let body: BodyInit | null = null;
    if (request.method === "POST" || request.method === "PUT" || request.method === "PATCH") body = JSON.stringify(await readJson(request));
    return getBrain(env, identity).fetch(new Request(`https://session-brain${internalPath}${url.search}`, { method: request.method, headers: request.headers, body }));
  }
  const pin = path.match(/^\/api\/chat\/messages\/([^/]+)\/(pin|save)$/);
  if (pin && ["PATCH", "POST"].includes(request.method)) {
    return getBrain(env, identity).fetch(new Request(`https://session-brain/messages/${pin[2]}?id=${encodeURIComponent(decodeURIComponent(pin[1]))}`, { method: "POST" }));
  }

  if (path === "/api/user/preferences" && request.method === "GET") return brainRequest(env, identity, "/artifact?key=preferences");
  if (path === "/api/user/preferences" && request.method === "PUT") return brainRequest(env, identity, "/artifact?key=preferences", "PUT", await readJson(request));
  const prefRoute = path.match(/^\/api\/user\/preferences\/(ui-flags|message-feedback|agent-settings\/([^/]+)|agent-theme\/([^/]+))$/);
  if (prefRoute) {
    const body = request.method === "GET" ? undefined : await readJson(request);
    const field = prefRoute[1] === "ui-flags" ? "uiFlags" :
      prefRoute[1] === "message-feedback" ? "messageFeedback" :
      prefRoute[2] ? "agentSettings" : "agentThemes";
    const entry = field === "agentSettings" ? decodeURIComponent(prefRoute[2]) :
      field === "agentThemes" ? decodeURIComponent(prefRoute[3] || "") :
      field === "messageFeedback" && typeof body?.messageId === "string" ? body.messageId : null;
    const key = `preferences&field=${encodeURIComponent(field)}${entry ? `&entry=${encodeURIComponent(entry)}` : ""}`;
    if (request.method === "GET") return brainRequest(env, identity, `/artifact?key=${key}`);
    const method = request.method === "PATCH" ? "PUT" : request.method;
    const value = field === "messageFeedback" ? { feedback: body?.feedback } :
      field === "agentThemes" ? { theme: body?.theme } : body;
    return brainRequest(env, identity, `/artifact?key=${key}`, method, value);
  }
  if (path === "/api/user/memory" && request.method === "GET") return brainRequest(env, identity, "/artifact?key=memory");
  if (path === "/api/user/memory" && request.method === "PUT") return brainRequest(env, identity, "/artifact?key=memory", "PUT", await readJson(request));
  if (path === "/api/live-support/ticket" && request.method === "POST") {
    const body = await readJson(request);
    const ticketId = crypto.randomUUID();
    return brainRequest(env, identity, `/artifact?key=ticket-${ticketId}`, "PUT", { ...body, createdAt: new Date().toISOString() });
  }
  if (path === "/api/status/analytics" && request.method === "GET") {
    const since = Date.now() - 24 * 60 * 60 * 1000;
    const overview = await env.DB.prepare(`SELECT
      COUNT(*) AS totalRequests,
      COALESCE(ROUND(100.0 * SUM(CASE WHEN status < 400 THEN 1 ELSE 0 END) / NULLIF(COUNT(*), 0), 2), 100) AS successRate,
      COALESCE(ROUND(AVG(duration_ms), 2), 0) AS avgResponseTime,
      COUNT(DISTINCT session_id) AS activeUsers
      FROM api_requests WHERE created_at >= ?`)
      .bind(since)
      .first<{ totalRequests: number; successRate: number; avgResponseTime: number; activeUsers: number }>();
    return json({ overview });
  }

  if (path === "/api/agents/files/download" && request.method === "GET") {
    const fileId = url.searchParams.get("fileId") || url.searchParams.get("id");
    if (!fileId || !/^[a-zA-Z0-9_-]{1,120}$/.test(fileId)) return json({ error: "A valid file ID is required." }, 400);
    return handleUpload(env, request, identity, `/api/uploads/file/${encodeURIComponent(fileId)}`);
  }
  if (path.startsWith("/api/agents/files/download")) return json({ error: "File not found." }, 404);
  if (path.startsWith("/api/")) return json({ error: "API endpoint not found." }, 404);
  return json({ error: "Not found." }, 404);
}

async function route(request: Request, env: Env): Promise<Response> {
  if (new URL(request.url).pathname === "/api/uploads/upload" && request.method === "OPTIONS") {
    return new Response(null, { status: 204 });
  }
  const pathname = new URL(request.url).pathname;
  if (pathname === "/api/visitor-intelligence" && request.method === "GET") {
    return visitorIntelligence(request);
  }
  if (!pathname.startsWith("/api/")) return json({ error: "Not found." }, 404);
  const { identity, isNew } = await identityFor(request, env);
  await touchSession(env, identity);
  const startedAt = Date.now();
  let response: Response;
  try {
    response = await handleApi(request, env, identity);
  } catch (error) {
    await recordApiRequest(env, identity.id, error instanceof Response ? error.status : 500, Date.now() - startedAt);
    throw error;
  }
  await recordApiRequest(env, identity.id, response.status, Date.now() - startedAt);
  return withCookie(response, identity, isNew, env);
}

async function recordApiRequest(env: Env, sessionId: string, status: number, durationMs: number): Promise<void> {
  await env.DB.prepare("INSERT INTO api_requests (session_id, status, duration_ms, created_at) VALUES (?, ?, ?, ?)")
    .bind(sessionId, status, Math.max(0, durationMs), Date.now())
    .run();
}

const worker: ExportedHandler<Env> = {
  async fetch(request, env) {
    try {
      return await route(request, env);
    } catch (error) {
      return safeError(error);
    }
  },
};

export default worker;

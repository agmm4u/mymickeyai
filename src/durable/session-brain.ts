import type { Env, SessionIdentity } from "../types";
import { DurableObject } from "cloudflare:workers";

const DAY = 24 * 60 * 60 * 1000;

function copySafeProperties(target: Record<string, unknown>, source: Record<string, unknown>): void {
  for (const [key, value] of Object.entries(source)) {
    if (key !== "__proto__" && key !== "constructor" && key !== "prototype") target[key] = value;
  }
}

export class SessionBrainDO extends DurableObject<Env> {
  private readonly sql: SqlStorage;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY, session_id TEXT NOT NULL, role TEXT NOT NULL, content TEXT NOT NULL,
      created_at INTEGER NOT NULL, is_pinned INTEGER NOT NULL DEFAULT 0,
      is_saved INTEGER NOT NULL DEFAULT 0, metadata TEXT
    )`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS summaries (
      id TEXT PRIMARY KEY, session_id TEXT NOT NULL, content TEXT NOT NULL, created_at INTEGER NOT NULL
    )`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS reminders (
      id TEXT PRIMARY KEY, payload TEXT NOT NULL, due_at INTEGER NOT NULL, status TEXT NOT NULL
    )`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS artifacts (
      id TEXT PRIMARY KEY, session_id TEXT NOT NULL, kind TEXT NOT NULL, name TEXT NOT NULL,
      payload TEXT NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
    )`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS job_checkpoints (
      id TEXT PRIMARY KEY, payload TEXT NOT NULL, updated_at INTEGER NOT NULL
    )`);
    void this.scheduleNextAlarm();
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    try {
      if (url.pathname === "/touch" && request.method === "POST") {
        const identity = await request.json<SessionIdentity>();
        const lifecycle = await this.ctx.storage.get<string>("lifecycle");
        if (lifecycle === "DESTROYED" || Date.now() >= identity.expiresAt) {
          return Response.json({ error: "Session has expired." }, { status: 410 });
        }
        await this.ctx.storage.put("identity", identity);
        if (!lifecycle) await this.ctx.storage.put("lifecycle", "ACTIVE");
        await this.ctx.storage.setAlarm(Math.min(identity.expiresAt, Date.now() + DAY));
        return Response.json({ success: true });
      }
      if (url.pathname === "/sessions" && request.method === "GET") return this.listSessions(url.searchParams.get("agentId"));
      if (url.pathname === "/sessions" && request.method === "POST") return this.createSession(await request.json());
      const sessionMatch = url.pathname.match(/^\/sessions\/([^/]+)(?:\/(messages))?$/);
      if (sessionMatch) return this.sessionRoute(decodeURIComponent(sessionMatch[1]), sessionMatch[2], request);
      if (url.pathname === "/messages/pin" || url.pathname === "/messages/save") return this.toggleMessage(url, url.pathname.endsWith("/pin") ? "is_pinned" : "is_saved");
      if (url.pathname === "/checkpoint" && request.method === "POST") return this.saveCheckpoint(await request.json());
      if (url.pathname === "/artifact") return this.artifactRoute(url, request);
      if (url.pathname === "/purge" && request.method === "POST") return this.purge();
      return Response.json({ error: "Not found" }, { status: 404 });
    } catch (error) {
      console.error("SessionBrainDO request failed", error);
      return Response.json({ error: "Session storage operation failed" }, { status: 500 });
    }
  }

  async alarm(): Promise<void> {
    const identity = await this.ctx.storage.get<SessionIdentity>("identity");
    if (!identity) return;
    if (Date.now() >= identity.expiresAt) {
      await this.ctx.storage.put("lifecycle", "EXPIRED");
      await this.ctx.storage.put("lifecycle", "DRAINING");
      await this.purge(identity.id);
      return;
    }
    await this.processReminders();
    await this.ctx.storage.setAlarm(Math.min(identity.expiresAt, Date.now() + DAY));
  }

  private async scheduleNextAlarm(): Promise<void> {
    const identity = await this.ctx.storage.get<SessionIdentity>("identity");
    if (identity) await this.ctx.storage.setAlarm(Math.min(identity.expiresAt, Date.now() + DAY));
  }

  private listSessions(agentId: string | null): Response {
    const sessions = this.sql.exec(
      `SELECT a.id, a.name, a.payload, a.updated_at AS updatedAt,
        (SELECT COUNT(*) FROM messages m WHERE m.session_id = a.id) AS messageCount
       FROM artifacts a WHERE a.kind = 'chat-session' AND (? IS NULL OR json_extract(a.payload, '$.agentId') = ?)
       ORDER BY a.updated_at DESC`,
      agentId, agentId,
    ).toArray().map((row: any) => ({
      id: row.id,
      name: row.name,
      updatedAt: row.updatedAt,
      messageCount: row.messageCount,
      ...JSON.parse(row.payload),
    }));
    return Response.json({ success: true, sessions });
  }

  private createSession(input: Record<string, any>): Response {
    const id = `session-${crypto.randomUUID()}`;
    const now = Date.now();
    const name = typeof input.name === "string" && input.name.trim() ? input.name.trim().slice(0, 120) : "New Chat";
    const payload = JSON.stringify({ agentId: typeof input.agentId === "string" ? input.agentId.slice(0, 100) : null });
    this.sql.exec(
      "INSERT INTO artifacts (id, session_id, kind, name, payload, created_at, updated_at) VALUES (?, ?, 'chat-session', ?, ?, ?, ?)",
      id, id, name, payload, now, now,
    );
    return Response.json({ success: true, session: { id, name, updatedAt: now } });
  }

  private async sessionRoute(id: string, suffix: string | undefined, request: Request): Promise<Response> {
    if (request.method === "GET") {
      const session = this.sql.exec("SELECT * FROM artifacts WHERE id = ? AND kind = 'chat-session'", id).toArray()[0] as any;
      if (!session) return Response.json({ success: false, error: "Session not found" }, { status: 404 });
      const messages = this.sql.exec("SELECT id, role, content, created_at AS timestamp, is_pinned AS isPinned, is_saved AS isSaved, metadata FROM messages WHERE session_id = ? ORDER BY created_at", id).toArray();
      return Response.json({ success: true, session: { id: session.id, name: session.name, createdAt: session.created_at, updatedAt: session.updated_at, messages: messages.map((message: any) => ({ ...message, metadata: message.metadata ? JSON.parse(message.metadata) : undefined })) } });
    }
    if (request.method === "DELETE") {
      this.sql.exec("DELETE FROM messages WHERE session_id = ?", id);
      this.sql.exec("DELETE FROM artifacts WHERE id = ? AND kind = 'chat-session'", id);
      return Response.json({ success: true });
    }
    if (request.method === "PUT") {
      const input = await request.json<Record<string, unknown>>();
      const name = typeof input.title === "string" ? input.title.trim().slice(0, 120) : "";
      if (!name) return Response.json({ error: "A non-empty title is required" }, { status: 400 });
      this.sql.exec("UPDATE artifacts SET name = ?, updated_at = ? WHERE id = ? AND kind = 'chat-session'", name, Date.now(), id);
      return Response.json({ success: true });
    }
    if (request.method === "POST") {
      const input = await request.json<any>();
      const messages = suffix === "messages" ? input.messages : [input];
      if (!Array.isArray(messages) || messages.length > 100) return Response.json({ error: "Invalid message batch" }, { status: 400 });
      const now = Date.now();
      const saved = [];
      for (const message of messages) {
        if (!message || !["user", "assistant", "system"].includes(message.role) || typeof message.content !== "string") {
          return Response.json({ error: "Invalid message payload" }, { status: 400 });
        }
        const messageId = crypto.randomUUID();
        this.sql.exec("INSERT INTO messages (id, session_id, role, content, created_at, metadata) VALUES (?, ?, ?, ?, ?, ?)", messageId, id, message.role, message.content.slice(0, 100_000), now, message.metadata ? JSON.stringify(message.metadata) : null);
        saved.push({ id: messageId });
      }
      this.sql.exec("UPDATE artifacts SET updated_at = ? WHERE id = ? AND kind = 'chat-session'", now, id);
      return Response.json({ success: true, messages: saved });
    }
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }

  private toggleMessage(url: URL, column: "is_pinned" | "is_saved"): Response {
    const id = url.searchParams.get("id");
    if (!id) return Response.json({ error: "Message ID is required" }, { status: 400 });
    this.sql.exec(`UPDATE messages SET ${column} = CASE ${column} WHEN 0 THEN 1 ELSE 0 END WHERE id = ?`, id);
    return Response.json({ success: true });
  }

  private async artifactRoute(url: URL, request: Request): Promise<Response> {
    const key = url.searchParams.get("key");
    const field = url.searchParams.get("field");
    const entry = url.searchParams.get("entry");
    if (!key || key.length > 160) return Response.json({ error: "A valid artifact key is required" }, { status: 400 });
    if (request.method === "GET") {
      const row = this.sql.exec("SELECT payload FROM artifacts WHERE id = ? AND kind = 'user-data'", key).toArray()[0] as any;
      const data = row ? JSON.parse(row.payload) : {};
      if (!field) return Response.json({ success: true, data });
      const value = data[field];
      return Response.json({ success: true, data: entry ? value?.[entry] : value || {} });
    }
    if (request.method !== "PUT" && request.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405 });
    const incoming = await request.json<Record<string, unknown>>();
    if (JSON.stringify(incoming).length > 100_000) return Response.json({ error: "Payload too large" }, { status: 413 });
    const previous = this.sql.exec("SELECT payload FROM artifacts WHERE id = ? AND kind = 'user-data'", key).toArray()[0] as any;
    const data = { ...(previous ? JSON.parse(previous.payload) : {}) };
    if (field) {
      const target = data[field] && typeof data[field] === "object" ? data[field] : {};
      if (entry) {
        if (entry === "__proto__" || entry === "constructor" || entry === "prototype") {
          return Response.json({ error: "Invalid preference key" }, { status: 400 });
        }
        if (field === "agentThemes") target[entry] = incoming.theme;
        else if (field === "messageFeedback") target[entry] = incoming.feedback;
        else target[entry] = incoming;
      } else {
        copySafeProperties(target, incoming);
      }
      data[field] = target;
    } else {
      copySafeProperties(data, incoming);
    }
    const now = Date.now();
    this.sql.exec(`INSERT INTO artifacts (id, session_id, kind, name, payload, created_at, updated_at)
      VALUES (?, 'user-data', 'user-data', ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at`,
    key, key, JSON.stringify(data), now, now);
    return Response.json({ success: true, data });
  }

  private async saveCheckpoint(input: { id?: string; content?: string; status?: string }): Promise<Response> {
    if (!input.id || !/^[a-zA-Z0-9_-]{1,120}$/.test(input.id) || typeof input.content !== "string" || input.content.length > 500_000) {
      return Response.json({ error: "Invalid stream checkpoint" }, { status: 400 });
    }
    this.sql.exec(`INSERT INTO job_checkpoints (id, payload, updated_at) VALUES (?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at`,
    input.id, JSON.stringify({ content: input.content, status: input.status || "streaming" }), Date.now());
    return Response.json({ success: true });
  }

  private async processReminders(): Promise<void> {
    const due = this.sql.exec("SELECT id FROM reminders WHERE status = 'pending' AND due_at <= ?", Date.now()).toArray() as Array<{ id: string }>;
    for (const reminder of due) this.sql.exec("UPDATE reminders SET status = 'due' WHERE id = ?", reminder.id);
  }

  private async purge(sessionId?: string): Promise<Response> {
    await this.ctx.storage.put("lifecycle", "PURGING");
    if (sessionId) {
      let cursor: string | undefined;
      do {
        const page = await this.env.FILES.list({ prefix: `sessions/${sessionId}/`, cursor, limit: 500 });
        if (page.objects.length) await this.env.FILES.delete(page.objects.map(object => object.key));
        cursor = page.truncated ? page.cursor : undefined;
      } while (cursor);
      await this.env.DB.prepare("DELETE FROM api_requests WHERE session_id = ?").bind(sessionId).run();
      await this.env.DB.prepare("DELETE FROM guest_users WHERE id = ?").bind(sessionId).run();
    }
    this.sql.exec("DELETE FROM messages");
    this.sql.exec("DELETE FROM summaries");
    this.sql.exec("DELETE FROM reminders");
    this.sql.exec("DELETE FROM artifacts");
    this.sql.exec("DELETE FROM job_checkpoints");
    await this.ctx.storage.delete("identity");
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.put("lifecycle", "DESTROYED");
    return Response.json({ success: true });
  }
}

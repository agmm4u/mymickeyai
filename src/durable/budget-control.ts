import { DurableObject } from "cloudflare:workers";
import type { Env } from "../types";

export class BudgetControlDO extends DurableObject<Env> {
  private readonly sql: SqlStorage;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS reservations (
      id TEXT PRIMARY KEY, day TEXT NOT NULL, units INTEGER NOT NULL, status TEXT NOT NULL, updated_at INTEGER NOT NULL
    )`);
    this.sql.exec("CREATE INDEX IF NOT EXISTS reservations_day_idx ON reservations(day, status)");
  }

  async fetch(request: Request): Promise<Response> {
    if (new URL(request.url).pathname === "/signing-key" && request.method === "GET") {
      let key = await this.ctx.storage.get<string>("session-signing-key");
      if (!key) {
        const bytes = crypto.getRandomValues(new Uint8Array(32));
        key = Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
        await this.ctx.storage.put("session-signing-key", key);
      }
      return Response.json({ key });
    }
    if (request.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405 });
    const body = await request.json<{ action: string; id: string; units?: number; limit?: number }>();
    if (!body.id || !/^[a-zA-Z0-9_-]{1,120}$/.test(body.id)) return Response.json({ error: "Invalid reservation ID" }, { status: 400 });
    const today = new Date().toISOString().slice(0, 10);
    const now = Date.now();
    if (body.action === "reserve") {
      const cutoff = new Date(now - 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      this.sql.exec("DELETE FROM reservations WHERE day < ?", cutoff);
      const units = Math.max(1, Math.min(100_000_000, Math.floor(body.units || 1)));
      const limit = Math.max(1, Math.min(1_000_000_000, Math.floor(body.limit || 100)));
      const result = this.ctx.storage.transactionSync(() => {
        const existing = this.sql.exec("SELECT status FROM reservations WHERE id = ?", body.id).toArray()[0] as { status: string } | undefined;
        if (existing) return { ok: true, duplicate: true };
        const row = this.sql.exec("SELECT COALESCE(SUM(units), 0) AS reserved FROM reservations WHERE day = ? AND status IN ('reserved', 'settled')", today).toArray()[0] as { reserved: number };
        if (row.reserved + units > limit) return { ok: false };
        this.sql.exec("INSERT INTO reservations (id, day, units, status, updated_at) VALUES (?, ?, ?, 'reserved', ?)", body.id, today, units, now);
        return { ok: true, duplicate: false };
      });
      return Response.json(result, { status: result.ok ? 200 : 429 });
    }
    if (body.action === "execute") {
      this.sql.exec("UPDATE reservations SET status = 'executing', updated_at = ? WHERE id = ? AND status = 'reserved'", now, body.id);
      return Response.json({ success: true });
    }
    if (body.action === "settle" || body.action === "release") {
      this.sql.exec(
        "UPDATE reservations SET status = ?, updated_at = ? WHERE id = ? AND status IN ('reserved', 'executing')",
        body.action === "settle" ? "settled" : "released",
        now,
        body.id,
      );
      return Response.json({ success: true });
    }
    return Response.json({ error: "Unknown budget operation" }, { status: 400 });
  }
}

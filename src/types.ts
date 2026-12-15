export interface Env {
  AI: Ai;
  DB: D1Database;
  SESSION_BRAIN: DurableObjectNamespace;
  BUDGET_CONTROL: DurableObjectNamespace;
  FILES: R2Bucket;
  CONFIG: KVNamespace;
  JOBS: Queue<HeavyJob>;
  WORKFLOWS?: Workflow<HeavyWorkflowParams>;
  CLOUDFLARE_ACCOUNT_ID: string;
  AI_GATEWAY_ID?: string;
  SESSION_TTL_SECONDS?: string;
  SESSION_SIGNING_KEY?: string;
  OPENAI_API_KEY?: string;
  GEMINI_API_KEY?: string;
  ANTHROPIC_API_KEY?: string;
  XAI_API_KEY?: string;
  MISTRAL_API_KEY?: string;
  TURNSTILE_SECRET?: string;
}

export interface SessionIdentity {
  id: string;
  expiresAt: number;
}

export interface HeavyJob {
  id: string;
  sessionId: string;
  type: "image" | "document" | "video" | "browser";
  input: Record<string, unknown>;
  createdAt: number;
  expiresAt: number;
  budgetReservationId?: string;
}

export interface HeavyWorkflowParams {
  job: HeavyJob;
}

export interface SessionBrainEnv {
  FILES: R2Bucket;
}

export interface AiMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

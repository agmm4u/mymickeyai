import { WorkflowEntrypoint, type WorkflowEvent, type WorkflowStep } from "cloudflare:workers";
import { chat, generateImage, moderate } from "./ai-router";
import type { Env, HeavyJob, HeavyWorkflowParams } from "./types";

interface HeavyEnv extends Env {
  BUDGET_CONTROL: DurableObjectNamespace;
  WORKFLOWS: Workflow<HeavyWorkflowParams>;
}

async function settleBudget(env: HeavyEnv, job: HeavyJob, action: "execute" | "settle" | "release"): Promise<void> {
  if (!job.budgetReservationId) return;
  const stub = env.BUDGET_CONTROL.get(env.BUDGET_CONTROL.idFromName(`budget-${job.sessionId}`));
  const response = await stub.fetch("https://budget-control/settle", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, id: job.budgetReservationId }),
  });
  if (!response.ok) throw new Error("Unable to settle background job budget.");
}

export class HeavyWorkflow extends WorkflowEntrypoint<HeavyEnv, HeavyWorkflowParams> {
  async run(event: WorkflowEvent<HeavyWorkflowParams>, step: WorkflowStep): Promise<unknown> {
    const job = event.payload.job;
    try {
      return await step.do("process-heavy-job", async () => {
      if (Date.now() >= job.expiresAt) throw new Error("The anonymous session expired before this job started.");
      await settleBudget(this.env, job, "execute");
      let output: { success: boolean; type: "image" | "document"; url: string; key: string };
      if (job.type === "image") {
        const prompt = typeof job.input.prompt === "string" ? job.input.prompt : "";
        if (!prompt.trim()) throw new Error("An image prompt is required.");
        await moderate(this.env, prompt);
        const bytes = await generateImage(this.env, prompt);
        await settleBudget(this.env, job, "settle");
        if (Date.now() >= job.expiresAt) throw new Error("The anonymous session expired before image storage.");
        const key = `sessions/${job.sessionId}/${job.id}`;
        await this.env.FILES.put(key, bytes, {
          httpMetadata: { contentType: "image/png" },
          customMetadata: { expiresAt: String(job.createdAt + 72 * 60 * 60 * 1000) },
        });
        output = { success: true, type: "image", url: `/api/uploads/file/${job.id}`, key };
      } else if (job.type === "document") {
        const prompt = typeof job.input.prompt === "string" ? job.input.prompt : "";
        if (!prompt.trim()) throw new Error("A document prompt is required.");
        await moderate(this.env, prompt);
        const result = await chat(this.env, [{ role: "user", content: prompt }], { provider: "workers-ai", maxTokens: 4096 });
        const generated = await result.response.json() as { response: string };
        await settleBudget(this.env, job, "settle");
        if (Date.now() >= job.expiresAt) throw new Error("The anonymous session expired before document storage.");
        const key = `sessions/${job.sessionId}/${job.id}`;
        await this.env.FILES.put(key, generated.response, {
          httpMetadata: { contentType: "text/plain; charset=utf-8" },
          customMetadata: { expiresAt: String(job.createdAt + 72 * 60 * 60 * 1000) },
        });
        output = { success: true, type: "document", url: `/api/uploads/file/${job.id}`, key };
      } else {
        throw new Error(`Unsupported background job type: ${job.type}`);
      }
      await this.env.FILES.put(`sessions/${job.sessionId}/jobs/${job.id}`, JSON.stringify({
        ...output,
        status: "completed",
        completedAt: Date.now(),
      }), {
        httpMetadata: { contentType: "application/json" },
        customMetadata: { expiresAt: String(job.createdAt + 72 * 60 * 60 * 1000) },
      });
      return output;
      });
    } catch (error) {
      try {
        await settleBudget(this.env, job, "release");
      } catch (settlementError) {
        console.error("Could not release background job budget", settlementError);
      }
      if (Date.now() < job.expiresAt) {
        await this.env.FILES.put(`sessions/${job.sessionId}/jobs/${job.id}`, JSON.stringify({
          status: "failed",
          error: error instanceof Error ? error.message : "Background job failed.",
          completedAt: Date.now(),
        }), {
          httpMetadata: { contentType: "application/json" },
          customMetadata: { expiresAt: String(job.expiresAt) },
        });
      }
      throw error;
    }
  }
}

const heavy: ExportedHandler<HeavyEnv> = {
  async fetch() {
    return Response.json({ error: "This worker processes background jobs only." }, { status: 404 });
  },
  async queue(batch, env) {
    for (const message of batch.messages) {
      const job = message.body as HeavyJob;
      try {
        if (!job || !job.id || !job.sessionId) throw new Error("Invalid queue payload.");
        try {
          await env.WORKFLOWS.get(job.id);
          message.ack();
          continue;
        } catch {
          // A workflow that does not exist can be created; creation errors are retried.
        }
        await env.WORKFLOWS.create({ id: job.id, params: { job } });
        message.ack();
      } catch (error) {
        console.error("Unable to start background workflow", error);
        message.retry();
      }
    }
  },
};

export default heavy;

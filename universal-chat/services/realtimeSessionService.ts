/**
 * realtimeSessionService — Secure ephemeral voice session tokens
 */

export const realtimeSessionService = {
    /** Create a new realtime session and get an ephemeral token */
    async create(agentId: string, config: Record<string, unknown> = {}): Promise<{ token: string; wsUrl: string }> {
        const res = await fetch(`/api/agent/${encodeURIComponent(agentId)}/realtime/token`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                ...config,
                systemPrompt: config.instructions,
            }),
        });
        if (!res.ok) {
            const error = await res.json().catch(() => null) as { error?: string } | null;
            throw new Error(error?.error || 'Failed to create realtime session');
        }
        return res.json() as Promise<{ token: string; wsUrl: string }>;
    },
};

export default realtimeSessionService;

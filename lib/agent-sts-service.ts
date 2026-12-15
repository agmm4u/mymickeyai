export const AGENT_VOICE_PROFILES: Record<string, { voiceCharacteristics?: { warmth?: number } }> = {};

export const agentSTSService = {
  async startCall(agentId: string): Promise<{ token: string; wsUrl: string }> {
    const response = await fetch(`/api/agent/${encodeURIComponent(agentId)}/realtime/token`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ agentId }),
    });
    const result = await response.json() as { token?: string; wsUrl?: string; error?: string };
    if (!response.ok || !result.token || !result.wsUrl) {
      throw new Error(result.error || `Voice session could not be started (${response.status}).`);
    }
    return { token: result.token, wsUrl: result.wsUrl };
  },

  endCall(): void {},
};

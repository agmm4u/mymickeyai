import type { SettingsState, CanvasState } from '../types';
import { readApiJson } from '@/lib/api-json';

export const callGemini = async (
  prompt: string,
  settings: SettingsState,
): Promise<{
  text: string;
  isImage?: boolean;
  urls?: string[];
  navigationUrl?: string;
  canvasUpdate?: Partial<CanvasState>;
}> => {
  try {
    const response = await fetch('/api/studio/chat', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: prompt,
        provider: 'gemini',
        systemPrompt: settings.customPrompt,
        settings: {
          model: settings.model,
          temperature: settings.temperature,
          maxTokens: settings.maxTokens,
          provider: 'gemini',
        },
      }),
    });

    const result = await readApiJson<{ response?: string; error?: string }>(response);
    if (!response.ok) throw new Error(result.error || `Chat request failed (${response.status}).`);
    return { text: result.response || 'No response received.' };
  } catch (error) {
    console.error('Gemini backend request failed', error);
    return {
      text: `ERROR: ${error instanceof Error ? error.message : 'The AI request could not be completed.'}`,
    };
  }
};

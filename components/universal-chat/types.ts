export type Message = { id: string; role: 'user' | 'assistant'; text: string; time: number; files?: string[] };
export type Conversation = { id: string; title: string; messages: Message[]; updatedAt: number };
export type PanelKey = 'left' | 'right' | 'top' | 'bottom';
export type PanelState = Record<PanelKey, boolean>;
export type ToastItem = { id: string; message: string; tone: 'success' | 'info' | 'warning' };

import { MessageComposer } from './MessageComposer';
import { MessageList } from './MessageList';
import type { Message } from '../../types';

export function ChatInterface({ messages, model, busy, draft, onDraft, files, onFiles, onRemoveFile, onSend, onVoice, copiedId, onCopy, onFeedback }: {
  messages: Message[]; model: string; busy: boolean; draft: string; onDraft: (value: string) => void; files: File[]; onFiles: (files: File[]) => void; onRemoveFile: (index: number) => void; onSend: () => void; onVoice: () => void; copiedId: string | null; onCopy: (message: Message) => void; onFeedback: () => void;
}) {
  return <main className="chat-interface"><MessageList messages={messages} model={model} busy={busy} copiedId={copiedId} onCopy={onCopy} onFeedback={onFeedback} onSuggestion={onDraft}/><MessageComposer value={draft} onChange={onDraft} files={files} onFiles={onFiles} onRemoveFile={onRemoveFile} onSend={onSend} onVoice={onVoice} disabled={busy}/></main>;
}

import { useRef, type FormEvent, type KeyboardEvent } from 'react';
import { AudioLines, FileText, Paperclip, Plus, Send, X } from 'lucide-react';
import { IconButton } from '../ui/IconButton';

export function MessageComposer({ value, onChange, files, onFiles, onRemoveFile, onSend, onVoice, disabled }: {
  value: string; onChange: (value: string) => void; files: File[]; onFiles: (files: File[]) => void; onRemoveFile: (index: number) => void; onSend: () => void; onVoice: () => void; disabled?: boolean;
}) {
  const input = useRef<HTMLTextAreaElement>(null);
  const submit = (event: FormEvent) => { event.preventDefault(); onSend(); };
  const key = (event: KeyboardEvent<HTMLTextAreaElement>) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); onSend(); } };
  const update = (text: string) => { onChange(text); if (input.current) { input.current.style.height = 'auto'; input.current.style.height = `${Math.min(input.current.scrollHeight, 180)}px`; } };
  return <div className="composer-wrap"><form className="message-composer" onSubmit={submit}>
    {files.length > 0 && <div className="composer-attachments">{files.map((file, index) => <span className="attachment-preview" key={`${file.name}-${index}`}><FileText size={13}/><span>{file.name}</span><button type="button" onClick={() => onRemoveFile(index)} aria-label={`Remove ${file.name}`}><X size={13}/></button></span>)}</div>}
    <textarea ref={input} rows={1} value={value} onChange={e => update(e.target.value)} onKeyDown={key} placeholder="Ask Mickey anything..." aria-label="Write a message" />
    <div className="composer-toolbar"><div className="composer-left-tools"><label className="composer-tool" title="Attach files"><Plus size={17}/><input type="file" multiple hidden onChange={event => { if (event.currentTarget.files) onFiles(Array.from(event.currentTarget.files)); event.currentTarget.value = ''; }}/></label><IconButton label="Open voice interaction" onClick={onVoice} size="small"><AudioLines size={16}/></IconButton><span className="composer-model-note">{value.length ? `${value.length} characters` : 'Shift + Enter for a new line'}</span></div><div className="composer-right-tools"><span className="attachment-count">{files.length ? `${files.length} attached` : 'LOCAL PREVIEW'}</span><button type="submit" className={`composer-send ${value.trim() || files.length ? 'send-ready' : ''}`} aria-label="Send message" disabled={disabled || (!value.trim() && !files.length)}><Send size={15}/></button></div></div>
  </form><div className="composer-disclaimer">Mock responses are local previews. Your future assistant will appear here.</div></div>;
}

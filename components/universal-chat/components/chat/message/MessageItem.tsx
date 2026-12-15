import { lazy, Suspense } from 'react';
import { FileText, Sparkles } from 'lucide-react';
import type { Message } from '../../../types';
import { MessageActions } from './MessageActions';

const MarkdownMessage = lazy(() => import('../MarkdownMessage').then(module => ({ default: module.MarkdownMessage })));

export function MessageItem({ message, model, copied, onCopy, onFeedback }: { message: Message; model: string; copied: boolean; onCopy: () => void; onFeedback: () => void }) {
  const assistant = message.role === 'assistant';
  return <article className={`message-item ${assistant ? 'message-assistant' : 'message-user'}`}>
    <div className={`message-avatar ${assistant ? 'assistant-avatar' : ''}`}>{assistant ? <Sparkles size={15}/> : 'A'}</div>
    <div className="message-body"><div className="message-byline">{assistant ? 'MICKEY' : 'YOU'}{assistant && <span>{model}</span>}<time>{new Date(message.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</time></div>
      {message.files?.length ? <div className="message-attachments">{message.files.map((name, i) => <span key={`${name}-${i}`}><FileText size={13}/>{name}</span>)}</div> : null}
      {message.text && <div className="message-markdown"><Suspense fallback={<p className="markdown-loading">Preparing rich message view…</p>}><MarkdownMessage text={message.text}/></Suspense></div>}
      {assistant && <MessageActions copied={copied} onCopy={onCopy} onFeedback={onFeedback}/>}
    </div>
  </article>;
}

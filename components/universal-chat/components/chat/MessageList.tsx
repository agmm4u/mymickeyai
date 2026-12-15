import { useEffect, useRef } from 'react';
import { ArrowDown, Sparkles } from 'lucide-react';
import type { Message } from '../../types';
import { MessageItem } from './message/MessageItem';

const suggestions = [
  ['✧', 'Explore an idea', 'Help me explore a new idea'],
  ['⌘', 'Draft something', 'Help me draft a thoughtful message'],
  ['◈', 'Understand a topic', 'Explain a complex topic in simple terms'],
  ['↗', 'Plan a project', 'Help me plan a project step by step'],
];
export function MessageList({ messages, model, busy, copiedId, onCopy, onFeedback, onSuggestion }: { messages: Message[]; model: string; busy: boolean; copiedId: string | null; onCopy: (message: Message) => void; onFeedback: () => void; onSuggestion: (text: string) => void }) {
  const end = useRef<HTMLDivElement>(null); const list = useRef<HTMLDivElement>(null); const shouldFollow = useRef(true);
  useEffect(() => { if (shouldFollow.current) end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [messages.length, busy]);
  if (!messages.length) return <div className="welcome-screen"><div className="welcome-orb"><Sparkles size={22}/></div><span className="welcome-eyebrow">INTELLIGENCE, AT YOUR SERVICE</span><h1>Make space for<br/><em>what’s possible.</em></h1><p>A considered workspace for your questions, ideas, and next steps.</p><div className="prompt-grid">{suggestions.map(([icon, title, prompt]) => <button key={title} className="prompt-card" onClick={() => onSuggestion(prompt)}><i>{icon}</i><span><b>{title}</b><small>{prompt}</small></span><ArrowDown size={14}/></button>)}</div></div>;
  return <div className="message-scroll-region" ref={list} onScroll={e => { const node = e.currentTarget; shouldFollow.current = node.scrollHeight - node.scrollTop - node.clientHeight < 110; }}>
    <div className="message-stream">{messages.map(message => <MessageItem key={message.id} message={message} model={model} copied={copiedId === message.id} onCopy={() => onCopy(message)} onFeedback={onFeedback}/>)}{busy && <div className="assistant-thinking"><span className="message-avatar assistant-avatar"><Sparkles size={14}/></span><span>Thinking<span className="thinking-dots"><i/><i/><i/></span></span></div>}<div ref={end}/></div>
  </div>;
}

import { Check, Copy, ThumbsDown, ThumbsUp } from 'lucide-react';
import { IconButton } from '../../ui/IconButton';

export function MessageActions({ copied, onCopy, onFeedback }: { copied: boolean; onCopy: () => void; onFeedback: () => void }) {
  return <div className="message-actions"><IconButton label={copied ? 'Copied' : 'Copy message'} onClick={onCopy} size="small">{copied ? <Check size={14}/> : <Copy size={14}/>}</IconButton><IconButton label="Helpful response" onClick={onFeedback} size="small"><ThumbsUp size={14}/></IconButton><IconButton label="Unhelpful response" onClick={onFeedback} size="small"><ThumbsDown size={14}/></IconButton></div>;
}

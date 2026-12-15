import { useEffect, useRef, useState } from 'react';
import { Command, FolderOpen, History, Maximize2, Mic, Search, Settings2, Sparkles, X } from 'lucide-react';
import type { PanelKey } from '../../types';

const actions: { title: string; detail: string; icon: typeof History; panel?: PanelKey; key?: string }[] = [
  { title: 'Search conversations', detail: 'Jump to a recent conversation', icon: Search, panel: 'left' },
  { title: 'Open settings', detail: 'Adjust your workspace', icon: Settings2, panel: 'right' },
  { title: 'Browse files', detail: 'Explore attached files', icon: FolderOpen, panel: 'right' },
  { title: 'Voice interface', detail: 'Open voice interaction preview', icon: Mic, key: 'voice' },
  { title: 'Toggle fullscreen', detail: 'Expand the workspace', icon: Maximize2, key: 'fullscreen' },
];
export function ActivationOverlay({ onClose, onPanel, onAction }: { onClose: () => void; onPanel: (key: PanelKey) => void; onAction: (key: string) => void }) {
  const [query, setQuery] = useState(''); const input = useRef<HTMLInputElement>(null);
  useEffect(() => { input.current?.focus(); const key = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); }; window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key); }, [onClose]);
  const visible = actions.filter(action => action.title.toLowerCase().includes(query.toLowerCase()));
  return <div className="modal-backdrop command-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}><section className="command-window" role="dialog" aria-modal="true" aria-label="Command palette"><header className="command-search"><Command size={17}/><input ref={input} value={query} onChange={e => setQuery(e.target.value)} placeholder="Search commands and workspace..."/><kbd>ESC</kbd><button aria-label="Close command palette" onClick={onClose}><X size={15}/></button></header><div className="command-label">WORKSPACE ACTIONS</div>{visible.map(action => { const Icon = action.icon; return <button className="command-item" key={action.title} onClick={() => { if (action.panel) onPanel(action.panel); if (action.key) onAction(action.key); onClose(); }}><span><Icon size={15}/></span><span><b>{action.title}</b><small>{action.detail}</small></span><Sparkles size={13}/></button>; })}<footer><span>Navigate with search</span><span><kbd>↵</kbd> to select <b>·</b> <kbd>ESC</kbd> to close</span></footer></section></div>;
}

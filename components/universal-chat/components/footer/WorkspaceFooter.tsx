import { Activity, Wifi } from 'lucide-react';
import { IconButton } from '../ui/IconButton';

export function WorkspaceFooter({ onActivity, onVoice, busy }: { onActivity: () => void; onVoice: () => void; busy: boolean }) {
  return <footer className="workspace-footer"><span className="footer-brand">MICKEY AI <b>·</b> FRONTEND PREVIEW</span><div className="footer-actions"><span className="connection-state"><i className={busy ? 'state-busy' : ''}/>{busy ? 'COMPOSING' : 'SYSTEM READY'}</span><IconButton label="Voice interface" onClick={onVoice} size="small"><Wifi size={15}/></IconButton><IconButton label="Open activity utilities" onClick={onActivity} size="small"><Activity size={15}/></IconButton><span className="footer-shortcuts">⌘⇧K COMMANDS</span></div></footer>;
}

import { ArrowDownToLine, ArrowLeftToLine, ArrowRightToLine, ArrowUpToLine, FolderOpen, History, Layers3, PanelBottom, PanelLeft, PanelRight, PanelTop, Settings2, Sparkles, TerminalSquare } from 'lucide-react';
import type { PanelKey } from '../../types';
import { IconButton } from '../ui/IconButton';

const railItems: Record<PanelKey, { label: string; icon: typeof PanelLeft; closeIcon: typeof ArrowLeftToLine; title: string }> = {
  left: { label: 'Conversation history', icon: History, closeIcon: ArrowLeftToLine, title: 'History' },
  right: { label: 'Workspace tools', icon: Layers3, closeIcon: ArrowRightToLine, title: 'Workspace' },
  top: { label: 'Workspace navigation', icon: PanelTop, closeIcon: ArrowUpToLine, title: 'Workspace' },
  bottom: { label: 'Activity and utilities', icon: PanelBottom, closeIcon: ArrowDownToLine, title: 'Activity' },
};
export function EdgeRail({ panel, open, onToggle, onAction }: { panel: PanelKey; open: boolean; onToggle: () => void; onAction?: (action: string) => void }) {
  const item = railItems[panel]; const Icon = open ? item.closeIcon : item.icon;
  const extras = panel === 'right' ? [{ icon: Settings2, label: 'Settings' }, { icon: FolderOpen, label: 'Files' }, { icon: Sparkles, label: 'Tools' }] : panel === 'top' ? [{ icon: TerminalSquare, label: 'Command palette' }] : [];
  return <div className={`edge-rail edge-rail-${panel}`}>
    <IconButton label={`${open ? 'Close' : 'Open'} ${item.label}`} active={open} onClick={onToggle} className="rail-main">{open ? <Icon size={17}/> : <Icon size={17}/>}</IconButton>
    {extras.map(({ icon: Extra, label }) => <IconButton key={label} label={label} onClick={() => onAction?.(label)} size="small"><Extra size={15}/></IconButton>)}
    <span className="rail-label">{item.title}</span>
  </div>;
}

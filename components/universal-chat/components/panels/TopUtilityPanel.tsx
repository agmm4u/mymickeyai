import { Activity, ChevronRight, Command, Layers3, PanelLeft, PanelRight, Sparkles } from 'lucide-react';
import type { PanelKey } from '../../types';
import { IconButton } from '../ui/IconButton';

export function TopUtilityPanel({ togglePanel, onCommands }: { togglePanel: (key: PanelKey) => void; onCommands: () => void }) {
  return <div className="top-utility-panel"><div className="workspace-breadcrumb"><span className="crumb-icon"><Layers3 size={15}/></span><span><small>WORKSPACE</small><b>Personal space</b></span><ChevronRight size={14}/><span className="crumb-current">Conversation room</span></div><div className="top-utility-actions"><span className="utility-indicator"><Activity size={13}/> SESSION ACTIVE <i/></span><IconButton label="Toggle conversations" onClick={() => togglePanel('left')} size="small"><PanelLeft size={15}/></IconButton><IconButton label="Toggle workspace tools" onClick={() => togglePanel('right')} size="small"><PanelRight size={15}/></IconButton><button className="command-trigger" onClick={onCommands}><Command size={14}/> Commands <kbd>⌘⇧K</kbd></button><span className="utility-spark"><Sparkles size={15}/></span></div></div>;
}

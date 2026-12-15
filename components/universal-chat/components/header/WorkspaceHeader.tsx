import { Check, ChevronDown, CircleHelp, Maximize2, Minimize2, PanelRight, Sparkles, SunMoon } from 'lucide-react';
import { useState } from 'react';
import type { PanelKey } from '../../types';
import { IconButton } from '../ui/IconButton';

export function WorkspaceHeader({ model, setModel, togglePanel, distractionFree, toggleDistractionFree, fullscreen, toggleFullscreen, notify }: {
  model: string; setModel: (model: string) => void; togglePanel: (key: PanelKey) => void; distractionFree: boolean; toggleDistractionFree: () => void; fullscreen: boolean; toggleFullscreen: () => void; notify: (message: string) => void;
}) {
  const [open, setOpen] = useState(false);
  return <header className="workspace-header">
    <div className="header-brand"><span className="brand-symbol"><Sparkles size={15}/></span><span className="brand-name">MICKEY<span> / INTELLIGENCE</span></span><span className="system-status"><i/>LOCAL WORKSPACE</span></div>
    <div className="header-controls">
      <div className="model-wrap"><button className="header-model" onClick={() => setOpen(v => !v)} aria-expanded={open}><span className="model-led"/>{model}<ChevronDown size={14}/></button>{open && <div className="popover model-menu">{['Mickey 1.0', 'Mickey 1.0 mini'].map(item => <button key={item} onClick={() => {setModel(item);setOpen(false)}}><span>{item}</span>{model === item && <Check size={14}/>}</button>)}</div>}</div>
      <span className="header-divider"/>
      <IconButton label="Open workspace tools" onClick={() => togglePanel('right')}><PanelRight size={17}/></IconButton>
      <IconButton label={distractionFree ? 'Exit focus mode' : 'Enter focus mode'} active={distractionFree} onClick={toggleDistractionFree}><SunMoon size={17}/></IconButton>
      <IconButton label={fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'} onClick={toggleFullscreen}>{fullscreen ? <Minimize2 size={17}/> : <Maximize2 size={17}/>}</IconButton>
      <IconButton label="Help and support" onClick={() => {togglePanel('right'); notify('Choose Help in the workspace panel for support and shortcuts.')}}><CircleHelp size={17}/></IconButton>
      <span className="header-avatar">A</span>
    </div>
  </header>;
}

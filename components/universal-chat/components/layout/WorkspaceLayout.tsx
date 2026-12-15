import type { CSSProperties, ReactNode } from 'react';
import type { PanelKey } from '../../types';
import { EdgeRail } from './EdgeRail';
import { ResizeHandle } from './ResizeHandle';
import { NavigationDrawer } from '../sidebar/NavigationDrawer';

type Props = {
  children: ReactNode; left: ReactNode; right: ReactNode; top: ReactNode; bottom: ReactNode;
  panels: Record<PanelKey, boolean>; sizes: { left: number; right: number; top: number; bottom: number };
  toggle: (key: PanelKey) => void; resize: (key: PanelKey, size: number) => void; distractionFree: boolean; onQuickAction: (action: string) => void;
};
export function WorkspaceLayout({ children, left, right, top, bottom, panels, sizes, toggle, resize, distractionFree, onQuickAction }: Props) {
  const style = { '--left-size': `${sizes.left}px`, '--right-size': `${sizes.right}px`, '--top-size': `${sizes.top}px`, '--bottom-size': `${sizes.bottom}px` } as CSSProperties;
  const open = (key: PanelKey) => panels[key] && !distractionFree;
  const mobilePanelOpen = open('left') || open('right');
  return <div className={`workspace-layout ${distractionFree ? 'distraction-free' : ''}`} style={style}>
    {mobilePanelOpen && <button className="mobile-panel-scrim" aria-label="Close side panels" onClick={() => { if (panels.left) toggle('left'); if (panels.right) toggle('right'); }}/>}
    <div className={`top-dock ${open('top') ? 'dock-open' : ''}`}>
      <div className="top-panel-window"><div className="dock-content">{top}</div>{open('top') && <ResizeHandle panel="top" resize={resize}/>}</div>
      <EdgeRail panel="top" open={open('top')} onToggle={() => toggle('top')} onAction={onQuickAction}/>
    </div>
    <div className="workspace-middle">
      <div className={`side-dock side-dock-left ${open('left') ? 'dock-open' : ''}`}>
        <EdgeRail panel="left" open={open('left')} onToggle={() => toggle('left')}/>
        <div className="side-panel-window"><NavigationDrawer open={open('left')}><div className="dock-content">{left}</div></NavigationDrawer>{open('left') && <ResizeHandle panel="left" resize={resize}/>}</div>
      </div>
      <div className="chat-stage">{children}</div>
      <div className={`side-dock side-dock-right ${open('right') ? 'dock-open' : ''}`}>
        <div className="side-panel-window"><div className="dock-content">{right}</div>{open('right') && <ResizeHandle panel="right" resize={resize}/>}</div>
        <EdgeRail panel="right" open={open('right')} onToggle={() => toggle('right')} onAction={onQuickAction}/>
      </div>
    </div>
    <div className={`bottom-dock ${open('bottom') ? 'dock-open' : ''}`}>
      <EdgeRail panel="bottom" open={open('bottom')} onToggle={() => toggle('bottom')}/>
      <div className="bottom-panel-window"><div className="dock-content">{bottom}</div>{open('bottom') && <ResizeHandle panel="bottom" resize={resize}/>}</div>
    </div>
  </div>;
}

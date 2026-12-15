import { useState } from 'react';
import { CircleHelp, Files, Settings2, Sparkles } from 'lucide-react';
import { SettingsPanel } from './SettingsPanel';
import { FileExplorerPanel } from './FileExplorerPanel';
import { HelpSupportPanel } from './HelpSupportPanel';
import { ContextualToolsPanel } from './ContextualToolsPanel';

export type ToolTab = 'settings' | 'files' | 'tools' | 'help';
const tabs: { id: ToolTab; label: string; icon: typeof Settings2 }[] = [{ id: 'settings', label: 'Settings', icon: Settings2 }, { id: 'files', label: 'Files', icon: Files }, { id: 'tools', label: 'Tools', icon: Sparkles }, { id: 'help', label: 'Help', icon: CircleHelp }];
export function WorkspaceToolsPanel({ files, onAddFiles, onNotify, tab: controlledTab, onTab, initialTab = 'settings' }: { files: string[]; onAddFiles: (files: File[]) => void; onNotify: (message: string) => void; tab?: ToolTab; onTab?: (tab: ToolTab) => void; initialTab?: ToolTab }) {
  const [localTab, setLocalTab] = useState<ToolTab>(initialTab); const tab = controlledTab ?? localTab;
  const setTab = (value: ToolTab) => { setLocalTab(value); onTab?.(value); };
  return <aside className="workspace-tools-panel"><nav className="tool-tabs" aria-label="Workspace tools">{tabs.map(({ id, label, icon: Icon }) => <button key={id} onClick={() => setTab(id)} className={tab === id ? 'tab-active' : ''} aria-pressed={tab === id}><Icon size={14}/><span>{label}</span></button>)}</nav><div className="tool-panel-content">{tab === 'settings' ? <SettingsPanel/> : tab === 'files' ? <FileExplorerPanel files={files} onAddFiles={onAddFiles}/> : tab === 'tools' ? <ContextualToolsPanel onNotify={onNotify}/> : <HelpSupportPanel/>}</div></aside>;
}

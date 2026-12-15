import { useCallback, useEffect, useMemo, useState } from 'react';
import { WorkspaceHeader } from './components/header/WorkspaceHeader';
import { WorkspaceFooter } from './components/footer/WorkspaceFooter';
import { ConversationSidebar } from './components/sidebar/ConversationSidebar';
import { WorkspaceLayout } from './components/layout/WorkspaceLayout';
import { ChatInterface } from './components/chat/ChatInterface';
import { WorkspaceToolsPanel, type ToolTab } from './components/panels/WorkspaceToolsPanel';
import { TopUtilityPanel } from './components/panels/TopUtilityPanel';
import { BottomUtilityPanel } from './components/panels/BottomUtilityPanel';
import { ActivationOverlay } from './components/overlays/ActivationOverlay';
import { VoiceInteractionInterface } from './components/voice/VoiceInteractionInterface';
import { ToastViewport } from './components/notifications/ToastViewport';
import { useWorkspaceLayout } from './hooks/useWorkspaceLayout';
import type { Conversation, Message, ToastItem } from './types';
import type { ToolTab as ToolTabType } from './components/panels/WorkspaceToolsPanel';

const createConversation = (): Conversation => ({ id: crypto.randomUUID(), title: 'New conversation', messages: [], updatedAt: Date.now() });
const makeMessage = (role: Message['role'], text: string, files?: string[]): Message => ({ id: crypto.randomUUID(), role, text, files, time: Date.now() });

export default function App() {
  const [chats, setChats] = useState<Conversation[]>(() => [createConversation()]);
  const [activeId, setActiveId] = useState(chats[0].id);
  const [draft, setDraft] = useState('');
  const [draftFiles, setDraftFiles] = useState<File[]>([]);
  const [workspaceFiles, setWorkspaceFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [model, setModel] = useState('Mickey 1.0');
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [toolTab, setToolTab] = useState<ToolTab>('settings');
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const layout = useWorkspaceLayout();
  const active = chats.find(chat => chat.id === activeId) ?? chats[0];
  const messages = active?.messages ?? [];
  const fileNames = useMemo(() => [...new Set(workspaceFiles.map(file => file.name))], [workspaceFiles]);

  const notify = useCallback((message: string, tone: ToastItem['tone'] = 'info') => {
    const id = crypto.randomUUID(); setToasts(current => [...current, { id, message, tone }]);
    window.setTimeout(() => setToasts(current => current.filter(item => item.id !== id)), 3400);
  }, []);
  const dismissToast = (id: string) => setToasts(current => current.filter(item => item.id !== id));
  const updateConversation = (id: string, update: (chat: Conversation) => Conversation) => setChats(current => current.map(chat => chat.id === id ? update(chat) : chat));

  const createChat = () => { const conversation = createConversation(); setChats(current => [conversation, ...current]); setActiveId(conversation.id); setDraft(''); setDraftFiles([]); };
  const selectChat = (id: string) => { setActiveId(id); setDraft(''); setDraftFiles([]); };
  const deleteChat = (id: string) => { const remaining = chats.filter(chat => chat.id !== id); const next = remaining.length ? remaining : [createConversation()]; setChats(next); if (id === activeId) setActiveId(next[0].id); };
  const renameChat = (id: string) => { const current = chats.find(chat => chat.id === id); const title = window.prompt('Rename conversation', current?.title); if (title?.trim()) updateConversation(id, chat => ({ ...chat, title: title.trim() })); };

  const sendMessage = () => {
    if ((!draft.trim() && !draftFiles.length) || busy) return;
    const text = draft.trim(); const files = draftFiles.map(file => file.name); const target = active.id;
    updateConversation(target, chat => ({ ...chat, title: chat.messages.length ? chat.title : (text.slice(0, 36) || files[0] || 'New conversation'), messages: [...chat.messages, makeMessage('user', text, files)], updatedAt: Date.now() }));
    setWorkspaceFiles(current => [...current, ...draftFiles]); setDraft(''); setDraftFiles([]); setBusy(true);
    window.setTimeout(() => { updateConversation(target, chat => ({ ...chat, messages: [...chat.messages, makeMessage('assistant', 'This is a local frontend preview. Your project’s assistant response, connected files, and tools will be mapped in the next phase.\n\n```ts\nconst workspace = "ready for your integration";\n```')], updatedAt: Date.now() })); setBusy(false); }, 850);
  };
  const copyMessage = async (message: Message) => { try { await navigator.clipboard.writeText(message.text); setCopiedId(message.id); window.setTimeout(() => setCopiedId(null), 1400); notify('Message copied to clipboard.', 'success'); } catch { notify('Clipboard access is unavailable.', 'warning'); } };
  const feedback = () => notify('Feedback noted in this preview.', 'success');
  const closeCommandPalette = useCallback(() => setCommandOpen(false), []);
  const openRightTab = (tab: ToolTabType) => { setToolTab(tab); layout.setPanel('right', true); };
  const quickAction = (action: string) => {
    if (action === 'Command palette') { setCommandOpen(true); return; }
    const mapping: Record<string, ToolTab> = { Settings: 'settings', Files: 'files', Tools: 'tools' };
    if (mapping[action]) openRightTab(mapping[action]);
  };
  const handleCommandAction = (action: string) => { if (action === 'voice') setVoiceOpen(true); if (action === 'fullscreen') void layout.toggleFullscreen(); };

  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      const mod = event.metaKey || event.ctrlKey;
      if (!mod) { if (event.key === 'Escape') { if (voiceOpen) setVoiceOpen(false); else if (commandOpen) setCommandOpen(false); } return; }
      if (event.shiftKey && event.key.toLowerCase() === 'k') { event.preventDefault(); setCommandOpen(value => !value); }
      else if (event.shiftKey && event.key.toLowerCase() === 'f') { event.preventDefault(); layout.toggleDistractionFree(); }
      else if (event.shiftKey && event.key === 'Enter') { event.preventDefault(); void layout.toggleFullscreen(); }
      else if (!event.shiftKey && event.key.toLowerCase() === 'k') { event.preventDefault(); createChat(); }
    };
    window.addEventListener('keydown', keydown); return () => window.removeEventListener('keydown', keydown);
  }, [voiceOpen, commandOpen, layout.toggleDistractionFree, layout.toggleFullscreen]);

  return <div className="app-shell">
    <WorkspaceHeader model={model} setModel={setModel} togglePanel={layout.togglePanel} distractionFree={layout.distractionFree} toggleDistractionFree={layout.toggleDistractionFree} fullscreen={layout.fullscreen} toggleFullscreen={() => void layout.toggleFullscreen()} notify={notify}/>
    <WorkspaceLayout panels={layout.layout.panels} sizes={{ left: layout.layout.leftWidth, right: layout.layout.rightWidth, top: layout.layout.topHeight, bottom: layout.layout.bottomHeight }} toggle={layout.togglePanel} resize={layout.resize} distractionFree={layout.distractionFree} onQuickAction={quickAction}
      left={<ConversationSidebar chats={chats} activeId={activeId} onCreate={createChat} onSelect={selectChat} onDelete={deleteChat} onRename={renameChat} onNotify={notify}/>}
      right={<WorkspaceToolsPanel files={fileNames} onAddFiles={files => setWorkspaceFiles(current => [...current, ...files])} onNotify={notify} tab={toolTab} onTab={setToolTab}/>}
      top={<TopUtilityPanel togglePanel={layout.togglePanel} onCommands={() => setCommandOpen(true)}/>}
      bottom={<BottomUtilityPanel messageCount={messages.length} busy={busy} onVoice={() => setVoiceOpen(true)}/>}
    >
      <ChatInterface messages={messages} model={model} busy={busy} draft={draft} onDraft={setDraft} files={draftFiles} onFiles={files => setDraftFiles(current => [...current, ...files])} onRemoveFile={index => setDraftFiles(current => current.filter((_, item) => item !== index))} onSend={sendMessage} onVoice={() => setVoiceOpen(true)} copiedId={copiedId} onCopy={copyMessage} onFeedback={feedback}/>
    </WorkspaceLayout>
    <WorkspaceFooter onActivity={() => layout.togglePanel('bottom')} onVoice={() => setVoiceOpen(true)} busy={busy}/>
    <ToastViewport items={toasts} dismiss={dismissToast}/>
    {voiceOpen && <VoiceInteractionInterface onClose={() => setVoiceOpen(false)} onNotify={message => notify(message)}/>}
    {commandOpen && <ActivationOverlay onClose={closeCommandPalette} onPanel={key => { if (key === 'right') openRightTab('settings'); else layout.setPanel(key, true); }} onAction={handleCommandAction}/>}
  </div>;
}

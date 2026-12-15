import { useEffect, useRef, useState } from 'react';
import { Ellipsis, MessageSquarePlus, Pencil, Search, Sparkles, Trash2 } from 'lucide-react';
import type { Conversation } from '../../types';
import { IconButton } from '../ui/IconButton';

export function ConversationSidebar({ chats, activeId, onCreate, onSelect, onDelete, onRename, onNotify }: {
  chats: Conversation[]; activeId: string; onCreate: () => void; onSelect: (id: string) => void; onDelete: (id: string) => void; onRename: (id: string) => void; onNotify: (message: string) => void;
}) {
  const [search, setSearch] = useState(''); const [menuId, setMenuId] = useState<string | null>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  useEffect(() => { const keydown = (event: KeyboardEvent) => { if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'f') { event.preventDefault(); searchInput.current?.focus(); } }; window.addEventListener('keydown', keydown); return () => window.removeEventListener('keydown', keydown); }, []);
  const filtered = chats.filter(chat => chat.title.toLowerCase().includes(search.toLowerCase()));
  return <aside className="conversation-sidebar">
    <div className="panel-heading"><div><span className="panel-kicker">NAVIGATION</span><h2>Conversations</h2></div><IconButton label="Start a new conversation" onClick={onCreate}><MessageSquarePlus size={17}/></IconButton></div>
    <button className="sidebar-new-chat" onClick={onCreate}><Sparkles size={15}/> New conversation <span>＋</span></button>
    <label className="panel-search"><Search size={14}/><input ref={searchInput} value={search} onChange={e => setSearch(e.target.value)} placeholder="Find a conversation"/><kbd>⌘ F</kbd></label>
    <div className="conversation-list-label">RECENT SESSIONS <span>{filtered.length.toString().padStart(2,'0')}</span></div>
    <div className="conversation-list">{filtered.length ? filtered.map(chat => <div key={chat.id} className={`conversation-row ${activeId === chat.id ? 'conversation-active' : ''}`}>
      <button className="conversation-select" onClick={() => onSelect(chat.id)}><MessageSquarePlus size={14}/><span>{chat.title}</span></button>
      <IconButton label="Conversation actions" onClick={() => setMenuId(menuId === chat.id ? null : chat.id)} size="small" className="conversation-more"><Ellipsis size={16}/></IconButton>
      {menuId === chat.id && <div className="popover conversation-menu"><button onClick={() => {onRename(chat.id);setMenuId(null)}}><Pencil size={13}/>Rename</button><button className="danger" onClick={() => {onDelete(chat.id);setMenuId(null)}}><Trash2 size={13}/>Delete</button></div>}
    </div>) : <p className="no-conversations">No matching sessions.</p>}</div>
    <div className="sidebar-lower"><div className="workspace-profile-card"><span className="profile-emblem"><Sparkles size={15}/></span><span><b>Personal workspace</b><small>Local preview mode</small></span><i/></div><div className="sidebar-user"><span className="user-initial">A</span><span><b>Alex Morgan</b><small>Workspace guest</small></span><IconButton label="Profile options" onClick={() => onNotify('Profile controls will be mapped in a later phase.')} size="small"><Ellipsis size={17}/></IconButton></div></div>
  </aside>;
}

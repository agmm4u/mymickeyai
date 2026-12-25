import React, { useState, useRef, useEffect } from 'react';
import {
  Search,
  Plus,
  MoreVertical,
  Terminal,
  Share2,
  Copy,
  Download,
  Trash2,
  X,
  Edit2,
  Check,
  AlertTriangle,
  Activity,
  Zap,
} from 'lucide-react';
import { ChatSession } from '../types';

interface SidebarProps {
  sessions: ChatSession[];
  onSelect: (id: string) => void;
  onCreate: () => void;
  onDelete: (id: string) => void;
  onRename?: (id: string, newName: string) => void;
  isOpen: boolean;
}

const Sidebar: React.FC<SidebarProps> = ({ sessions, onSelect, onCreate, onDelete, onRename, isOpen }) => {
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const editInputRef = useRef<HTMLInputElement>(null);

  // Focus edit input when editing starts
  useEffect(() => {
    if (editingId && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editingId]);

  // Filter sessions by search query
  const filteredSessions = sessions.filter(s => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    // Search in session name
    if (s.name.toLowerCase().includes(query)) return true;
    // Search in messages
    return s.messages.some(m => m.text.toLowerCase().includes(query));
  });

  const startRename = (e: React.MouseEvent, session: ChatSession) => {
    e.stopPropagation();
    setEditingId(session.id);
    setEditingName(session.name);
    setActiveMenu(null);
  };

  const saveRename = (id: string) => {
    if (editingName.trim() && onRename) {
      onRename(id, editingName.trim());
    }
    setEditingId(null);
    setEditingName('');
  };

  const cancelRename = () => {
    setEditingId(null);
    setEditingName('');
  };

  const handleAction = async (e: React.MouseEvent, id: string, action: string) => {
    e.stopPropagation();
    const session = sessions.find(s => s.id === id);
    if (!session) return;

    switch (action) {
      case 'share':
        navigator.clipboard.writeText(`NEURAL_PROTOCOL_UPLINK_${id}`);
        { const { toast: t } = await import('./Toast'); t.success('Copied', 'Session ID copied to clipboard.'); }
        break;
      case 'copy':
        navigator.clipboard.writeText(JSON.stringify(session, null, 2));
        { const { toast: t } = await import('./Toast'); t.success('Copied', 'Session log copied to clipboard.'); }
        break;
      case 'download':
        const blob = new Blob([JSON.stringify(session, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${session.name}_DATA_BUNDLE.json`;
        a.click();
        break;
      case 'delete':
        setDeleteConfirmId(id);
        break;
    }
    setActiveMenu(null);
  };

  const confirmDelete = (id: string) => {
    onDelete(id);
    setDeleteConfirmId(null);
  };

  return (
    <aside
      className={`workspace-panel workspace-panel--left absolute top-0 left-0 h-full w-[85%] sm:w-64 md:w-72 bg-[#03060a] backdrop-blur-xl border-r border-cyan-500/35 transition-transform duration-500 ease-out z-[100] flex flex-col font-mono text-gray-100 overflow-hidden shadow-[20px_0_80px_rgba(0,240,255,0.14)] ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      {/* Inline Keyframes for Cyberpunk Scanline & Equalizer */}
      <style>{`
        @keyframes sidebarScanline {
          0% { transform: translateY(-100%); }
          100% { transform: translateY(100vh); }
        }
        @keyframes sidebarEq {
          0%, 100% { transform: scaleY(0.3); opacity: 0.6; }
          50% { transform: scaleY(1); opacity: 1; }
        }
        @keyframes sidebarLightSweep {
          0% { transform: translateX(-120%); opacity: 0; }
          18% { opacity: 0.92; }
          82% { opacity: 0.92; }
          100% { transform: translateX(360%); opacity: 0; }
        }
        @media (prefers-reduced-motion: reduce) {
          .sb-motion { animation: none !important; transition: none !important; }
        }
      `}</style>

      {/* Deep Grid & Scanline Overlay */}
      <div
        className="absolute inset-0 pointer-events-none opacity-25"
        style={{
          backgroundImage:
            'linear-gradient(rgba(0,240,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(0,240,255,0.06) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.06]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, #00f0ff 0px, #00f0ff 1px, transparent 1px, transparent 4px)',
        }}
        aria-hidden="true"
      />
      <div
        className="sb-motion absolute left-0 right-0 h-20 pointer-events-none opacity-[0.07] bg-gradient-to-b from-transparent via-cyan-400 to-transparent"
        style={{ animation: 'sidebarScanline 8s linear infinite' }}
        aria-hidden="true"
      />

      {/* TOP HEADER BAR */}
      <div className="relative z-10 flex items-center justify-between px-4 py-3.5 border-b border-cyan-500/25 bg-[#050b12]/90 backdrop-blur-md overflow-hidden">
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] overflow-hidden"
          aria-hidden="true"
        >
          <span
            className="sb-motion block h-full w-1/3 bg-gradient-to-r from-transparent via-emerald-300/95 to-transparent"
            style={{ animation: 'sidebarLightSweep 4.6s ease-in-out infinite' }}
          />
        </div>
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative p-2 rounded-lg bg-emerald-500/10 border border-emerald-400/50 shadow-[0_0_16px_rgba(0,255,136,0.28)] flex-shrink-0">
            <Terminal size={16} className="text-emerald-300 animate-pulse" />
            <span className="absolute -top-0.5 -left-0.5 w-1.5 h-1.5 border-t-2 border-l-2 border-emerald-300" />
            <span className="absolute -bottom-0.5 -right-0.5 w-1.5 h-1.5 border-b-2 border-r-2 border-cyan-300" />
          </div>
          <div className="min-w-0">
            <h2 className="text-emerald-300 font-bold uppercase tracking-[0.2em] text-xs sm:text-sm drop-shadow-[0_0_8px_rgba(0,255,136,0.55)] truncate">
              SESSION_VAULT
            </h2>
            <p className="text-[8px] text-cyan-200/55 uppercase tracking-[0.22em] mt-0.5">
              LOGS: <span className="text-cyan-300">{sessions.length}</span> // ACTIVE
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[9px] px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-400/40 text-emerald-300 font-bold tracking-widest flex-shrink-0">
          <span
            className="sb-motion w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#00ff88] animate-pulse"
            aria-hidden="true"
          />
          LIVE
        </span>
      </div>

      {/* NEW SESSION + SEARCH BAR */}
      <div className="relative z-10 px-4 pt-4 pb-3">
        <div className="flex space-x-2">
          <button
            onClick={onCreate}
            title="New Session"
            className="flex-shrink-0 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 p-2 rounded-lg border border-emerald-400/45 hover:border-emerald-300 transition-all shadow-[0_0_12px_rgba(0,255,136,0.18)] hover:shadow-[0_0_18px_rgba(0,255,136,0.35)]"
          >
            <Plus size={18} />
          </button>
          <div className="relative flex-grow">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-cyan-400/60" />
            <input
              type="text"
              placeholder="Search logs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-8 py-2 text-xs bg-[#070f18]/90 text-cyan-100 placeholder-cyan-500/40 border border-cyan-500/30 rounded-lg focus:outline-none focus:border-emerald-400/70 focus:ring-1 focus:ring-emerald-400/25 font-mono transition-all shadow-[inset_0_0_14px_rgba(0,240,255,0.04)]"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-cyan-400/60 hover:text-cyan-200 transition-colors"
              >
                <X size={12} />
              </button>
            )}
          </div>
        </div>

        {/* Search results indicator */}
        {searchQuery && (
          <div className="mt-2.5 px-2.5 py-1.5 bg-emerald-500/10 border border-emerald-400/30 rounded-lg text-[9px] text-emerald-300 font-mono tracking-wider">
            Found {filteredSessions.length} session{filteredSessions.length !== 1 ? 's' : ''} matching "{searchQuery}"
          </div>
        )}
      </div>

      {/* SESSIONS LIST */}
      <div className="relative z-10 flex-grow overflow-y-auto px-4 pb-4 space-y-2.5 custom-scrollbar">
        {filteredSessions.map(s => (
          <div key={s.id} className="relative group">
            <button
              onClick={() => !editingId && onSelect(s.id)}
              className={`relative w-full text-left flex items-center justify-between p-3.5 rounded-xl border transition-all duration-300 overflow-hidden ${
                s.active
                  ? 'bg-[#07151c]/90 border-emerald-400/55 text-white shadow-[inset_0_0_22px_rgba(0,255,136,0.1),0_0_14px_rgba(0,255,136,0.12)]'
                  : 'bg-[#070f18]/75 border-cyan-500/20 text-cyan-100/60 hover:border-cyan-400/50 hover:bg-[#081522]/85 hover:text-cyan-100'
              }`}
            >
              {/* Corner brackets & live top light-trace for active session */}
              {s.active && (
                <>
                  <div
                    className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] overflow-hidden"
                    aria-hidden="true"
                  >
                    <span
                      className="sb-motion block h-full w-1/3 bg-gradient-to-r from-transparent via-emerald-300/95 to-transparent"
                      style={{ animation: 'sidebarLightSweep 4.2s ease-in-out infinite' }}
                    />
                  </div>
                  <span className="absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 border-emerald-400 pointer-events-none" />
                  <span className="absolute bottom-0 right-0 w-2 h-2 border-b-2 border-r-2 border-cyan-400 pointer-events-none" />
                </>
              )}

              <div className="flex flex-col gap-1 overflow-hidden flex-grow">
                {editingId === s.id ? (
                  <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                    <input
                      ref={editInputRef}
                      type="text"
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') saveRename(s.id);
                        if (e.key === 'Escape') cancelRename();
                      }}
                      className="flex-grow min-w-0 text-[11px] font-bold font-mono uppercase tracking-wider bg-black/70 border border-emerald-400/60 rounded px-2 py-1 text-emerald-300 focus:outline-none"
                    />
                    <button
                      onClick={() => saveRename(s.id)}
                      className="p-1 text-emerald-300 hover:bg-emerald-500/20 rounded"
                    >
                      <Check size={12} />
                    </button>
                    <button
                      onClick={cancelRename}
                      className="p-1 text-red-400 hover:bg-red-500/20 rounded"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ) : (
                  <span
                    className={`text-[11px] font-bold font-mono truncate uppercase tracking-wider ${
                      s.active ? 'text-emerald-200 drop-shadow-[0_0_6px_rgba(0,255,136,0.35)]' : ''
                    }`}
                  >
                    {s.name}
                  </span>
                )}
                <div className="flex items-center gap-2">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      s.active ? 'sb-motion bg-emerald-400 shadow-[0_0_8px_#00ff88] animate-pulse' : 'bg-cyan-900'
                    }`}
                  />
                  <span
                    className={`text-[8px] uppercase font-mono tracking-widest ${
                      s.active ? 'sb-motion text-emerald-300/85 animate-pulse' : 'text-cyan-300/60'
                    }`}
                  >
                    {s.messages.length} pkts
                  </span>
                </div>
              </div>
              {!editingId && (
                <div
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveMenu(activeMenu === s.id ? null : s.id);
                  }}
                  className="p-1 rounded hover:bg-cyan-500/15 transition-colors flex-shrink-0"
                >
                  <MoreVertical size={14} className="text-cyan-400/50 hover:text-cyan-200" />
                </div>
              )}
            </button>

            {/* Session Actions Dropdown */}
            {activeMenu === s.id && (
              <div className="cyber-popover absolute right-0 top-full mt-1.5 w-48 bg-[#050b12]/98 backdrop-blur-md border border-cyan-500/40 rounded-lg shadow-[0_12px_36px_rgba(0,0,0,0.85),0_0_16px_rgba(0,240,255,0.12)] z-[110] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                <div className="px-2.5 py-2 border-b border-cyan-500/20 flex justify-between items-center bg-black/50">
                  <span className="text-[8px] text-cyan-300/70 font-mono tracking-[0.2em] uppercase">
                    Protocol Actions
                  </span>
                  <button
                    onClick={() => setActiveMenu(null)}
                    className="text-cyan-400/60 hover:text-white transition-colors"
                  >
                    <X size={10} />
                  </button>
                </div>
                <div className="p-1 space-y-0.5">
                  <button
                    onClick={(e) => startRename(e, s)}
                    className="w-full flex items-center gap-3 px-3 py-2 text-[10px] text-cyan-100/75 hover:bg-cyan-500/15 hover:text-cyan-200 rounded transition-colors uppercase font-mono"
                  >
                    <Edit2 size={12} /> Rename Session
                  </button>
                  <button
                    onClick={(e) => handleAction(e, s.id, 'share')}
                    className="w-full flex items-center gap-3 px-3 py-2 text-[10px] text-cyan-100/75 hover:bg-emerald-500/15 hover:text-emerald-300 rounded transition-colors uppercase font-mono"
                  >
                    <Share2 size={12} /> Share Uplink
                  </button>
                  <button
                    onClick={(e) => handleAction(e, s.id, 'copy')}
                    className="w-full flex items-center gap-3 px-3 py-2 text-[10px] text-cyan-100/75 hover:bg-cyan-500/15 hover:text-cyan-300 rounded transition-colors uppercase font-mono"
                  >
                    <Copy size={12} /> Copy Manifest
                  </button>
                  <button
                    onClick={(e) => handleAction(e, s.id, 'download')}
                    className="w-full flex items-center gap-3 px-3 py-2 text-[10px] text-cyan-100/75 hover:bg-violet-500/15 hover:text-violet-300 rounded transition-colors uppercase font-mono"
                  >
                    <Download size={12} /> Sync Bundle (ZIP)
                  </button>
                  <button
                    onClick={(e) => handleAction(e, s.id, 'delete')}
                    className="w-full flex items-center gap-3 px-3 py-2 text-[10px] text-red-400/80 hover:bg-red-500/15 hover:text-red-300 rounded transition-colors uppercase font-mono mt-1 border-t border-cyan-500/15 pt-2"
                  >
                    <Trash2 size={12} /> Purge Protocol
                  </button>
                </div>
              </div>
            )}

            {/* Delete Confirmation Modal */}
            {deleteConfirmId === s.id && (
              <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/85 backdrop-blur-sm p-4">
                <div className="cyber-dialog relative w-80 bg-[#060d16] border border-red-500/45 rounded-xl shadow-[0_0_40px_rgba(239,68,68,0.2)] overflow-hidden animate-in fade-in zoom-in-95">
                  <span className="absolute top-0 left-0 w-2.5 h-2.5 border-t-2 border-l-2 border-red-400 pointer-events-none" />
                  <span className="absolute bottom-0 right-0 w-2.5 h-2.5 border-b-2 border-r-2 border-red-400 pointer-events-none" />

                  <div className="p-4 border-b border-red-500/20 bg-gradient-to-r from-red-500/15 to-transparent">
                    <div className="flex items-center gap-3 text-red-300">
                      <AlertTriangle size={18} />
                      <h3 className="font-bold text-xs uppercase tracking-[0.2em]">Confirm Purge</h3>
                    </div>
                  </div>
                  <div className="p-4">
                    <p className="text-cyan-100/70 text-xs leading-relaxed mb-4">
                      Are you sure you want to delete{' '}
                      <span className="text-white font-mono font-bold">"{s.name}"</span>? This action cannot be undone.
                    </p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setDeleteConfirmId(null)}
                        className="flex-1 px-4 py-2 text-[10px] font-bold uppercase tracking-widest bg-[#0a1624] hover:bg-[#0e2033] text-cyan-200 border border-cyan-500/30 rounded-lg transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => confirmDelete(s.id)}
                        className="flex-1 px-4 py-2 text-[10px] font-bold uppercase tracking-widest bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-400/50 rounded-lg hover:shadow-[0_0_16px_rgba(239,68,68,0.3)] transition-all"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* BOTTOM STATUS FOOTER BAR */}
      <div className="relative z-10 px-4 py-3 border-t border-cyan-500/25 bg-[#04080e]/95">
        <div className="flex items-center justify-between text-[8px] text-cyan-300/65 uppercase tracking-[0.2em]">
          <div className="flex items-center gap-1.5">
            <Activity size={11} className="text-emerald-400 animate-pulse" />
            <span>SECURE_FS</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex gap-[3px] items-end h-3">
              {[0.5, 0.9, 0.6, 1, 0.45, 0.8].map((peak, i) => (
                <span
                  key={i}
                  className="sb-motion w-[2px] rounded-sm bg-gradient-to-t from-cyan-500 to-emerald-300"
                  style={{
                    height: `${Math.round(peak * 10)}px`,
                    animation: `sidebarEq ${0.85 + (i % 3) * 0.2}s ease-in-out infinite`,
                    animationDelay: `${i * 80}ms`,
                  }}
                />
              ))}
            </div>
            <span className="text-cyan-400/60">Node_Protocol_v3</span>
            <Zap size={11} className="text-cyan-400 drop-shadow-[0_0_5px_#00f0ff]" />
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
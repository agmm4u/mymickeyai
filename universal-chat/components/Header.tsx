import React from 'react';
import { Columns, Menu, Trash2, ExternalLink, Lock, ChevronRight, HelpCircle, Map, Cpu, Zap } from 'lucide-react';

interface HeaderProps {
  onToggleLeft: () => void;
  onToggleRight: () => void;
  onToggleNav: () => void;
  onToggleFiles?: () => void;
  onToggleMap: () => void;
  onToggleHelp: () => void;
  onClear: () => void;
  onLock: () => void;
  leftOpen: boolean;
  rightOpen: boolean;
  helpOpen: boolean;
  navOpen?: boolean;
  mapOpen?: boolean;
  fileCount?: number;
}

const Header: React.FC<HeaderProps> = ({
  onToggleLeft,
  onToggleRight,
  onToggleNav,
  onToggleFiles,
  onToggleMap,
  onToggleHelp,
  onClear,
  onLock,
  leftOpen,
  rightOpen,
  helpOpen,
  navOpen = false,
  mapOpen = false,
  fileCount = 0
}) => {
  return (
    <header className="relative bg-[#050b12]/95 backdrop-blur-md border-b border-cyan-500/30 px-3 py-2 flex items-center justify-between flex-shrink-0 z-50 font-mono overflow-hidden shadow-[0_8px_28px_rgba(0,240,255,0.08)]">
      {/* Inline Keyframes for Bottom Light-Sweep */}
      <style>{`
        @keyframes headerBottomSweep {
          0% { transform: translateX(-120%); opacity: 0; }
          18% { opacity: 0.9; }
          82% { opacity: 0.9; }
          100% { transform: translateX(360%); opacity: 0; }
        }
        @media (prefers-reduced-motion: reduce) {
          .hd-motion { animation: none !important; }
        }
      `}</style>

      {/* Subtle Bottom Neon Accent Line */}
      <div
        className="absolute inset-x-0 bottom-0 h-[1px] bg-gradient-to-r from-cyan-500/30 via-emerald-400/60 to-violet-500/30 pointer-events-none overflow-hidden"
        aria-hidden="true"
      >
        <span
          className="hd-motion block h-full w-1/3 bg-gradient-to-r from-transparent via-cyan-200/85 to-transparent"
          style={{ animation: 'headerBottomSweep 5s ease-in-out infinite' }}
        />
      </div>

      {/* Left Controls */}
      <div className="relative flex items-center gap-1.5">
        <button
          onClick={onToggleLeft}
          className={`header-control header-control--green p-1.5 rounded-lg border transition-all ${
            leftOpen
              ? 'is-active bg-emerald-500/20 border-emerald-400/70 text-emerald-300 shadow-[0_0_12px_rgba(0,255,136,0.35)]'
              : 'bg-black/40 border-cyan-500/25 text-emerald-300/70 hover:text-emerald-300 hover:border-emerald-400/60 hover:bg-emerald-500/10'
          }`}
          aria-label="Toggle chat history"
          aria-pressed={leftOpen}
          title="Toggle chat history"
        >
          <Columns size={15} strokeWidth={1.65} />
        </button>

        <button
          onClick={onToggleNav}
          className={`header-control header-control--purple p-1.5 rounded-lg border transition-all ${
            navOpen
              ? 'is-active bg-violet-500/20 border-violet-400/70 text-violet-300 shadow-[0_0_12px_rgba(168,85,247,0.35)]'
              : 'bg-black/40 border-cyan-500/25 text-violet-300/70 hover:text-violet-300 hover:border-violet-400/60 hover:bg-violet-500/10'
          }`}
          aria-label="Open navigation"
          aria-pressed={navOpen}
          title="Navigation"
        >
          <Menu size={15} strokeWidth={1.65} />
        </button>

        <button
          onClick={onToggleMap}
          className={`header-control header-control--blue p-1.5 rounded-lg border transition-all ${
            mapOpen
              ? 'is-active bg-cyan-500/20 border-cyan-400/70 text-cyan-200 shadow-[0_0_12px_rgba(0,240,255,0.35)]'
              : 'bg-black/40 border-cyan-500/25 text-cyan-300/70 hover:text-cyan-200 hover:border-cyan-400/60 hover:bg-cyan-500/10'
          }`}
          aria-label="Open map panel"
          aria-pressed={mapOpen}
          title="Open map panel"
        >
          <Map size={15} strokeWidth={1.65} />
        </button>

        <button
          onClick={onClear}
          className="header-control header-control--red p-1.5 rounded-lg border bg-black/40 border-cyan-500/25 text-red-400/70 hover:text-red-300 hover:border-red-400/60 hover:bg-red-500/15 hover:shadow-[0_0_12px_rgba(239,68,68,0.3)] transition-all"
          aria-label="Clear conversation"
          title="Clear conversation"
        >
          <Trash2 size={15} strokeWidth={1.65} />
        </button>

        <button
          onClick={() => window.open('https://mymickey.ai/agents', '_blank')}
          className="header-control header-control--cyan p-1.5 rounded-lg border bg-black/40 border-cyan-500/25 text-cyan-300/75 hover:text-cyan-200 hover:border-cyan-400/70 hover:bg-cyan-500/15 hover:shadow-[0_0_12px_rgba(0,240,255,0.3)] transition-all"
          aria-label="Open My Mickey AI"
          title="Open My Mickey AI"
        >
          <ExternalLink size={15} strokeWidth={1.65} />
        </button>
      </div>

      {/* Center Subtle HUD Readout */}
      <div className="hidden md:flex items-center gap-2 text-[9px] uppercase tracking-[0.22em] text-cyan-300/70 select-none">
        <Cpu size={12} className="text-cyan-400 animate-pulse" />
        <span className="text-cyan-200 font-bold drop-shadow-[0_0_6px_rgba(0,240,255,0.5)]">MY_MICKEY_AI</span>
        <span className="text-cyan-500/40">//</span>
        <span className="text-emerald-400">SYS: ONLINE</span>
        <Zap size={10} className="text-amber-400/80" />
      </div>

      {/* Right Controls */}
      <div className="relative flex items-center gap-1.5 flex-shrink-0">
        <button
          onClick={onToggleHelp}
          className={`header-control header-control--pink p-1.5 rounded-lg border transition-all ${
            helpOpen
              ? 'is-active bg-fuchsia-500/20 border-fuchsia-400/70 text-fuchsia-300 shadow-[0_0_12px_rgba(232,121,249,0.35)]'
              : 'bg-black/40 border-cyan-500/25 text-fuchsia-300/70 hover:text-fuchsia-300 hover:border-fuchsia-400/60 hover:bg-fuchsia-500/10'
          }`}
          aria-label="Help and support"
          aria-pressed={helpOpen}
          title="Help & Support"
        >
          <HelpCircle size={15} strokeWidth={1.65} />
        </button>

        <button
          onClick={onLock}
          className="header-control header-control--amber p-1.5 rounded-lg border bg-black/40 border-cyan-500/25 text-amber-300/70 hover:text-amber-300 hover:border-amber-400/60 hover:bg-amber-500/15 hover:shadow-[0_0_12px_rgba(255,170,0,0.3)] transition-all"
          aria-label="Lock screen"
          title="Lock Screen"
        >
          <Lock size={15} strokeWidth={1.65} />
        </button>

        <button
          onClick={onToggleRight}
          className={`header-control header-control--teal p-1.5 rounded-lg border transition-all ${
            rightOpen
              ? 'is-active bg-cyan-500/20 border-cyan-400/70 text-cyan-200 shadow-[0_0_12px_rgba(0,240,255,0.35)]'
              : 'bg-black/40 border-cyan-500/25 text-cyan-300/70 hover:text-cyan-200 hover:border-cyan-400/60 hover:bg-cyan-500/10'
          }`}
          aria-label="Toggle settings"
          aria-pressed={rightOpen}
          title="Toggle Settings"
        >
          <ChevronRight size={15} strokeWidth={1.65} className={`transition-transform duration-300 ${rightOpen ? 'rotate-180' : ''}`} />
        </button>
      </div>
    </header>
  );
};

export default Header;
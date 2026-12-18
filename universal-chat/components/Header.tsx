
import React from 'react';
import { Columns, Menu, Trash2, ExternalLink, Lock, ChevronRight, HelpCircle, Map } from 'lucide-react';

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
    <header className="bg-[#111]/90 backdrop-blur-md border-b border-gray-700/70 px-3 py-2 flex items-center justify-between flex-shrink-0 z-50">
      <div className="flex items-center gap-1">
        <button
          onClick={onToggleLeft}
          className={`header-control header-control--green ${leftOpen ? 'is-active' : ''}`}
          aria-label="Toggle chat history"
          aria-pressed={leftOpen}
          title="Toggle chat history"
        >
          <Columns size={15} strokeWidth={1.65} />
        </button>

        <button
          onClick={onToggleNav}
          className={`header-control header-control--purple ${navOpen ? 'is-active' : ''}`}
          aria-label="Open navigation"
          aria-pressed={navOpen}
          title="Navigation"
        >
          <Menu size={15} strokeWidth={1.65} />
        </button>

        <button
          onClick={onToggleMap}
          className={`header-control header-control--blue ${mapOpen ? 'is-active' : ''}`}
          aria-label="Open map panel"
          aria-pressed={mapOpen}
          title="Open map panel"
        >
          <Map size={15} strokeWidth={1.65} />
        </button>

        <button
          onClick={onClear}
          className="header-control header-control--red"
          aria-label="Clear conversation"
          title="Clear conversation"
        >
          <Trash2 size={15} strokeWidth={1.65} />
        </button>

        <button
          onClick={() => window.open('https://mymickey.ai/agents', '_blank')}
          className="header-control header-control--cyan"
          aria-label="Open My Mickey AI"
          title="Open My Mickey AI"
        >
          <ExternalLink size={15} strokeWidth={1.65} />
        </button>
      </div>

      <div className="flex items-center gap-1 flex-shrink-0">
        <button
          onClick={onToggleHelp}
          className={`header-control header-control--pink ${helpOpen ? 'is-active' : ''}`}
          aria-label="Help and support"
          aria-pressed={helpOpen}
          title="Help & Support"
        >
          <HelpCircle size={15} strokeWidth={1.65} />
        </button>

        <button
          onClick={onLock}
          className="header-control header-control--amber"
          aria-label="Lock screen"
          title="Lock Screen"
        >
          <Lock size={15} strokeWidth={1.65} />
        </button>

        <button
          onClick={onToggleRight}
          className={`header-control header-control--teal ${rightOpen ? 'is-active' : ''}`}
          aria-label="Toggle settings"
          aria-pressed={rightOpen}
          title="Toggle Settings"
        >
          <ChevronRight size={15} strokeWidth={1.65} className={rightOpen ? 'rotate-180' : ''} />
        </button>
      </div>
    </header>
  );
};

export default Header;

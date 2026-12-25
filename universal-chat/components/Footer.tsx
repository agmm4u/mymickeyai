import React, { useState, useEffect } from 'react';
import { Activity, Zap } from 'lucide-react';

const Footer: React.FC = () => {
  const [currentTime, setCurrentTime] = useState('--:--:--');

  useEffect(() => {
    // Set real time immediately on client mount (avoids hydration mismatch)
    setCurrentTime(new Date().toLocaleTimeString([], { hour12: false }));
    const timer = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString([], { hour12: false }));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <footer className="relative bg-[#04080e]/95 border-t border-cyan-500/30 px-4 py-2 text-[10px] font-mono flex flex-wrap gap-2 justify-between items-center z-50 overflow-hidden shadow-[0_-8px_28px_rgba(0,240,255,0.08)]">
      {/* Inline Keyframes for Equalizer & Top Shimmer */}
      <style>{`
        @keyframes footerEqPulse {
          0%, 100% { transform: scaleY(0.3); opacity: 0.6; }
          50% { transform: scaleY(1); opacity: 1; }
        }
        @keyframes footerShimmer {
          0% { transform: translateX(-120%); opacity: 0; }
          15% { opacity: 0.9; }
          85% { opacity: 0.9; }
          100% { transform: translateX(360%); opacity: 0; }
        }
        @media (prefers-reduced-motion: reduce) {
          .ft-motion { animation: none !important; }
        }
      `}</style>

      {/* Subtle Scanline Glow Line along Top Edge */}
      <div
        className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-cyan-500/20 via-emerald-400/60 to-violet-500/30 pointer-events-none overflow-hidden"
        aria-hidden="true"
      >
        <span
          className="ft-motion block h-full w-1/3 bg-gradient-to-r from-transparent via-cyan-200/85 to-transparent"
          style={{ animation: 'footerShimmer 5.5s linear infinite' }}
        />
      </div>

      {/* Left: Brand & System Status */}
      <div className="relative flex items-center gap-2.5 text-cyan-200/80 uppercase tracking-[0.2em]">
        <Activity size={12} className="text-emerald-400 animate-pulse flex-shrink-0" />
        <span className="truncate">
          My Mickey AI Studio
          <span className="text-cyan-500/40 mx-2 hidden sm:inline">//</span>
          <span className="text-cyan-300/65 hidden sm:inline">TERMINAL: STABLE // PACKETS: OK</span>
        </span>
      </div>

      {/* Right: Connection Pill, Mini Equalizer & Live Grid Clock */}
      <div className="relative flex items-center gap-3 sm:gap-4">
        {/* Mini Live Equalizer Bars */}
        <div className="hidden md:flex items-end gap-[2.5px] h-3" aria-hidden="true">
          {[0.45, 0.85, 0.6, 1, 0.5, 0.9, 0.65, 0.8].map((peak, i) => (
            <span
              key={i}
              className="ft-motion w-[2px] rounded-sm bg-gradient-to-t from-cyan-500 to-emerald-300"
              style={{
                height: `${Math.round(peak * 11)}px`,
                animation: `footerEqPulse ${0.85 + (i % 3) * 0.2}s ease-in-out infinite`,
                animationDelay: `${i * 75}ms`,
                boxShadow: '0 0 5px rgba(0,255,136,0.4)',
              }}
            />
          ))}
        </div>

        {/* Connected Indicator */}
        <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-400/35">
          <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse shadow-[0_0_8px_#00ff88]" />
          <span className="text-emerald-300 font-bold tracking-widest uppercase text-[9px]">
            Connected
          </span>
        </div>

        {/* Live Grid Time */}
        <div className="flex items-center gap-1.5 pl-2 border-l border-cyan-500/25">
          <span className="text-[8px] text-cyan-400/60 tracking-widest hidden sm:inline">GRID</span>
          <span className="text-cyan-200 font-bold tabular-nums tracking-wider drop-shadow-[0_0_6px_rgba(0,240,255,0.5)]">
            {currentTime}
          </span>
        </div>

        <Zap size={12} className="text-cyan-400 drop-shadow-[0_0_6px_#00f0ff] flex-shrink-0" />
      </div>
    </footer>
  );
};

export default Footer;
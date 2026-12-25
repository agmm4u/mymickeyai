import React from 'react';
import { Settings, Sliders, Cpu, RefreshCw, Zap, Activity } from 'lucide-react';
import { SettingsState } from '../types';
import { NEURAL_PRESETS } from '../constants';

interface SettingsPanelProps {
  settings: SettingsState;
  onChange: (settings: SettingsState) => void;
  onApplyPreset: (type: string) => void;
  onReset: () => void;
  isOpen: boolean;
}

const SettingsPanel: React.FC<SettingsPanelProps> = ({ settings, onChange, onApplyPreset, onReset, isOpen }) => {
  // Determine which preset is currently active (if any)
  const activePreset = Object.entries(NEURAL_PRESETS).find(
    ([, p]) => p.prompt === settings.customPrompt && p.temp === settings.temperature
  )?.[0];

  return (
    <aside
      className={`workspace-panel workspace-panel--right absolute top-0 right-0 h-full w-[85%] sm:w-72 md:w-80 bg-[#03060a] backdrop-blur-xl border-l border-cyan-500/35 transition-transform duration-500 ease-out z-[55] flex flex-col font-mono text-gray-100 overflow-hidden shadow-[-20px_0_80px_rgba(0,240,255,0.14)] ${
        isOpen ? 'translate-x-0' : 'translate-x-full'
      }`}
    >
      {/* Inline Keyframes for Cyberpunk Scanline & Equalizer */}
      <style>{`
        @keyframes settingsPanelScanline {
          0% { transform: translateY(-100%); }
          100% { transform: translateY(100vh); }
        }
        @keyframes settingsPanelEq {
          0%, 100% { transform: scaleY(0.3); opacity: 0.6; }
          50% { transform: scaleY(1); opacity: 1; }
        }
        @keyframes settingsLightSweep {
          0% { transform: translateX(-120%); opacity: 0; }
          18% { opacity: 0.9; }
          82% { opacity: 0.9; }
          100% { transform: translateX(360%); opacity: 0; }
        }
        .sp-slider::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          width: 14px;
          height: 14px;
          border-radius: 9999px;
          background: #22d3ee;
          border: 2px solid #e0f2fe;
          box-shadow: 0 0 10px rgba(0, 240, 255, 0.75);
          transition: transform 0.15s ease, box-shadow 0.15s ease;
        }
        .sp-slider:hover::-webkit-slider-thumb,
        .sp-slider:focus::-webkit-slider-thumb,
        .sp-slider:active::-webkit-slider-thumb {
          transform: scale(1.18);
          box-shadow: 0 0 16px rgba(0, 240, 255, 0.95), 0 0 6px rgba(0, 255, 136, 0.7);
        }
        .sp-slider::-moz-range-thumb {
          width: 14px;
          height: 14px;
          border-radius: 9999px;
          background: #22d3ee;
          border: 2px solid #e0f2fe;
          box-shadow: 0 0 10px rgba(0, 240, 255, 0.75);
          transition: transform 0.15s ease, box-shadow 0.15s ease;
        }
        .sp-slider:hover::-moz-range-thumb,
        .sp-slider:focus::-moz-range-thumb,
        .sp-slider:active::-moz-range-thumb {
          transform: scale(1.18);
          box-shadow: 0 0 16px rgba(0, 240, 255, 0.95), 0 0 6px rgba(0, 255, 136, 0.7);
        }
        @media (prefers-reduced-motion: reduce) {
          .sp-motion { animation: none !important; transition: none !important; }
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
        className="sp-motion absolute left-0 right-0 h-20 pointer-events-none opacity-[0.07] bg-gradient-to-b from-transparent via-cyan-400 to-transparent"
        style={{ animation: 'settingsPanelScanline 8s linear infinite' }}
        aria-hidden="true"
      />

      {/* TOP HEADER BAR */}
      <div className="relative z-10 flex items-center justify-between px-4 py-3.5 border-b border-cyan-500/25 bg-[#050b12]/90 backdrop-blur-md overflow-hidden">
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] overflow-hidden"
          aria-hidden="true"
        >
          <span
            className="sp-motion block h-full w-1/3 bg-gradient-to-r from-transparent via-cyan-300/95 to-transparent"
            style={{ animation: 'settingsLightSweep 4.6s ease-in-out infinite' }}
          />
        </div>
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative p-2 rounded-lg bg-cyan-500/10 border border-cyan-400/50 shadow-[0_0_16px_rgba(0,240,255,0.28)] flex-shrink-0">
            <Settings size={16} className="text-cyan-300 animate-spin" style={{ animationDuration: '12s' }} />
            <span className="absolute -top-0.5 -left-0.5 w-1.5 h-1.5 border-t-2 border-l-2 border-cyan-300" />
            <span className="absolute -bottom-0.5 -right-0.5 w-1.5 h-1.5 border-b-2 border-r-2 border-emerald-300" />
          </div>
          <div className="min-w-0">
            <h2 className="text-cyan-300 font-bold uppercase tracking-[0.2em] text-xs sm:text-sm drop-shadow-[0_0_8px_rgba(0,240,255,0.55)] truncate">
              NEURAL_CONFIG
            </h2>
            <p className="text-[8px] text-cyan-200/55 uppercase tracking-[0.22em] mt-0.5">
              CORE: <span className="text-emerald-400">TUNABLE</span> // v2.4.9
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[9px] px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-400/40 text-emerald-300 font-bold tracking-widest flex-shrink-0">
          <span
            className="sp-motion w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#00ff88] animate-pulse"
            aria-hidden="true"
          />
          LIVE
        </span>
      </div>

      {/* SCROLLABLE CONTENT */}
      <div className="relative z-10 flex-grow overflow-y-auto custom-scrollbar p-4 space-y-5 text-xs font-mono">
        {/* Runtime Status HUD Card */}
        <div className="relative p-4 bg-[#070f18]/85 border border-cyan-500/35 rounded-xl shadow-[inset_0_0_24px_rgba(0,240,255,0.06)] space-y-3 overflow-hidden">
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] overflow-hidden"
            aria-hidden="true"
          >
            <span
              className="sp-motion block h-full w-1/3 bg-gradient-to-r from-transparent via-emerald-300/90 to-transparent"
              style={{ animation: 'settingsLightSweep 5.2s ease-in-out 1.2s infinite' }}
            />
          </div>
          <span className="absolute top-0 left-0 w-2.5 h-2.5 border-t-2 border-l-2 border-cyan-400 pointer-events-none" />
          <span className="absolute bottom-0 right-0 w-2.5 h-2.5 border-b-2 border-r-2 border-emerald-400 pointer-events-none" />

          <div className="flex items-center justify-between border-b border-cyan-500/15 pb-2">
            <div className="flex items-center gap-2">
              <Cpu size={13} className="text-cyan-300 animate-pulse" />
              <h3 className="text-cyan-300 font-bold uppercase tracking-[0.2em] text-[9px]">Engine State</h3>
            </div>
            <span className="text-[8px] text-cyan-400/50 tracking-widest">SYS_OK</span>
          </div>

          <div className="grid grid-cols-2 gap-y-2 text-[9px]">
            <span className="text-cyan-200/50 uppercase tracking-wider">Status:</span>
            <span className="text-emerald-300 font-bold flex items-center gap-1.5">
              <span className="sp-motion w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#00ff88] animate-pulse inline-block" />
              ACTIVE
            </span>
            <span className="text-cyan-200/50 uppercase tracking-wider">Context:</span>
            <span className="text-cyan-200 font-bold">{(settings.maxTokens / 1024).toFixed(1)}k PKTS</span>
            <span className="text-cyan-200/50 uppercase tracking-wider">Volatility:</span>
            <span className="text-amber-300 font-bold">{settings.temperature}</span>
            <span className="text-cyan-200/50 uppercase tracking-wider">Mode:</span>
            <span className="text-violet-300 font-bold truncate">{settings.workspaceMode}</span>
          </div>
        </div>

        {/* Persona / System Prompt */}
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <h3 className="text-emerald-300 font-bold uppercase text-[9px] tracking-[0.2em]">| System Directive</h3>
            <span className="text-[8px] px-1.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-300/80">
              EDITABLE
            </span>
          </div>
          <div className="relative">
            <textarea
              value={settings.customPrompt}
              onChange={(e) => onChange({ ...settings, customPrompt: e.target.value })}
              rows={5}
              className="w-full bg-[#070f18]/90 border border-emerald-500/30 rounded-xl p-3 text-cyan-100/85 placeholder-cyan-500/35 focus:border-cyan-400/70 focus:outline-none focus:ring-1 focus:ring-cyan-400/25 resize-none text-[10px] leading-relaxed transition-all shadow-[inset_0_0_18px_rgba(0,255,136,0.04)]"
              placeholder="Input system instructions..."
            />
          </div>
        </div>

        {/* Neural Presets */}
        <div className="space-y-2.5">
          <h3 className="text-amber-300 font-bold uppercase text-[9px] tracking-[0.2em]">| Quick Presets</h3>
          <div className="grid grid-cols-2 gap-2">
            {Object.keys(NEURAL_PRESETS).map((t) => {
              const isActive = activePreset === t;
              return (
                <button
                  key={t}
                  onClick={() => onApplyPreset(t)}
                  className={`group relative text-[9px] uppercase p-2.5 rounded-lg border transition-all font-bold tracking-[0.16em] overflow-hidden active:scale-[0.98] ${
                    isActive
                      ? 'border-cyan-400/85 bg-cyan-500/20 text-cyan-200 shadow-[0_0_18px_rgba(0,240,255,0.38)]'
                      : 'border-cyan-500/25 bg-[#070f18]/80 text-cyan-200/55 hover:border-cyan-400/70 hover:bg-cyan-500/12 hover:text-cyan-200 hover:shadow-[0_0_14px_rgba(0,240,255,0.28)] active:shadow-[0_0_20px_rgba(0,240,255,0.45)]'
                  }`}
                >
                  <span
                    className="sp-motion pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 skew-x-[-20deg] bg-gradient-to-r from-transparent via-cyan-200/20 to-transparent -translate-x-full group-hover:translate-x-[400%] transition-transform duration-700 ease-out"
                    aria-hidden="true"
                  />
                  {isActive && (
                    <span className="absolute top-0 left-0 w-1.5 h-1.5 border-t-2 border-l-2 border-cyan-300" />
                  )}
                  {t}
                </button>
              );
            })}
          </div>
        </div>

        {/* Precision Sliders */}
        <div className="space-y-4 pt-1">
          <div className="relative p-3.5 rounded-xl bg-[#070f18]/85 border border-amber-500/30 shadow-[inset_0_0_18px_rgba(255,170,0,0.04)] space-y-3">
            <div className="flex justify-between items-center">
              <label className="text-amber-200/80 uppercase text-[9px] tracking-[0.2em] flex items-center gap-2">
                <Sliders size={11} className="text-amber-300" /> Volatility
              </label>
              <span className="text-amber-300 font-bold tabular-nums drop-shadow-[0_0_6px_rgba(255,170,0,0.55)]">
                {settings.temperature}
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="2"
              step="0.1"
              value={settings.temperature}
              onChange={(e) => onChange({ ...settings, temperature: parseFloat(e.target.value) })}
              className="sp-slider w-full accent-cyan-400 h-1.5 bg-gradient-to-r from-cyan-950 via-cyan-800/70 to-amber-500/40 rounded-lg appearance-none cursor-pointer transition-shadow hover:shadow-[0_0_12px_rgba(0,240,255,0.45)] focus:outline-none focus:shadow-[0_0_14px_rgba(0,240,255,0.65)]"
            />
            <div className="flex justify-between text-[8px] text-cyan-500/50 tracking-widest">
              <span>0.0 PRECISE</span>
              <span>1.0 BALANCED</span>
              <span>2.0 CREATIVE</span>
            </div>
          </div>

          <div className="relative p-3.5 rounded-xl bg-[#070f18]/85 border border-emerald-500/30 shadow-[inset_0_0_18px_rgba(0,255,136,0.04)] space-y-2">
            <div className="flex justify-between items-center">
              <label className="text-emerald-200/80 uppercase text-[9px] tracking-[0.2em] flex items-center gap-2">
                <Zap size={11} className="text-emerald-300" /> Output Limit
              </label>
              <span className="text-emerald-300 font-bold text-[9px] tracking-widest px-1.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-400/35">
                AUTO
              </span>
            </div>
            <p className="text-[9px] text-cyan-200/55 leading-relaxed">
              Each provider&apos;s native max is used automatically. If a response hits the limit, another provider continues seamlessly.
            </p>
          </div>
        </div>

        {/* Agent Name / Protocol ID */}
        <div className="space-y-2 pt-3 border-t border-cyan-500/20">
          <label className="text-violet-300/85 uppercase text-[9px] font-bold tracking-[0.2em] block">
            | Agent Name
          </label>
          <input
            type="text"
            value={settings.agentName}
            onChange={(e) => onChange({ ...settings, agentName: e.target.value })}
            className="w-full bg-[#070f18]/90 border border-violet-500/35 rounded-lg p-2.5 text-cyan-100 focus:border-cyan-400/70 focus:ring-1 focus:ring-cyan-400/25 outline-none text-[10px] uppercase font-bold tracking-[0.18em] transition-all"
          />
        </div>
      </div>

      {/* BOTTOM ACTION + STATUS FOOTER */}
      <div className="relative z-10 p-4 border-t border-cyan-500/25 bg-[#04080e]/95 space-y-3">
        <button
          onClick={onReset}
          className="w-full p-3 rounded-lg border border-red-500/45 bg-red-500/10 hover:bg-red-500/20 hover:border-red-400 hover:shadow-[0_0_20px_rgba(239,68,68,0.3)] text-red-300 text-[10px] font-bold uppercase tracking-[0.22em] transition-all flex items-center justify-center gap-2 group"
        >
          <RefreshCw size={13} className="group-hover:rotate-180 transition-transform duration-700" />
          Factory Wipe
        </button>

        <div className="flex items-center justify-between pt-1 border-t border-cyan-500/15">
          <div className="flex items-center gap-1.5 text-[8px] text-cyan-300/65 uppercase tracking-[0.2em]">
            <Activity size={11} className="text-emerald-400 animate-pulse" />
            <span>CONFIG: SYNCED</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex gap-[3px] items-end h-3">
              {[0.5, 0.9, 0.6, 1, 0.45, 0.8].map((peak, i) => (
                <span
                  key={i}
                  className="sp-motion w-[2px] rounded-sm bg-gradient-to-t from-cyan-500 to-emerald-300"
                  style={{
                    height: `${Math.round(peak * 10)}px`,
                    animation: `settingsPanelEq ${0.85 + (i % 3) * 0.2}s ease-in-out infinite`,
                    animationDelay: `${i * 80}ms`,
                  }}
                />
              ))}
            </div>
            <Zap size={11} className="text-cyan-400 drop-shadow-[0_0_5px_#00f0ff]" />
          </div>
        </div>
      </div>
    </aside>
  );
};

export default SettingsPanel;
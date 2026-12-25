import React, { useEffect, useState } from 'react';
import {
  ArrowUp,
  Clock3,
  Cpu,
  Globe2,
  Languages,
  MapPin,
  Monitor,
  Network,
  ShieldCheck,
  Wifi,
  type LucideIcon,
} from 'lucide-react';

interface OverlayProps {
  active: boolean;
  onActivate: () => void;
  agentName?: string;
}

interface VisitorNetworkInfo {
  ip: string | null;
  ipVersion: string | null;
  countryCode: string | null;
  region: string | null;
  regionCode: string | null;
  city: string | null;
  timezone: string | null;
  asn: number | null;
  isp: string | null;
  httpProtocol: string | null;
  secure: boolean;
}

interface BrowserConnection {
  effectiveType?: string;
  downlink?: number;
  saveData?: boolean;
}

interface NavigatorWithDiagnostics extends Navigator {
  connection?: BrowserConnection;
  deviceMemory?: number;
  userAgentData?: {
    mobile?: boolean;
    platform?: string;
  };
}

interface LocalDiagnostics {
  browser: string;
  operatingSystem: string;
  deviceType: string;
  screen: string;
  viewport: string;
  language: string;
  timezone: string;
  cores: string;
  memory: string;
  pixelRatio: string;
  touch: string;
  connection: string;
}

interface VisitorSection {
  label: string;
  value: string;
  detail: string;
  flag?: string;
  tone: 'cyan' | 'green' | 'amber' | 'purple' | 'pink';
  Icon: LucideIcon;
}

const initialNetworkInfo: VisitorNetworkInfo = {
  ip: null,
  ipVersion: null,
  countryCode: null,
  region: null,
  regionCode: null,
  city: null,
  timezone: null,
  asn: null,
  isp: null,
  httpProtocol: null,
  secure: false,
};

function identifyBrowser(userAgent: string): string {
  if (/Edg\//i.test(userAgent)) return 'Microsoft Edge';
  if (/OPR\/|Opera/i.test(userAgent)) return 'Opera';
  if (/Firefox\//i.test(userAgent)) return 'Mozilla Firefox';
  if (/CriOS\//i.test(userAgent)) return 'Chrome for iOS';
  if (/Chrome\//i.test(userAgent)) return 'Google Chrome';
  if (/Safari\//i.test(userAgent)) return 'Safari';
  return 'Browser not identified';
}

function collectLocalDiagnostics(): LocalDiagnostics {
  const nav = navigator as NavigatorWithDiagnostics;
  const userAgent = nav.userAgent;
  const platform = nav.userAgentData?.platform || nav.platform || userAgent;
  const isMobile = nav.userAgentData?.mobile ?? /Android|iPhone|iPod|Mobile/i.test(userAgent);
  const isTablet = /iPad|Tablet/i.test(userAgent);
  const connection = nav.connection;
  const connectionDetails = [
    connection?.effectiveType?.toUpperCase(),
    typeof connection?.downlink === 'number' ? `${connection.downlink} Mbps` : null,
    connection?.saveData ? 'data saver' : null,
  ].filter(Boolean);

  return {
    browser: identifyBrowser(userAgent),
    operatingSystem: /Windows/i.test(platform) ? 'Windows'
      : /Android/i.test(platform) ? 'Android'
        : /iPhone|iPad|iPod|iOS/i.test(platform) ? 'iOS'
          : /Mac/i.test(platform) ? 'macOS'
            : /Linux/i.test(platform) ? 'Linux'
              : /CrOS/i.test(platform) ? 'ChromeOS'
                : 'Operating system not identified',
    deviceType: isTablet ? 'Tablet' : isMobile ? 'Mobile' : 'Desktop',
    screen: `${window.screen.width} × ${window.screen.height}`,
    viewport: `${window.innerWidth} × ${window.innerHeight}`,
    language: nav.languages?.slice(0, 3).join(', ') || nav.language || 'Not exposed',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Timezone not exposed',
    cores: nav.hardwareConcurrency ? `${nav.hardwareConcurrency} logical cores` : 'Not exposed',
    memory: nav.deviceMemory ? `~${nav.deviceMemory} GB` : 'Not exposed',
    pixelRatio: `${window.devicePixelRatio || 1}×`,
    touch: nav.maxTouchPoints > 0 ? `Available · ${nav.maxTouchPoints} points` : 'Not detected',
    connection: connectionDetails.join(' · ') || 'Not exposed by browser',
  };
}

function countryName(code: string | null, language: string): string {
  if (!code) return 'Unavailable';
  try {
    return new Intl.DisplayNames([language], { type: 'region' }).of(code) || code;
  } catch {
    return code;
  }
}

function countryFlag(code: string | null): string {
  if (!code || !/^[A-Z]{2}$/.test(code)) return '';
  return String.fromCodePoint(...Array.from(code, char => 127397 + char.charCodeAt(0)));
}

function createVisitorSections(
  edge: VisitorNetworkInfo | null,
  local: LocalDiagnostics,
  now: Date,
): VisitorSection[] {
  const language = local.language.split(',')[0] || 'en';
  const location = [
    edge?.city,
    edge?.region,
    countryName(edge?.countryCode ?? null, language),
  ].filter((part): part is string => Boolean(part)).join(', ');
  const localTime = new Intl.DateTimeFormat(language, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    timeZone: local.timezone,
  }).format(now);
  const localDate = new Intl.DateTimeFormat(language, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: local.timezone,
  }).format(now);

  return [
    {
      label: 'PUBLIC ADDRESS',
      value: edge?.ip || 'Unavailable',
      detail: edge?.ipVersion || 'IP version unavailable',
      tone: 'cyan',
      Icon: Network,
    },
    {
      label: 'GEO LOCATION',
      value: location || 'Location unavailable',
      detail: [edge?.regionCode, edge?.countryCode, edge?.timezone].filter(Boolean).join(' · ') || 'Coarse edge location',
      flag: countryFlag(edge?.countryCode ?? null),
      tone: 'green',
      Icon: MapPin,
    },
    {
      label: 'CARRIER / NETWORK',
      value: edge?.isp || 'Network provider unavailable',
      detail: edge?.asn ? `AS${edge.asn}` : 'ASN unavailable',
      tone: 'purple',
      Icon: Globe2,
    },
    {
      label: 'LOCAL TIME',
      value: localTime,
      detail: `${localDate} · ${local.timezone}`,
      tone: 'amber',
      Icon: Clock3,
    },
    {
      label: 'BROWSER / DEVICE',
      value: local.browser,
      detail: `${local.operatingSystem} · ${local.deviceType}`,
      tone: 'pink',
      Icon: Monitor,
    },
    {
      label: 'DEVICE PROFILE',
      value: `${local.screen}px · ${local.pixelRatio} DPR`,
      detail: `${local.cores} · ${local.memory}`,
      tone: 'cyan',
      Icon: Cpu,
    },
    {
      label: 'LANGUAGE / VIEWPORT',
      value: local.language,
      detail: `${local.viewport} · Touch ${local.touch}`,
      tone: 'amber',
      Icon: Languages,
    },
    {
      label: 'CONNECTION',
      value: edge?.httpProtocol || 'Protocol unavailable',
      detail: `${local.connection} · ${edge?.secure ? 'HTTPS secure' : 'Security status unavailable'}`,
      tone: 'green',
      Icon: Wifi,
    },
    {
      label: 'PRIVACY STATUS',
      value: edge?.secure ? 'Encrypted transport' : 'Security status unavailable',
      detail: 'Temporary diagnostics · no fingerprint stored',
      tone: 'purple',
      Icon: ShieldCheck,
    },
  ];
}

const TONE_STYLES: Record<
  VisitorSection['tone'],
  { border: string; corner: string; heading: string; value: string; badge: string; glow: string }
> = {
  cyan: {
    border: 'border-cyan-500/35 hover:border-cyan-400/75',
    corner: 'border-cyan-400',
    heading: 'text-cyan-300/80',
    value: 'text-cyan-200 drop-shadow-[0_0_8px_rgba(0,240,255,0.55)]',
    badge: 'bg-cyan-500/10 border-cyan-400/30 text-cyan-300',
    glow: 'shadow-[inset_0_0_24px_rgba(0,240,255,0.06)]',
  },
  green: {
    border: 'border-emerald-500/35 hover:border-emerald-400/75',
    corner: 'border-emerald-400',
    heading: 'text-emerald-300/80',
    value: 'text-emerald-200 drop-shadow-[0_0_8px_rgba(0,255,136,0.55)]',
    badge: 'bg-emerald-500/10 border-emerald-400/30 text-emerald-300',
    glow: 'shadow-[inset_0_0_24px_rgba(0,255,136,0.06)]',
  },
  amber: {
    border: 'border-amber-500/35 hover:border-amber-400/75',
    corner: 'border-amber-400',
    heading: 'text-amber-300/80',
    value: 'text-amber-200 drop-shadow-[0_0_8px_rgba(255,170,0,0.55)]',
    badge: 'bg-amber-500/10 border-amber-400/30 text-amber-300',
    glow: 'shadow-[inset_0_0_24px_rgba(255,170,0,0.06)]',
  },
  purple: {
    border: 'border-violet-500/35 hover:border-violet-400/75',
    corner: 'border-violet-400',
    heading: 'text-violet-300/80',
    value: 'text-violet-200 drop-shadow-[0_0_8px_rgba(168,85,247,0.55)]',
    badge: 'bg-violet-500/10 border-violet-400/30 text-violet-300',
    glow: 'shadow-[inset_0_0_24px_rgba(168,85,247,0.07)]',
  },
  pink: {
    border: 'border-fuchsia-500/35 hover:border-fuchsia-400/75',
    corner: 'border-fuchsia-400',
    heading: 'text-fuchsia-300/80',
    value: 'text-fuchsia-200 drop-shadow-[0_0_8px_rgba(232,121,249,0.55)]',
    badge: 'bg-fuchsia-500/10 border-fuchsia-400/30 text-fuchsia-300',
    glow: 'shadow-[inset_0_0_24px_rgba(232,121,249,0.07)]',
  },
};

const LedText: React.FC<{ text: string; className?: string }> = ({ text, className }) => (
  <span className={className}>
    {Array.from(text).map((character, index) => (
      <span
        className="visitor-led-char"
        key={`${index}-${character}`}
        style={{ animationDelay: `${-Math.min(index, 60) * 22}ms` }}
      >
        {character}
      </span>
    ))}
  </span>
);

const Overlay: React.FC<OverlayProps> = ({ active, onActivate }) => {
  const [networkInfo, setNetworkInfo] = useState(initialNetworkInfo);
  const [networkUnavailable, setNetworkUnavailable] = useState(false);
  const [diagnostics, setDiagnostics] = useState<LocalDiagnostics | null>(null);
  const [sections, setSections] = useState<VisitorSection[]>([]);
  const [visibleSectionCount, setVisibleSectionCount] = useState(0);
  const [typedCharacters, setTypedCharacters] = useState(0);
  const [sequenceComplete, setSequenceComplete] = useState(false);
  const [localDate, setLocalDate] = useState<Date | null>(null);

  useEffect(() => {
    if (!active) return;

    let cancelled = false;
    let edgeData: VisitorNetworkInfo | null = null;
    let edgeResolved = false;
    const abortController = new AbortController();
    const initialDiagnostics = collectLocalDiagnostics();
    setNetworkInfo(initialNetworkInfo);
    setNetworkUnavailable(false);
    setDiagnostics(initialDiagnostics);
    setSections([]);
    setVisibleSectionCount(0);
    setTypedCharacters(0);
    setSequenceComplete(false);
    setLocalDate(new Date());

    const updateClock = () => setLocalDate(new Date());
    const updateDiagnostics = () => {
      const currentDiagnostics = collectLocalDiagnostics();
      setDiagnostics(currentDiagnostics);
      if (edgeResolved) setSections(createVisitorSections(edgeData, currentDiagnostics, new Date()));
    };
    const clockInterval = window.setInterval(updateClock, 1000);
    window.addEventListener('resize', updateDiagnostics);

    fetch('/api/visitor-intelligence', {
      method: 'GET',
      cache: 'no-store',
      credentials: 'omit',
      headers: { Accept: 'application/json' },
      signal: abortController.signal,
    })
      .then(async response => {
        if (!response.ok) return null;
        return await response.json() as VisitorNetworkInfo;
      })
      .catch(() => null)
      .then(data => {
        if (cancelled) return;
        edgeData = data;
        edgeResolved = true;
        setNetworkInfo(data || initialNetworkInfo);
        setNetworkUnavailable(!data);
        const currentDiagnostics = collectLocalDiagnostics();
        setDiagnostics(currentDiagnostics);
        setSections(createVisitorSections(data, currentDiagnostics, new Date()));
      });

    return () => {
      cancelled = true;
      abortController.abort();
      window.clearInterval(clockInterval);
      window.removeEventListener('resize', updateDiagnostics);
    };
  }, [active]);

  useEffect(() => {
    if (!active || sections.length === 0) return;

    let cancelled = false;
    const revealSections = async () => {
      setVisibleSectionCount(0);
      setTypedCharacters(0);
      setSequenceComplete(false);
      for (let index = 0; index < sections.length; index += 1) {
        if (cancelled) return;
        const section = sections[index];
        setVisibleSectionCount(index + 1);
        setTypedCharacters(0);
        const characterCount = section.label.length + section.value.length + section.detail.length;
        for (let count = 1; count <= characterCount; count += 1) {
          await new Promise(resolve => window.setTimeout(resolve, 5));
          if (cancelled) return;
          setTypedCharacters(count);
        }
        await new Promise(resolve => window.setTimeout(resolve, 35));
      }
      if (!cancelled) setSequenceComplete(true);
    };

    void revealSections();
    return () => { cancelled = true; };
  }, [active, sections]);

  const language = diagnostics?.language.split(',')[0] || 'en';
  const timezone = diagnostics?.timezone || 'Detecting local timezone…';
  const timeFormatter = new Intl.DateTimeFormat(language, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    timeZone: timezone === 'Detecting local timezone…' ? undefined : timezone,
  });
  const liveTime = localDate ? timeFormatter.format(localDate) : '--:--:--';
  const sectionState = networkUnavailable ? 'EDGE LIMITED' : networkInfo.ip ? 'EDGE LIVE' : 'LINKING';

  return (
    <div
      className={`cyber-welcome cyber-welcome--intel fixed inset-0 z-[150] flex flex-col overflow-hidden bg-[#03060a] font-mono text-gray-100 transition-all duration-[1200ms] will-change-transform ${
        active ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0 pointer-events-none'
      }`}
      style={{ transitionTimingFunction: 'cubic-bezier(0.7, 0, 0.3, 1)' }}
      aria-hidden={!active}
    >
      {/* Inline Keyframes for Cyberpunk Scanline & Pulse */}
      <style>{`
        @keyframes overlayScanline {
          0% { transform: translateY(-100%); }
          100% { transform: translateY(100vh); }
        }
        @keyframes overlayEqPulse {
          0%, 100% { transform: scaleY(0.3); opacity: 0.6; }
          50% { transform: scaleY(1); opacity: 1; }
        }
      `}</style>

      {/* Deep Grid Background + Scanline Overlay */}
      <div
        className="visitor-intel-grid absolute inset-0 pointer-events-none opacity-25"
        style={{
          backgroundImage:
            'linear-gradient(rgba(0,240,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(0,240,255,0.06) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
        aria-hidden="true"
      />
      <div
        className="visitor-intel-scan absolute inset-0 pointer-events-none opacity-[0.06]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, #00f0ff 0px, #00f0ff 1px, transparent 1px, transparent 4px)',
        }}
        aria-hidden="true"
      />
      <div
        className="absolute left-0 right-0 h-24 pointer-events-none opacity-[0.08] bg-gradient-to-b from-transparent via-cyan-400 to-transparent"
        style={{ animation: 'overlayScanline 8s linear infinite' }}
        aria-hidden="true"
      />

      {/* Ambient Neon Radial Glows */}
      <div className="pointer-events-none absolute -top-24 left-1/4 h-72 w-72 rounded-full bg-cyan-500/10 blur-[110px]" aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-24 right-1/4 h-72 w-72 rounded-full bg-violet-500/12 blur-[110px]" aria-hidden="true" />

      <div className="cyber-welcome-content visitor-intel-content relative z-10 mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col items-center overflow-y-auto px-4 py-4 sm:px-8 gap-3">
        {/* ASCII Logo with Cyan-to-Emerald Glow */}
        <div className="cyber-ascii-logo visitor-ascii-logo w-full flex justify-center overflow-hidden px-1">
          <pre
            className="visitor-ascii-art select-none whitespace-pre text-center font-mono leading-tight text-[5px] sm:text-[7px] md:text-[9px] text-cyan-300/90 drop-shadow-[0_0_10px_rgba(0,240,255,0.55)]"
            aria-label="My Mickey AI ASCII logo"
          >
{`
 _______             _______ _________ _______  _        _______             _______ _________
(       )|\\     /|  (       )\\__   __/(  ____ \\| \\    /\\(  ____ \\|\\     /|  (  ___  )\\__   __/
| () () |( \\   / )  | () () |   ) (   | (    \\/|  \\  / /| (    \\/( \\   / )  | (   ) |   ) (
| || || | \\ (_) /   | || || |   | |   | |      |  (_/ / | (__     \\ (_) /   | (___) |   | |
| |(_)| |  \\   /    | |(_)| |   | |   | |      |   _ (  |  __)     \\   /    |  ___  |   | |
| |   | |    ) (     | |   | |   | |   | |      |  ( \\ \\ | (         ) (     | (   ) |   | |
| )   ( |    | |     | )   ( |___) (___| (____/\\|  /  \\ \\| (____/\\   | |     | )   ( |___) (___
|/    \\|   \\_/     |/     \\|\\_______/(_______/|_/    \\/(_______/   \\_/     |/     \\|\\_______/
`}
          </pre>
        </div>

        {/* Hero Brand Header */}
        <header className="visitor-intel-brand text-center">
          <h1
            aria-label="My Mickey AI"
            className="text-3xl sm:text-4xl font-bold tracking-[0.22em] uppercase"
          >
            <span className="visitor-brand-word visitor-brand-my text-cyan-300 drop-shadow-[0_0_12px_rgba(0,240,255,0.65)]">My </span>
            <span className="visitor-brand-word visitor-brand-mickey text-white drop-shadow-[0_0_14px_rgba(168,85,247,0.65)]">Mickey </span>
            <span className="visitor-brand-word visitor-brand-ai text-emerald-300 drop-shadow-[0_0_12px_rgba(0,255,136,0.65)]">AI</span>
          </h1>
          <div
            className="visitor-intel-brand-rule mx-auto mt-2 h-[1px] w-64 sm:w-96 bg-gradient-to-r from-transparent via-cyan-400/80 to-transparent shadow-[0_0_10px_#00f0ff]"
            aria-hidden="true"
          />
        </header>

        {/* MAIN VISITOR INTELLIGENCE HUD PANEL */}
        <section
          className="visitor-terminal relative w-full rounded-xl p-[1px] bg-gradient-to-r from-cyan-500/50 via-violet-500/40 to-emerald-500/50 shadow-[0_0_32px_rgba(0,240,255,0.12)]"
          aria-label="Live visitor intelligence"
        >
          <div className="relative rounded-[11px] bg-[#060d16]/90 backdrop-blur-md p-4 sm:p-5 overflow-hidden">
            {/* Panel Corner Reticles */}
            <span className="absolute top-0 left-0 w-3.5 h-3.5 border-t-2 border-l-2 border-cyan-400 pointer-events-none" />
            <span className="absolute top-0 right-0 w-3.5 h-3.5 border-t-2 border-r-2 border-emerald-400 pointer-events-none" />
            <span className="absolute bottom-0 left-0 w-3.5 h-3.5 border-b-2 border-l-2 border-violet-400 pointer-events-none" />
            <span className="absolute bottom-0 right-0 w-3.5 h-3.5 border-b-2 border-r-2 border-cyan-400 pointer-events-none" />

            {/* Terminal Header Strip */}
            <div className="visitor-terminal-heading flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-cyan-500/20">
              <div className="flex items-center gap-2.5">
                <span
                  className={`visitor-terminal-indicator w-2.5 h-2.5 rounded-full animate-pulse ${
                    networkInfo.ip
                      ? 'is-live bg-emerald-400 shadow-[0_0_10px_#00ff88]'
                      : networkUnavailable
                      ? 'is-limited bg-amber-400 shadow-[0_0_10px_#ffaa00]'
                      : 'is-booting bg-cyan-400 shadow-[0_0_10px_#00f0ff]'
                  }`}
                  aria-hidden="true"
                />
                <span className="text-xs sm:text-sm font-bold tracking-[0.22em] text-cyan-200 uppercase">
                  VISITOR INTELLIGENCE
                </span>
              </div>

              <div className="flex items-center gap-3">
                {/* Mini Live Equalizer Bars */}
                <div className="hidden sm:flex items-center gap-[2.5px] h-4" aria-hidden="true">
                  {[0.5, 0.9, 0.6, 1, 0.45, 0.85, 0.65].map((peak, i) => (
                    <span
                      key={i}
                      className="w-[2px] rounded-full bg-gradient-to-t from-cyan-400 to-emerald-300"
                      style={{
                        height: `${Math.round(peak * 14)}px`,
                        animation: `overlayEqPulse ${0.85 + (i % 3) * 0.2}s ease-in-out infinite`,
                        animationDelay: `${i * 80}ms`,
                      }}
                    />
                  ))}
                </div>
                <span
                  className={`visitor-terminal-heading-state text-[10px] font-bold tracking-[0.2em] px-2.5 py-0.5 rounded-full border ${
                    networkInfo.ip
                      ? 'text-emerald-300 bg-emerald-500/10 border-emerald-400/40'
                      : networkUnavailable
                      ? 'text-amber-300 bg-amber-500/10 border-amber-400/40'
                      : 'text-cyan-300 bg-cyan-500/10 border-cyan-400/40'
                  }`}
                >
                  {sectionState}
                </span>
              </div>
            </div>

            {/* 9 Diagnostic Cards Grid */}
            <div className="visitor-intel-sections grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3" aria-live="off">
              {sections.slice(0, visibleSectionCount).map((section, index) => {
                const isComplete = index < visibleSectionCount - 1 || sequenceComplete;
                const count = isComplete
                  ? section.label.length + section.value.length + section.detail.length
                  : typedCharacters;
                const visibleLabel = section.label.slice(0, Math.min(section.label.length, count));
                const valueCount = Math.min(section.value.length, Math.max(0, count - section.label.length));
                const detailCount = Math.min(section.detail.length, Math.max(0, count - section.label.length - section.value.length));
                const isCurrent = !isComplete;
                const toneStyle = TONE_STYLES[section.tone];

                return (
                  <section
                    key={section.label}
                    className={`visitor-intel-section tone-${section.tone} relative rounded-lg bg-[#08121e]/85 border p-3.5 transition-all overflow-hidden ${toneStyle.border} ${toneStyle.glow}`}
                  >
                    {/* Card Corner Brackets */}
                    <span className={`absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 pointer-events-none ${toneStyle.corner}`} />
                    <span className={`absolute bottom-0 right-0 w-2 h-2 border-b-2 border-r-2 pointer-events-none ${toneStyle.corner}`} />

                    <div className={`visitor-section-heading flex items-center justify-between gap-2 text-[9px] uppercase tracking-[0.2em] mb-1.5 ${toneStyle.heading}`}>
                      <span className="flex items-center gap-1.5">
                        <LedText text={visibleLabel} />
                        {isCurrent && count < section.label.length && (
                          <span className="visitor-led-cursor text-cyan-300 animate-pulse" aria-hidden="true">▌</span>
                        )}
                      </span>
                      <span className={`p-1 rounded border ${toneStyle.badge}`}>
                        <section.Icon size={11} strokeWidth={1.7} aria-hidden="true" />
                      </span>
                    </div>

                    <div className={`visitor-section-value text-sm sm:text-[15px] font-bold tracking-wide break-words ${toneStyle.value}`}>
                      {section.flag && valueCount > 0 && (
                        <span className="visitor-section-flag mr-1.5">{section.flag}</span>
                      )}
                      <LedText text={section.value.slice(0, valueCount)} />
                      {isCurrent && count >= section.label.length && valueCount < section.value.length && (
                        <span className="visitor-led-cursor text-cyan-300 animate-pulse" aria-hidden="true">▌</span>
                      )}
                    </div>

                    <div className="visitor-section-detail text-[10px] text-gray-400 mt-1 tracking-wider border-t border-white/5 pt-1">
                      <LedText text={section.detail.slice(0, detailCount)} />
                      {isCurrent && valueCount === section.value.length && detailCount < section.detail.length && (
                        <span className="visitor-led-cursor text-cyan-300 animate-pulse" aria-hidden="true">▌</span>
                      )}
                    </div>
                  </section>
                );
              })}
            </div>

            {/* Bottom Status Footer Bar */}
            <div className="visitor-terminal-status flex flex-wrap items-center justify-between gap-2 mt-4 pt-3 border-t border-cyan-500/20 text-[10px] tracking-[0.18em] text-cyan-200/70">
              <span className="flex items-center gap-2">
                <span
                  className={`visitor-terminal-status-dot w-2 h-2 rounded-full animate-pulse ${
                    networkInfo.ip
                      ? 'is-live bg-emerald-400 shadow-[0_0_8px_#00ff88]'
                      : networkUnavailable
                      ? 'is-limited bg-amber-400 shadow-[0_0_8px_#ffaa00]'
                      : 'is-booting bg-cyan-400 shadow-[0_0_8px_#00f0ff]'
                  }`}
                  aria-hidden="true"
                />
                {sectionState}
              </span>
              <span className="text-cyan-300/80">
                LOCAL <span className="text-white font-bold">{liveTime}</span> · {timezone}
              </span>
              {sequenceComplete && (
                <span className="visitor-terminal-privacy text-emerald-300/80">
                  EPHEMERAL // NO PROFILE STORED
                </span>
              )}
            </div>
          </div>
        </section>

        {/* Launch Button Slot */}
        <div className="visitor-launch-slot pt-1 pb-2">
          <button
            type="button"
            onClick={onActivate}
            className={`visitor-launch-button group relative inline-flex items-center gap-2.5 px-7 py-3 rounded-full bg-gradient-to-r from-cyan-500/20 via-violet-500/20 to-emerald-500/20 border border-cyan-400/70 text-cyan-200 font-bold text-xs sm:text-sm tracking-[0.24em] uppercase shadow-[0_0_24px_rgba(0,240,255,0.28)] hover:border-emerald-400 hover:text-white hover:shadow-[0_0_32px_rgba(0,255,136,0.45)] transition-all duration-300 ${
              active && sequenceComplete ? 'is-visible opacity-100 translate-y-0' : 'opacity-0 translate-y-3 pointer-events-none'
            }`}
            aria-label="Meet Mickey AI and open the workspace"
            aria-hidden={!active || !sequenceComplete}
            tabIndex={active && sequenceComplete ? 0 : -1}
          >
            <ArrowUp
              className="visitor-launch-arrow text-emerald-300 group-hover:-translate-y-0.5 transition-transform"
              size={18}
              strokeWidth={2}
              aria-hidden="true"
            />
            <span>MEET MICKEY AI</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default Overlay;
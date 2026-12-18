import React, { useEffect, useState } from 'react';
import { ArrowDown, ShieldCheck } from 'lucide-react';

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

interface TerminalLine {
  id: number;
  prompt: '$' | '›' | '!';
  label?: string;
  value: string;
  tone: 'command' | 'cyan' | 'green' | 'amber' | 'purple' | 'muted';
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

function formatUptime(milliseconds: number): string {
  const seconds = Math.max(0, Math.floor(milliseconds / 1000));
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

const Overlay: React.FC<OverlayProps> = ({ active, onActivate }) => {
  const [networkInfo, setNetworkInfo] = useState(initialNetworkInfo);
  const [networkUnavailable, setNetworkUnavailable] = useState(false);
  const [diagnostics, setDiagnostics] = useState<LocalDiagnostics | null>(null);
  const [terminalLines, setTerminalLines] = useState<TerminalLine[]>([]);
  const [typingId, setTypingId] = useState<number | null>(null);
  const [localDate, setLocalDate] = useState<Date | null>(null);
  const [bootStartedAt, setBootStartedAt] = useState<number | null>(null);
  const [bootComplete, setBootComplete] = useState(false);

  useEffect(() => {
    if (!active) return;

    let cancelled = false;
    let nextLineId = 0;
    const abortController = new AbortController();
    const startedAt = Date.now();
    setTerminalLines([]);
    setTypingId(null);
    setBootStartedAt(startedAt);
    setBootComplete(false);
    setNetworkInfo(initialNetworkInfo);
    setNetworkUnavailable(false);

    const updateClock = () => setLocalDate(new Date());
    const updateDiagnostics = () => setDiagnostics(collectLocalDiagnostics());
    updateClock();
    updateDiagnostics();

    const clockInterval = window.setInterval(updateClock, 1000);
    window.addEventListener('resize', updateDiagnostics);

    const typeLine = async (
      line: Omit<TerminalLine, 'id' | 'value'> & { value: string },
      speed = 5,
    ) => {
      if (cancelled) return;
      const id = nextLineId++;
      setTypingId(id);
      setTerminalLines(current => [...current, { ...line, id, value: '' }]);
      for (let count = 1; count <= line.value.length; count += 1) {
        await new Promise(resolve => window.setTimeout(resolve, speed));
        if (cancelled) return;
        const visibleValue = line.value.slice(0, count);
        setTerminalLines(current => current.map(item => item.id === id ? { ...item, value: visibleValue } : item));
      }
      if (!cancelled) setTypingId(null);
    };

    const runBootSequence = async () => {
      await typeLine({ prompt: '$', label: 'BOOT', value: 'INITIALIZING SYSTEM...', tone: 'command' }, 4);
      if (cancelled) return;
      const secureTransport = window.location.protocol === 'https:';
      await typeLine({ prompt: '$', label: 'LINK', value: 'ESTABLISHING SECURE CONNECTION...', tone: 'command' }, 3);
      if (cancelled) return;

      const networkRequest = fetch('/api/visitor-intelligence', {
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
        .catch(() => null);

      await typeLine({
        prompt: '$',
        label: 'TRANSPORT',
        value: secureTransport ? 'HTTPS ENCRYPTION ACTIVE' : 'SECURE TRANSPORT UNAVAILABLE',
        tone: secureTransport ? 'green' : 'amber',
      }, 3);
      if (cancelled) return;
      await typeLine({ prompt: '$', label: 'SCAN', value: 'ANALYZING NETWORK...', tone: 'command' }, 3);
      if (cancelled) return;

      const edgeData = await networkRequest;
      if (cancelled) return;
      if (edgeData) {
        setNetworkInfo(edgeData);
        setNetworkUnavailable(false);
        await typeLine({ prompt: '›', label: 'SCAN', value: 'NETWORK ANALYSIS COMPLETE', tone: 'green' }, 3);
      } else {
        setNetworkUnavailable(true);
        await typeLine({ prompt: '!', label: 'SCAN', value: 'EDGE METADATA UNAVAILABLE', tone: 'amber' }, 3);
      }
      if (cancelled) return;

      const local = collectLocalDiagnostics();
      setDiagnostics(local);
      await typeLine({ prompt: '›', label: 'DEVICE', value: 'DEVICE ANALYSIS COMPLETE', tone: 'green' }, 3);
      if (cancelled) return;

      const language = local.language.split(',')[0] || 'en';
      const location = [
        edgeData?.city,
        edgeData?.region,
        countryName(edgeData?.countryCode ?? null, language),
      ].filter((part): part is string => Boolean(part)).join(', ');
      const entries: Array<{ label: string; value: string; tone: TerminalLine['tone'] }> = [
        { label: 'PUBLIC_IP', value: edgeData?.ip || 'NOT EXPOSED BY EDGE', tone: 'cyan' },
        { label: 'IP_VERSION', value: edgeData?.ipVersion || 'UNAVAILABLE', tone: 'purple' },
        { label: 'GEOLOCATION', value: `${countryFlag(edgeData?.countryCode ?? null)} ${location || 'Unavailable'}`.trim(), tone: 'green' },
        { label: 'ISP / ASN', value: [edgeData?.isp, edgeData?.asn ? `AS${edgeData.asn}` : null].filter(Boolean).join(' · ') || 'Not provided by edge', tone: 'purple' },
        { label: 'EDGE / TLS', value: `${edgeData?.httpProtocol || 'Protocol unavailable'} · ${edgeData?.secure ? 'SECURE' : 'SECURITY UNAVAILABLE'}`, tone: edgeData?.secure ? 'green' : 'amber' },
        { label: 'EDGE_TIMEZONE', value: edgeData?.timezone || 'Unavailable', tone: 'amber' },
        { label: 'BROWSER', value: local.browser, tone: 'cyan' },
        { label: 'DEVICE', value: `${local.deviceType} · ${local.operatingSystem}`, tone: 'purple' },
        { label: 'DISPLAY', value: `${local.screen}px · ${local.viewport} viewport · ${local.pixelRatio} DPR`, tone: 'cyan' },
        { label: 'LANGUAGE', value: local.language, tone: 'amber' },
        { label: 'CAPABILITIES', value: `${local.cores} · ${local.memory} · Touch ${local.touch}`, tone: 'purple' },
        { label: 'CLIENT_LINK', value: local.connection, tone: 'cyan' },
        { label: 'PRIVACY', value: 'EPHEMERAL DIAGNOSTICS · NOTHING STORED', tone: 'green' },
      ];

      for (const entry of entries) {
        await typeLine({ prompt: '›', ...entry }, 2);
        if (cancelled) return;
      }
      setBootComplete(true);
    };

    void runBootSequence();

    return () => {
      cancelled = true;
      abortController.abort();
      window.clearInterval(clockInterval);
      window.removeEventListener('resize', updateDiagnostics);
    };
  }, [active]);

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
  const bootElapsed = localDate && bootStartedAt ? formatUptime(localDate.getTime() - bootStartedAt) : '00:00';

  return (
    <div
      className={`cyber-welcome cyber-welcome--intel fixed inset-0 z-[150] flex flex-col overflow-hidden transition-all duration-[1200ms] will-change-transform ${active ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0 pointer-events-none'
        }`}
      style={{ transitionTimingFunction: 'cubic-bezier(0.7, 0, 0.3, 1)' }}
      aria-hidden={!active}
    >
      <div className="visitor-intel-grid absolute inset-0 pointer-events-none" aria-hidden="true" />
      <div className="visitor-intel-scan absolute inset-0 pointer-events-none" aria-hidden="true" />

      <div className="cyber-welcome-content visitor-intel-content relative z-10 mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col items-center overflow-x-hidden overflow-y-auto px-4 py-6 sm:px-8 sm:py-8">
        <div className="cyber-ascii-logo visitor-ascii-logo w-full flex justify-center overflow-hidden px-1">
          <pre
            className="visitor-ascii-art select-none whitespace-pre text-center font-mono leading-tight"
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

        <header className="visitor-intel-brand text-center">
          <h1 aria-label="My Mickey AI" className="text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl">
            <span className="text-green-400 glow-green">My Mickey</span>
            <span className="text-cyan-400 glow-cyan ml-2 sm:ml-3">AI</span>
          </h1>
          <div className="visitor-intel-brand-rule" aria-hidden="true" />
        </header>

        <button
          type="button"
          onClick={onActivate}
          className="visitor-activate-button mt-5 flex flex-col items-center gap-1"
          aria-label="Meet Mickey and open the workspace"
        >
          <span>MEET MICKEY</span>
          <ArrowDown className="visitor-activate-arrow" size={17} strokeWidth={1.7} aria-hidden="true" />
        </button>

        <section className="visitor-terminal mt-4 w-full" aria-label="Live visitor intelligence terminal">
          <div className="visitor-terminal-heading">
            <span
              className={`visitor-terminal-indicator ${networkInfo.ip ? 'is-live' : networkUnavailable ? 'is-limited' : 'is-booting'}`}
              aria-hidden="true"
            />
            <span>MYMICKEY://VISITOR_NODE</span>
            <span className="visitor-terminal-heading-state">
              {bootComplete ? networkUnavailable ? 'PARTIAL' : 'ONLINE' : 'BOOTING'}
            </span>
          </div>

          <div className="visitor-terminal-output" role="log" aria-live="off" aria-relevant="additions">
            {terminalLines.map(line => (
              <div key={line.id} className={`visitor-terminal-line is-${line.tone}`}>
                <span className="visitor-terminal-prompt">{line.prompt}</span>
                {line.label && <span className="visitor-terminal-label">{line.label}</span>}
                <span className="visitor-terminal-value">{line.value}</span>
                {typingId === line.id && <span className="visitor-terminal-cursor" aria-hidden="true">▌</span>}
              </div>
            ))}
            {!terminalLines.length && <span className="visitor-terminal-cursor" aria-hidden="true">▌</span>}
            {bootComplete && (
              <div className="visitor-terminal-ready">
                <span className="visitor-terminal-prompt">$</span>
                <span className="visitor-terminal-ready-label">AWAITING USER COMMAND</span>
                <span className="visitor-terminal-cursor" aria-hidden="true">▌</span>
              </div>
            )}
          </div>

          <div className="visitor-terminal-status">
            <span>
              <span
                className={`visitor-terminal-status-dot ${networkInfo.ip ? 'is-live' : networkUnavailable ? 'is-limited' : 'is-booting'}`}
                aria-hidden="true"
              />
              {networkInfo.ip ? 'EDGE UPLINK SECURE' : networkUnavailable ? 'EDGE UPLINK LIMITED' : 'EDGE UPLINK CONNECTING'}
            </span>
            <span>LOCAL {liveTime} · {timezone}</span>
            <span>UPTIME {bootElapsed}</span>
            {bootComplete && (
              <span className="visitor-terminal-privacy">
                <ShieldCheck size={11} strokeWidth={1.7} aria-hidden="true" />
                EPHEMERAL / NO PROFILE STORED
              </span>
            )}
          </div>
          {networkUnavailable && (
            <span className="sr-only">Live edge network details could not be loaded.</span>
          )}
          {!diagnostics && <span className="sr-only">Reading local device details.</span>}
        </section>
      </div>
    </div>
  );
};

export default Overlay;

import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  Clock3,
  Cpu,
  Globe2,
  Languages,
  MapPin,
  Monitor,
  Network,
  ShieldCheck,
  Wifi,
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

const IntelCard: React.FC<{
  label: string;
  value: string;
  detail?: string;
  tone: string;
  Icon: typeof Globe2;
}> = ({ label, value, detail, tone, Icon }) => (
  <section className="visitor-intel-card" data-tone={tone}>
    <div className="visitor-intel-card-heading">
      <Icon aria-hidden="true" size={14} strokeWidth={1.6} />
      <span>{label}</span>
    </div>
    <div className="visitor-intel-value" title={value}>{value}</div>
    {detail && <div className="visitor-intel-detail" title={detail}>{detail}</div>}
  </section>
);

const Overlay: React.FC<OverlayProps> = ({ active, onActivate }) => {
  const [networkInfo, setNetworkInfo] = useState(initialNetworkInfo);
  const [networkUnavailable, setNetworkUnavailable] = useState(false);
  const [diagnostics, setDiagnostics] = useState<LocalDiagnostics | null>(null);
  const [localDate, setLocalDate] = useState<Date | null>(null);

  useEffect(() => {
    if (!active) return;

    const abortController = new AbortController();
    const updateDiagnostics = () => setDiagnostics(collectLocalDiagnostics());
    updateDiagnostics();

    const updateClock = () => setLocalDate(new Date());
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
        if (!response.ok) throw new Error(`Visitor network details unavailable (${response.status}).`);
        return response.json() as Promise<VisitorNetworkInfo>;
      })
      .then(data => {
        setNetworkInfo(data);
        setNetworkUnavailable(false);
      })
      .catch(error => {
        if (error instanceof DOMException && error.name === 'AbortError') return;
        setNetworkUnavailable(true);
      });

    return () => {
      abortController.abort();
      window.clearInterval(clockInterval);
      window.removeEventListener('resize', updateDiagnostics);
    };
  }, [active]);

  const language = diagnostics?.language.split(',')[0] || 'en';
  const timezone = diagnostics?.timezone || 'Detecting local timezone…';
  const location = [
    networkInfo.city,
    networkInfo.region,
    countryName(networkInfo.countryCode, language),
  ].filter((part): part is string => Boolean(part)).join(', ') || 'Location unavailable';
  const dateFormatter = new Intl.DateTimeFormat(language, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: timezone === 'Detecting local timezone…' ? undefined : timezone,
  });
  const timeFormatter = new Intl.DateTimeFormat(language, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    timeZone: timezone === 'Detecting local timezone…' ? undefined : timezone,
  });
  const networkStatus = networkUnavailable
    ? 'Edge network data unavailable'
    : networkInfo.ip
      ? 'Live edge connection'
      : 'Waiting for edge metadata';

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

        <section className="visitor-intel-shell mt-5 w-full" aria-label="Live visitor intelligence">
          <div className="visitor-intel-topline">
            <div className="flex items-center gap-2">
              <span className={`visitor-intel-status-dot ${networkInfo.ip ? 'is-live' : ''}`} aria-hidden="true" />
              <span>VISITOR INTELLIGENCE</span>
            </div>
            <span className="visitor-intel-live-label">{networkStatus}</span>
          </div>

          <div className="visitor-intel-grid-cards">
            <IntelCard
              label="Public address"
              value={networkInfo.ip || (networkUnavailable ? 'Unavailable' : 'Resolving…')}
              detail={networkInfo.ipVersion || 'IP version pending'}
              tone="cyan"
              Icon={Network}
            />
            <IntelCard
              label="Geo location"
              value={`${countryFlag(networkInfo.countryCode)} ${location}`.trim()}
              detail={[networkInfo.regionCode, networkInfo.countryCode, networkInfo.timezone].filter(Boolean).join(' · ') || 'Coarse edge location'}
              tone="emerald"
              Icon={MapPin}
            />
            <IntelCard
              label="Carrier / network"
              value={networkInfo.isp || (networkUnavailable ? 'Unavailable' : 'Not provided by edge')}
              detail={networkInfo.asn ? `AS${networkInfo.asn}` : 'ASN not provided'}
              tone="violet"
              Icon={Globe2}
            />
            <IntelCard
              label="Local time"
              value={localDate ? timeFormatter.format(localDate) : 'Syncing local clock…'}
              detail={`${localDate ? dateFormatter.format(localDate) : 'Local date pending'} · ${timezone}`}
              tone="amber"
              Icon={Clock3}
            />
            <IntelCard
              label="Browser / device"
              value={diagnostics?.browser || 'Detecting browser…'}
              detail={`${diagnostics?.operatingSystem || 'Detecting OS'} · ${diagnostics?.deviceType || 'Detecting device'}`}
              tone="pink"
              Icon={Monitor}
            />
            <IntelCard
              label="Device profile"
              value={diagnostics?.screen ? `${diagnostics.screen} px · ${diagnostics.pixelRatio} DPR` : 'Reading display…'}
              detail={`${diagnostics?.cores || 'CPU not exposed'} · ${diagnostics?.memory || 'Memory not exposed'}`}
              tone="blue"
              Icon={Cpu}
            />
            <IntelCard
              label="Language / viewport"
              value={diagnostics?.language || 'Reading preferences…'}
              detail={`${diagnostics?.viewport || 'Viewport pending'} · touch ${diagnostics?.touch || 'pending'}`}
              tone="teal"
              Icon={Languages}
            />
            <IntelCard
              label="Connection"
              value={networkInfo.httpProtocol || (networkUnavailable ? 'Unavailable' : 'Protocol not exposed')}
              detail={`${diagnostics?.connection || 'Connection hints not exposed'} · ${networkInfo.secure ? 'HTTPS secure' : 'Transport status unavailable'}`}
              tone="cyan"
              Icon={Wifi}
            />
            <IntelCard
              label="Privacy status"
              value={networkInfo.secure ? 'Encrypted transport' : 'Security status unavailable'}
              detail="Shown in memory only · no fingerprint stored"
              tone="emerald"
              Icon={ShieldCheck}
            />
          </div>

          <div className="visitor-intel-privacy">
            <ShieldCheck size={12} strokeWidth={1.7} aria-hidden="true" />
            <span>Diagnostics are temporary. No visitor profile or device fingerprint is saved.</span>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Overlay;

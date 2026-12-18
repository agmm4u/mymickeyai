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
      className={`cyber-welcome cyber-welcome--intel fixed inset-0 z-[150] flex flex-col overflow-hidden transition-all duration-[1200ms] will-change-transform ${active ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0 pointer-events-none'
        }`}
      style={{ transitionTimingFunction: 'cubic-bezier(0.7, 0, 0.3, 1)' }}
      aria-hidden={!active}
    >
      <div className="visitor-intel-grid absolute inset-0 pointer-events-none" aria-hidden="true" />
      <div className="visitor-intel-scan absolute inset-0 pointer-events-none" aria-hidden="true" />

      <div className="cyber-welcome-content visitor-intel-content relative z-10 mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col items-center overflow-hidden px-4 py-4 sm:px-8">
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
          <h1 aria-label="My Mickey AI">
            <span className="visitor-brand-word visitor-brand-my">My</span>
            <span className="visitor-brand-word visitor-brand-mickey">Mickey</span>
            <span className="visitor-brand-word visitor-brand-ai">AI</span>
          </h1>
          <div className="visitor-intel-brand-rule" aria-hidden="true" />
        </header>

        <section className="visitor-terminal w-full" aria-label="Live visitor intelligence">
          <div className="visitor-terminal-heading">
            <span className={`visitor-terminal-indicator ${networkInfo.ip ? 'is-live' : networkUnavailable ? 'is-limited' : 'is-booting'}`} aria-hidden="true" />
            <span>VISITOR INTELLIGENCE</span>
            <span className="visitor-terminal-heading-state">{sectionState}</span>
          </div>

          <div className="visitor-intel-sections" aria-live="off">
            {sections.slice(0, visibleSectionCount).map((section, index) => {
              const isComplete = index < visibleSectionCount - 1 || sequenceComplete;
              const count = isComplete
                ? section.label.length + section.value.length + section.detail.length
                : typedCharacters;
              const visibleLabel = section.label.slice(0, Math.min(section.label.length, count));
              const valueCount = Math.min(section.value.length, Math.max(0, count - section.label.length));
              const detailCount = Math.min(section.detail.length, Math.max(0, count - section.label.length - section.value.length));
              const isCurrent = !isComplete;

              return (
                <section key={section.label} className={`visitor-intel-section tone-${section.tone}`}>
                  <div className="visitor-section-heading">
                    <section.Icon size={12} strokeWidth={1.55} aria-hidden="true" />
                    <LedText text={visibleLabel} />
                    {isCurrent && count < section.label.length && <span className="visitor-led-cursor" aria-hidden="true">▌</span>}
                  </div>
                  <div className="visitor-section-value">
                    {section.flag && valueCount > 0 && <span className="visitor-section-flag">{section.flag}</span>}
                    <LedText text={section.value.slice(0, valueCount)} />
                    {isCurrent && count >= section.label.length && valueCount < section.value.length && <span className="visitor-led-cursor" aria-hidden="true">▌</span>}
                  </div>
                  <div className="visitor-section-detail">
                    <LedText text={section.detail.slice(0, detailCount)} />
                    {isCurrent && valueCount === section.value.length && detailCount < section.detail.length && <span className="visitor-led-cursor" aria-hidden="true">▌</span>}
                  </div>
                </section>
              );
            })}
          </div>

          <div className="visitor-terminal-status">
            <span>
              <span className={`visitor-terminal-status-dot ${networkInfo.ip ? 'is-live' : networkUnavailable ? 'is-limited' : 'is-booting'}`} aria-hidden="true" />
              {sectionState}
            </span>
            <span>LOCAL {liveTime} · {timezone}</span>
            {sequenceComplete && <span className="visitor-terminal-privacy">EPHEMERAL / NO PROFILE STORED</span>}
          </div>
        </section>

        <div className="visitor-launch-slot">
          <button
            type="button"
            onClick={onActivate}
            className={`visitor-launch-button${active && sequenceComplete ? ' is-visible' : ''}`}
            aria-label="Meet Mickey AI and open the workspace"
            aria-hidden={!active || !sequenceComplete}
            tabIndex={active && sequenceComplete ? 0 : -1}
          >
            <ArrowUp className="visitor-launch-arrow" size={19} strokeWidth={1.8} aria-hidden="true" />
            <span>MEET MICKEY AI</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default Overlay;

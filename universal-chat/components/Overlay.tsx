import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUp,
  Clock3,
  Cpu,
  Globe2,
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
  coresValue: number;
  memory: string;
  memoryValue: number;
  pixelRatio: string;
  touch: string;
  connection: string;
  downlinkMbps: number | null;
  effectiveType: string | null;
}

interface VisitorSection {
  id:
    | 'public-address'
    | 'local-time'
    | 'language-viewport'
    | 'geo-location'
    | 'browser-device'
    | 'connection'
    | 'carrier-network'
    | 'device-profile'
    | 'privacy-status';
  label: string;
  value: string;
  detail: string;
  extra?: string;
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

function createPreviewNetworkInfo(local: LocalDiagnostics): VisitorNetworkInfo {
  const isHttps = typeof window !== 'undefined' && window.location.protocol === 'https:';
  return {
    ip: '127.0.0.1 / Preview',
    ipVersion: 'IPv4 · Local Preview',
    countryCode: null,
    region: 'Preview Environment',
    regionCode: 'DEV',
    city: 'Local Node',
    timezone: local.timezone,
    asn: null,
    isp: 'Local Preview Network',
    httpProtocol: 'HTTP/1.1 · Preview',
    secure: isHttps,
  };
}

function mergeWithFallback(
  raw: Partial<VisitorNetworkInfo> | null,
  local: LocalDiagnostics,
): { info: VisitorNetworkInfo; isLiveEdge: boolean } {
  const fallback = createPreviewNetworkInfo(local);
  if (!raw) return { info: fallback, isLiveEdge: false };
  const hasRealIp = Boolean(raw.ip && raw.ip !== '127.0.0.1 / Preview');
  return {
    isLiveEdge: hasRealIp,
    info: {
      ip: raw.ip || fallback.ip,
      ipVersion: raw.ipVersion || fallback.ipVersion,
      countryCode: raw.countryCode ?? null,
      region: raw.region || fallback.region,
      regionCode: raw.regionCode || fallback.regionCode,
      city: raw.city || fallback.city,
      timezone: raw.timezone || fallback.timezone,
      asn: raw.asn ?? null,
      isp: raw.isp || fallback.isp,
      httpProtocol: raw.httpProtocol || fallback.httpProtocol,
      secure: typeof raw.secure === 'boolean' ? raw.secure : fallback.secure,
    },
  };
}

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
    language: nav.languages?.slice(0, 3).join(', ') || nav.language || 'en-US',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    cores: nav.hardwareConcurrency ? `${nav.hardwareConcurrency} Logical Cores` : '4 Logical Cores',
    coresValue: nav.hardwareConcurrency || 4,
    memory: nav.deviceMemory ? `~${nav.deviceMemory} GB RAM` : 'RAM Not Exposed',
    memoryValue: nav.deviceMemory || 8,
    pixelRatio: `${window.devicePixelRatio || 1}×`,
    touch: nav.maxTouchPoints > 0 ? `${nav.maxTouchPoints}-point Touch` : 'No Touch',
    connection: connectionDetails.join(' · ') || 'Local Link',
    downlinkMbps: typeof connection?.downlink === 'number' ? connection.downlink : null,
    effectiveType: connection?.effectiveType?.toUpperCase() || null,
  };
}

function countryName(code: string | null, language: string): string {
  if (!code) return '';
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

function safeFormatDateTime(now: Date, language: string, timeZone: string, options: Intl.DateTimeFormatOptions): string {
  try {
    return new Intl.DateTimeFormat(language, { ...options, timeZone }).format(now);
  } catch {
    return new Intl.DateTimeFormat('en', options).format(now);
  }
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
  const localTime = safeFormatDateTime(now, language, local.timezone, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  const localDate = safeFormatDateTime(now, language, local.timezone, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const protocolLabel = edge?.httpProtocol || 'HTTP/1.1 · Preview';
  const connectionHeadline = [protocolLabel, local.effectiveType, local.downlinkMbps ? `${local.downlinkMbps} Mbps` : null]
    .filter(Boolean)
    .join(' · ');

  return [
    {
      id: 'public-address',
      label: 'PUBLIC ADDRESS',
      value: edge?.ip || '127.0.0.1 / Preview',
      detail: edge?.ipVersion || 'IPv4 · Local Preview',
      tone: 'cyan',
      Icon: Network,
    },
    {
      id: 'local-time',
      label: 'LOCAL TIME',
      value: localTime,
      detail: localDate,
      extra: local.timezone,
      tone: 'cyan',
      Icon: Clock3,
    },
    {
      id: 'language-viewport',
      label: 'LANGUAGE / VIEWPORT',
      value: local.language,
      detail: `${local.viewport}px · ${local.touch}`,
      tone: 'cyan',
      Icon: Monitor,
    },
    {
      id: 'geo-location',
      label: 'GEO LOCATION',
      value: location || 'Local Node · Preview',
      detail: [edge?.regionCode, edge?.countryCode, edge?.timezone].filter(Boolean).join(' · ') || 'Local development environment',
      flag: countryFlag(edge?.countryCode ?? null),
      tone: 'green',
      Icon: MapPin,
    },
    {
      id: 'browser-device',
      label: 'BROWSER / DEVICE',
      value: local.browser,
      detail: `${local.operatingSystem} · ${local.deviceType}`,
      tone: 'green',
      Icon: Monitor,
    },
    {
      id: 'connection',
      label: 'CONNECTION',
      value: connectionHeadline || 'HTTP/1.1 · Local Link',
      detail: edge?.secure ? 'HTTPS Secure · TLS Active' : 'HTTPS / Preview Sandbox',
      tone: 'green',
      Icon: Wifi,
    },
    {
      id: 'carrier-network',
      label: 'CARRIER / NETWORK',
      value: edge?.isp || 'Local Preview Network',
      detail: edge?.asn ? `AS${edge.asn}` : 'Local Node · Preview Mode',
      tone: 'purple',
      Icon: Globe2,
    },
    {
      id: 'device-profile',
      label: 'DEVICE PROFILE',
      value: `${local.screen}px · ${local.pixelRatio} DPR`,
      detail: `${local.cores} · ${local.memory}`,
      tone: 'purple',
      Icon: Cpu,
    },
    {
      id: 'privacy-status',
      label: 'PRIVACY STATUS',
      value: edge?.secure ? 'Encrypted Transport' : 'Preview Sandbox Active',
      detail: 'Temporary Diagnostics · No Fingerprint Stored',
      tone: 'purple',
      Icon: ShieldCheck,
    },
  ];
}

/* ───────────────────────── Inline Cyber Visuals ───────────────────────── */

const AnalogClock: React.FC<{ date: Date | null }> = ({ date }) => {
  const seconds = date ? date.getSeconds() : 0;
  const minutes = date ? date.getMinutes() + seconds / 60 : 0;
  const hours = date ? (date.getHours() % 12) + minutes / 60 : 0;

  return (
    <svg
      viewBox="0 0 64 64"
      className="h-12 w-12 shrink-0 drop-shadow-[0_0_10px_rgba(34,211,238,0.45)]"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="overlayClockRing" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#22d3ee" />
          <stop offset="60%" stopColor="#818cf8" />
          <stop offset="100%" stopColor="#c084fc" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="28" fill="rgba(6, 15, 28, 0.9)" stroke="url(#overlayClockRing)" strokeWidth="2.5" />
      <circle cx="32" cy="32" r="23.5" fill="none" stroke="rgba(103, 232, 249, 0.25)" strokeWidth="1" />
      {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map(deg => (
        <line
          key={deg}
          x1="32"
          y1={deg % 90 === 0 ? '9.5' : '11.5'}
          x2="32"
          y2="14"
          stroke={deg % 90 === 0 ? '#67e8f9' : 'rgba(148,163,184,0.55)'}
          strokeWidth={deg % 90 === 0 ? '2' : '1'}
          transform={`rotate(${deg} 32 32)`}
        />
      ))}
      <line
        x1="32"
        y1="32"
        x2="32"
        y2="20"
        stroke="#67e8f9"
        strokeWidth="2.2"
        strokeLinecap="round"
        transform={`rotate(${hours * 30} 32 32)`}
      />
      <line
        x1="32"
        y1="32"
        x2="32"
        y2="14.5"
        stroke="#e2e8f0"
        strokeWidth="1.6"
        strokeLinecap="round"
        transform={`rotate(${minutes * 6} 32 32)`}
      />
      <line
        x1="32"
        y1="35"
        x2="32"
        y2="12"
        stroke="#c084fc"
        strokeWidth="1.1"
        strokeLinecap="round"
        transform={`rotate(${seconds * 6} 32 32)`}
      />
      <circle cx="32" cy="32" r="2.2" fill="#22d3ee" />
    </svg>
  );
};

const CyberMickeyEmblem: React.FC = () => (
  <div className="flex items-center justify-center gap-0 w-full max-w-[340px] sm:max-w-[420px]">
    {/* Left circuit traces */}
    <svg viewBox="0 0 140 60" className="h-11 sm:h-12 flex-1 overflow-visible opacity-95" aria-hidden="true">
      <defs>
        <filter id="circuitPacketGlowL" x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="1.6" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      {/* Base traces */}
      <g fill="none" stroke="#22d3ee" strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round">
        <path d="M140 20 H98 L84 8 H32" strokeOpacity="0.45" />
        <path d="M140 30 H64 L52 30 H18" strokeOpacity="0.55" />
        <path d="M140 40 H94 L80 52 H40" strokeOpacity="0.4" />
        <path d="M120 20 L108 12 H68" strokeOpacity="0.3" />
        <path d="M116 40 L102 47 H60" strokeOpacity="0.3" />
      </g>
      {/* Animated electric pulse strokes */}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.45">
        <path d="M140 20 H98 L84 8 H32" pathLength={100} stroke="#67e8f9" className="hud-wire-pulse" style={{ animationDuration: '2.8s', animationDelay: '0s' }} />
        <path d="M140 30 H64 L52 30 H18" pathLength={100} stroke="#22d3ee" className="hud-wire-pulse" style={{ animationDuration: '2.4s', animationDelay: '-0.8s' }} />
        <path d="M140 40 H94 L80 52 H40" pathLength={100} stroke="#c084fc" className="hud-wire-pulse" style={{ animationDuration: '3.2s', animationDelay: '-1.5s' }} />
        <path d="M68 12 H108 L120 20" pathLength={100} stroke="#a5f3fc" className="hud-wire-pulse" style={{ animationDuration: '3.4s', animationDelay: '-0.4s' }} />
        <path d="M60 47 H102 L116 40" pathLength={100} stroke="#e879f9" className="hud-wire-pulse" style={{ animationDuration: '3.1s', animationDelay: '-1.9s' }} />
      </g>
      {/* Traveling data packets */}
      <g filter="url(#circuitPacketGlowL)">
        <circle r="2" fill="#e0f2fe">
          <animateMotion dur="2.8s" repeatCount="indefinite" path="M140 20 H98 L84 8 H32" />
        </circle>
        <circle r="2.2" fill="#67e8f9">
          <animateMotion dur="2.4s" begin="-0.8s" repeatCount="indefinite" path="M140 30 H64 L52 30 H18" />
        </circle>
        <circle r="1.9" fill="#e879f9">
          <animateMotion dur="3.2s" begin="-1.5s" repeatCount="indefinite" path="M140 40 H94 L80 52 H40" />
        </circle>
        <circle r="1.4" fill="#67e8f9">
          <animateMotion dur="3.4s" begin="-0.4s" repeatCount="indefinite" path="M68 12 H108 L120 20" />
        </circle>
        <circle r="1.4" fill="#c084fc">
          <animateMotion dur="3.1s" begin="-1.9s" repeatCount="indefinite" path="M60 47 H102 L116 40" />
        </circle>
      </g>
      {/* Terminal nodes + arrival ping rings */}
      <circle cx="32" cy="8" r="2.6" fill="none" stroke="#67e8f9" strokeWidth="1" className="hud-node-ping" style={{ animationDuration: '2.8s', animationDelay: '2.6s', transformOrigin: '32px 8px' }} />
      <circle cx="32" cy="8" r="2.6" fill="#061221" stroke="#67e8f9" strokeWidth="1.3" />
      <circle cx="18" cy="30" r="3" fill="none" stroke="#22d3ee" strokeWidth="1.1" className="hud-node-ping" style={{ animationDuration: '2.4s', animationDelay: '1.4s', transformOrigin: '18px 30px' }} />
      <circle cx="18" cy="30" r="3" fill="#22d3ee" className="hud-dot-pulse" />
      <circle cx="40" cy="52" r="2.6" fill="none" stroke="#c084fc" strokeWidth="1" className="hud-node-ping" style={{ animationDuration: '3.2s', animationDelay: '1.5s', transformOrigin: '40px 52px' }} />
      <circle cx="40" cy="52" r="2.6" fill="#061221" stroke="#a855f7" strokeWidth="1.3" />
      <circle cx="68" cy="12" r="1.8" fill="#67e8f9" className="hud-dot-pulse" style={{ animationDelay: '0.5s' }} />
      <circle cx="60" cy="47" r="1.8" fill="#a855f7" className="hud-dot-pulse" style={{ animationDelay: '1.1s' }} />
    </svg>

    {/* Centerpiece glowing cyber Mickey outline */}
    <svg
      viewBox="0 0 100 94"
      className="hud-emblem-breathe h-14 w-14 sm:h-[68px] sm:w-[68px] shrink-0 mx-1 overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="mickeyCyberGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#22d3ee" />
          <stop offset="50%" stopColor="#818cf8" />
          <stop offset="100%" stopColor="#e879f9" />
        </linearGradient>
        <linearGradient id="mickeyTraceGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#67e8f9" />
          <stop offset="50%" stopColor="#f5f3ff" />
          <stop offset="100%" stopColor="#e879f9" />
        </linearGradient>
      </defs>
      {/* Rotating faint dashed halo ring behind emblem */}
      <g className="hud-halo-spin" style={{ transformOrigin: '50px 48px' }}>
        <circle cx="50" cy="48" r="44" fill="none" stroke="rgba(34,211,238,0.22)" strokeWidth="0.9" strokeDasharray="3 6" />
        <circle cx="50" cy="48" r="47" fill="none" stroke="rgba(232,121,249,0.16)" strokeWidth="0.7" strokeDasharray="12 18" />
      </g>
      {/* Ears */}
      <circle cx="24" cy="24" r="15.5" fill="rgba(5,12,24,0.88)" stroke="url(#mickeyCyberGrad)" strokeWidth="2.4" />
      <circle cx="76" cy="24" r="15.5" fill="rgba(5,12,24,0.88)" stroke="url(#mickeyCyberGrad)" strokeWidth="2.4" />
      <circle cx="24" cy="24" r="15.5" pathLength={100} fill="none" stroke="url(#mickeyTraceGrad)" strokeWidth="1.8" className="hud-head-trace" style={{ animationDuration: '4.2s' }} />
      <circle cx="76" cy="24" r="15.5" pathLength={100} fill="none" stroke="url(#mickeyTraceGrad)" strokeWidth="1.8" className="hud-head-trace" style={{ animationDuration: '4.2s', animationDelay: '-2.1s' }} />
      <circle cx="24" cy="24" r="11" fill="none" stroke="rgba(103,232,249,0.28)" strokeWidth="1" />
      <circle cx="76" cy="24" r="11" fill="none" stroke="rgba(232,121,249,0.28)" strokeWidth="1" />
      {/* Head */}
      <circle cx="50" cy="54" r="27" fill="rgba(5,12,24,0.94)" stroke="url(#mickeyCyberGrad)" strokeWidth="2.6" />
      <circle cx="50" cy="54" r="27" pathLength={100} fill="none" stroke="url(#mickeyTraceGrad)" strokeWidth="2" className="hud-head-trace" style={{ animationDuration: '3.6s' }} />
      {/* Inner face mask contour */}
      <path
        d="M50 38 C42 30 31 36 33 49 C29 53 28 60 32 66 C37 74 63 74 68 66 C72 60 71 53 67 49 C69 36 58 30 50 38 Z"
        fill="rgba(14, 26, 48, 0.72)"
        stroke="rgba(103,232,249,0.72)"
        strokeWidth="1.35"
      />
      {/* Eyes */}
      <ellipse cx="43.5" cy="50" rx="3.4" ry="7.2" fill="#060d18" stroke="#67e8f9" strokeWidth="1.3" />
      <ellipse cx="56.5" cy="50" rx="3.4" ry="7.2" fill="#060d18" stroke="#67e8f9" strokeWidth="1.3" />
      <ellipse cx="43.5" cy="52.5" rx="1.6" ry="3.2" fill="#67e8f9" className="hud-dot-pulse" />
      <ellipse cx="56.5" cy="52.5" rx="1.6" ry="3.2" fill="#67e8f9" className="hud-dot-pulse" />
      {/* Nose */}
      <ellipse cx="50" cy="60.2" rx="4.2" ry="2.6" fill="#e879f9" fillOpacity="0.92" className="hud-dot-pulse" style={{ animationDelay: '0.6s' }} />
      {/* Smile */}
      <path d="M38.5 64.5 Q50 73.5 61.5 64.5" fill="none" stroke="url(#mickeyCyberGrad)" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M44 68 Q50 71.5 56 68" fill="none" stroke="rgba(232,121,249,0.75)" strokeWidth="1.2" strokeLinecap="round" />
    </svg>

    {/* Right circuit traces */}
    <svg viewBox="0 0 140 60" className="h-11 sm:h-12 flex-1 overflow-visible opacity-95" aria-hidden="true">
      <defs>
        <filter id="circuitPacketGlowR" x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="1.6" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      {/* Base traces */}
      <g fill="none" stroke="#22d3ee" strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round">
        <path d="M0 20 H42 L56 8 H108" strokeOpacity="0.45" />
        <path d="M0 30 H76 L88 30 H122" strokeOpacity="0.55" />
        <path d="M0 40 H46 L60 52 H100" strokeOpacity="0.4" />
        <path d="M20 20 L32 12 H72" strokeOpacity="0.3" />
        <path d="M24 40 L38 47 H80" strokeOpacity="0.3" />
      </g>
      {/* Animated electric pulse strokes */}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.45">
        <path d="M0 20 H42 L56 8 H108" pathLength={100} stroke="#67e8f9" className="hud-wire-pulse" style={{ animationDuration: '2.8s', animationDelay: '-0.5s' }} />
        <path d="M0 30 H76 L88 30 H122" pathLength={100} stroke="#22d3ee" className="hud-wire-pulse" style={{ animationDuration: '2.4s', animationDelay: '-1.3s' }} />
        <path d="M0 40 H46 L60 52 H100" pathLength={100} stroke="#c084fc" className="hud-wire-pulse" style={{ animationDuration: '3.2s', animationDelay: '-0.2s' }} />
        <path d="M72 12 H32 L20 20" pathLength={100} stroke="#a5f3fc" className="hud-wire-pulse" style={{ animationDuration: '3.4s', animationDelay: '-1.4s' }} />
        <path d="M80 47 H38 L24 40" pathLength={100} stroke="#e879f9" className="hud-wire-pulse" style={{ animationDuration: '3.1s', animationDelay: '-0.7s' }} />
      </g>
      {/* Traveling data packets */}
      <g filter="url(#circuitPacketGlowR)">
        <circle r="2" fill="#e0f2fe">
          <animateMotion dur="2.8s" begin="-0.5s" repeatCount="indefinite" path="M0 20 H42 L56 8 H108" />
        </circle>
        <circle r="2.2" fill="#67e8f9">
          <animateMotion dur="2.4s" begin="-1.3s" repeatCount="indefinite" path="M0 30 H76 L88 30 H122" />
        </circle>
        <circle r="1.9" fill="#e879f9">
          <animateMotion dur="3.2s" begin="-0.2s" repeatCount="indefinite" path="M0 40 H46 L60 52 H100" />
        </circle>
        <circle r="1.4" fill="#67e8f9">
          <animateMotion dur="3.4s" begin="-1.4s" repeatCount="indefinite" path="M72 12 H32 L20 20" />
        </circle>
        <circle r="1.4" fill="#c084fc">
          <animateMotion dur="3.1s" begin="-0.7s" repeatCount="indefinite" path="M80 47 H38 L24 40" />
        </circle>
      </g>
      {/* Terminal nodes + arrival ping rings */}
      <circle cx="108" cy="8" r="2.6" fill="none" stroke="#67e8f9" strokeWidth="1" className="hud-node-ping" style={{ animationDuration: '2.8s', animationDelay: '2.1s', transformOrigin: '108px 8px' }} />
      <circle cx="108" cy="8" r="2.6" fill="#061221" stroke="#67e8f9" strokeWidth="1.3" />
      <circle cx="122" cy="30" r="3" fill="none" stroke="#22d3ee" strokeWidth="1.1" className="hud-node-ping" style={{ animationDuration: '2.4s', animationDelay: '0.9s', transformOrigin: '122px 30px' }} />
      <circle cx="122" cy="30" r="3" fill="#22d3ee" className="hud-dot-pulse" />
      <circle cx="100" cy="52" r="2.6" fill="none" stroke="#c084fc" strokeWidth="1" className="hud-node-ping" style={{ animationDuration: '3.2s', animationDelay: '2.8s', transformOrigin: '100px 52px' }} />
      <circle cx="100" cy="52" r="2.6" fill="#061221" stroke="#a855f7" strokeWidth="1.3" />
      <circle cx="72" cy="12" r="1.8" fill="#67e8f9" className="hud-dot-pulse" style={{ animationDelay: '0.8s' }} />
      <circle cx="80" cy="47" r="1.8" fill="#a855f7" className="hud-dot-pulse" style={{ animationDelay: '1.4s' }} />
    </svg>
  </div>
);

const ViewportMiniGraphic: React.FC = () => (
  <svg viewBox="0 0 58 34" className="h-8 w-14 shrink-0" aria-hidden="true">
    <rect x="2" y="2" width="54" height="30" rx="4" fill="rgba(15,28,48,0.85)" stroke="rgba(103,232,249,0.55)" strokeWidth="1.5" />
    <rect x="6" y="6" width="46" height="22" rx="1.5" fill="rgba(34,211,238,0.08)" stroke="rgba(148,163,184,0.28)" strokeWidth="1" />
    <circle cx="51" cy="17" r="1.2" fill="#67e8f9" />
    <line x1="20" y1="25" x2="38" y2="25" stroke="rgba(103,232,249,0.55)" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
);

const BrowserOsBadges: React.FC<{ os: string; browser: string }> = ({ os, browser }) => {
  const isWindows = /windows/i.test(os);
  const isMac = /mac|ios/i.test(os);
  const isEdge = /edge/i.test(browser);
  const isChrome = /chrome/i.test(browser);

  return (
    <div className="flex items-center gap-2 shrink-0" aria-hidden="true">
      {/* OS glyph */}
      <div className="flex h-7 w-7 items-center justify-center rounded-md bg-cyan-500/10 border border-cyan-400/25">
        {isWindows ? (
          <svg viewBox="0 0 24 24" className="h-4 w-4 fill-sky-400">
            <path d="M2 4.5 10.5 3.3v8.2H2V4.5Zm9.5-1.4L22 1.6v9.9H11.5V3.1ZM2 12.5h8.5v8.2L2 19.5v-7Zm9.5 0H22v9.9l-10.5-1.5v-8.4Z" />
          </svg>
        ) : isMac ? (
          <span className="text-[11px] font-bold text-cyan-200">OS</span>
        ) : (
          <Monitor size={14} className="text-sky-400" />
        )}
      </div>
      {/* Browser glyph */}
      <div className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500/10 border border-emerald-400/25">
        <svg viewBox="0 0 24 24" className="h-4 w-4">
          <defs>
            <linearGradient id="browserBadgeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={isEdge ? '#38bdf8' : isChrome ? '#34d399' : '#a78bfa'} />
              <stop offset="100%" stopColor={isEdge ? '#10b981' : isChrome ? '#22d3ee' : '#22d3ee'} />
            </linearGradient>
          </defs>
          <circle cx="12" cy="12" r="9.5" fill="none" stroke="url(#browserBadgeGrad)" strokeWidth="2.4" />
          <circle cx="12" cy="12" r="4" fill="url(#browserBadgeGrad)" />
          <path d="M12 2.5 A9.5 9.5 0 0 1 21 15" fill="none" stroke="#67e8f9" strokeWidth="1.6" strokeOpacity="0.65" />
        </svg>
      </div>
    </div>
  );
};

interface PanelTheme {
  headerText: string;
  accentLine: string;
  borderOuter: string;
  glowShadow: string;
  cornerColor: string;
  rowIconBg: string;
  rowIconText: string;
  rowBorder: string;
}

const PANEL_THEMES: Record<'cyan' | 'green' | 'purple', PanelTheme> = {
  cyan: {
    headerText: 'text-cyan-300',
    accentLine: 'from-cyan-400/80 via-indigo-400/45 to-violet-400/60',
    borderOuter: 'linear-gradient(155deg, rgba(34,211,238,0.85) 0%, rgba(56,189,248,0.28) 42%, rgba(168,85,247,0.8) 100%)',
    glowShadow: '0 0 28px rgba(34,211,238,0.16), inset 0 0 24px rgba(34,211,238,0.06)',
    cornerColor: 'bg-cyan-400',
    rowIconBg: 'bg-cyan-500/12 border-cyan-400/35',
    rowIconText: 'text-cyan-300',
    rowBorder: 'border-cyan-500/20',
  },
  green: {
    headerText: 'text-emerald-300',
    accentLine: 'from-emerald-400/80 via-cyan-400/50 to-teal-400/60',
    borderOuter: 'linear-gradient(155deg, rgba(52,211,153,0.85) 0%, rgba(34,211,238,0.3) 50%, rgba(45,212,191,0.82) 100%)',
    glowShadow: '0 0 28px rgba(16,185,129,0.16), inset 0 0 24px rgba(34,211,238,0.06)',
    cornerColor: 'bg-emerald-400',
    rowIconBg: 'bg-emerald-500/12 border-emerald-400/35',
    rowIconText: 'text-emerald-300',
    rowBorder: 'border-emerald-500/20',
  },
  purple: {
    headerText: 'text-violet-300',
    accentLine: 'from-violet-400/85 via-fuchsia-400/40 to-cyan-400/65',
    borderOuter: 'linear-gradient(155deg, rgba(168,85,247,0.88) 0%, rgba(129,140,248,0.3) 50%, rgba(34,211,238,0.78) 100%)',
    glowShadow: '0 0 28px rgba(168,85,247,0.17), inset 0 0 24px rgba(168,85,247,0.06)',
    cornerColor: 'bg-violet-400',
    rowIconBg: 'bg-violet-500/14 border-violet-400/35',
    rowIconText: 'text-violet-300',
    rowBorder: 'border-violet-500/20',
  },
};

const CHAMFER_CLIP = 'polygon(16px 0, calc(100% - 16px) 0, 100% 16px, 100% calc(100% - 16px), calc(100% - 16px) 100%, 16px 100%, 0 calc(100% - 16px), 0 16px)';

/* ───────────────────────── Main Overlay Component ───────────────────────── */

const Overlay: React.FC<OverlayProps> = ({ active, onActivate }) => {
  const [networkInfo, setNetworkInfo] = useState(initialNetworkInfo);
  const [networkUnavailable, setNetworkUnavailable] = useState(false);
  const [diagnostics, setDiagnostics] = useState<LocalDiagnostics | null>(null);
  const [sections, setSections] = useState<VisitorSection[]>([]);
  const [visibleSectionCount, setVisibleSectionCount] = useState(0);
  const [sequenceComplete, setSequenceComplete] = useState(false);
  const [localDate, setLocalDate] = useState<Date | null>(null);

  useEffect(() => {
    if (!active) return;

    let cancelled = false;
    let settled = false;
    let edgeData: VisitorNetworkInfo | null = null;
    const abortController = new AbortController();
    const initialDiagnostics = collectLocalDiagnostics();
    setNetworkInfo(initialNetworkInfo);
    setNetworkUnavailable(false);
    setDiagnostics(initialDiagnostics);
    setSections([]);
    setVisibleSectionCount(0);
    setSequenceComplete(false);
    setLocalDate(new Date());

    const finalize = (rawData: Partial<VisitorNetworkInfo> | null) => {
      if (cancelled || settled) return;
      settled = true;
      window.clearTimeout(fallbackTimer);
      const currentDiagnostics = collectLocalDiagnostics();
      const { info, isLiveEdge } = mergeWithFallback(rawData, currentDiagnostics);
      edgeData = info;
      setNetworkInfo(info);
      setNetworkUnavailable(!isLiveEdge);
      setDiagnostics(currentDiagnostics);
      setSections(createVisitorSections(info, currentDiagnostics, new Date()));
    };

    // Guarantee the overlay never stalls on LINKING if the API is slow, missing, or fails
    const fallbackTimer = window.setTimeout(() => {
      abortController.abort();
      finalize(null);
    }, 1200);

    const updateClock = () => setLocalDate(new Date());
    const updateDiagnostics = () => {
      const currentDiagnostics = collectLocalDiagnostics();
      setDiagnostics(currentDiagnostics);
      if (settled && edgeData) {
        setSections(createVisitorSections(edgeData, currentDiagnostics, new Date()));
      }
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
        return (await response.json()) as Partial<VisitorNetworkInfo>;
      })
      .catch(() => null)
      .then(data => finalize(data));

    return () => {
      cancelled = true;
      window.clearTimeout(fallbackTimer);
      abortController.abort();
      window.clearInterval(clockInterval);
      window.removeEventListener('resize', updateDiagnostics);
    };
  }, [active]);

  useEffect(() => {
    if (!active || sections.length === 0) return;

    let cancelled = false;
    const reveal = async () => {
      setVisibleSectionCount(0);
      setSequenceComplete(false);
      for (let i = 1; i <= sections.length; i += 1) {
        if (cancelled) return;
        setVisibleSectionCount(i);
        await new Promise(resolve => window.setTimeout(resolve, 95));
      }
      if (!cancelled) setSequenceComplete(true);
    };

    void reveal();
    return () => { cancelled = true; };
  }, [active, sections.length]);

  const language = diagnostics?.language.split(',')[0] || 'en';
  const timezone = diagnostics?.timezone || 'Detecting timezone…';
  let liveTime = '--:--:--';
  let liveDateLabel = '';
  if (localDate) {
    try {
      liveTime = new Intl.DateTimeFormat(language, {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
        timeZone: timezone === 'Detecting timezone…' ? undefined : timezone,
      }).format(localDate);
      liveDateLabel = new Intl.DateTimeFormat(language, {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: timezone === 'Detecting timezone…' ? undefined : timezone,
      }).format(localDate);
    } catch {
      liveTime = localDate.toTimeString().slice(0, 8);
      liveDateLabel = localDate.toDateString();
    }
  }

  const sectionState = networkInfo.ip
    ? networkUnavailable
      ? 'EDGE LIMITED'
      : 'EDGE LIVE'
    : 'LINKING';

  const isLiveBadge = sectionState === 'EDGE LIVE';
  const isLimitedBadge = sectionState === 'EDGE LIMITED';

  const panelGroups = useMemo(() => {
    const byId = new Map(sections.map((s, idx) => [s.id, { section: s, index: idx }]));
    return [
      {
        title: 'PUBLIC ADDRESS & TELEMETRY',
        theme: 'cyan' as const,
        items: ['public-address', 'local-time', 'language-viewport']
          .map(id => byId.get(id as VisitorSection['id']))
          .filter((item): item is { section: VisitorSection; index: number } => Boolean(item)),
      },
      {
        title: 'GEOLOCATION & CLIENT ENVIRONMENT',
        theme: 'green' as const,
        items: ['geo-location', 'browser-device', 'connection']
          .map(id => byId.get(id as VisitorSection['id']))
          .filter((item): item is { section: VisitorSection; index: number } => Boolean(item)),
      },
      {
        title: 'NETWORK & HARDWARE',
        theme: 'purple' as const,
        items: ['carrier-network', 'device-profile', 'privacy-status']
          .map(id => byId.get(id as VisitorSection['id']))
          .filter((item): item is { section: VisitorSection; index: number } => Boolean(item)),
      },
    ];
  }, [sections]);

  // Progress bar ratios derived from live local diagnostics
  const speedRatio = diagnostics?.downlinkMbps
    ? Math.min(100, Math.max(18, (diagnostics.downlinkMbps / 20) * 100))
    : 58;
  const coresRatio = diagnostics ? Math.min(100, Math.max(20, (diagnostics.coresValue / 16) * 100)) : 50;
  const memoryRatio = diagnostics ? Math.min(100, Math.max(20, (diagnostics.memoryValue / 32) * 100)) : 50;

  return (
    <div
      className={`cyber-welcome cyber-welcome--intel fixed inset-0 z-[150] flex flex-col overflow-hidden bg-[#03060a] font-mono text-gray-100 transition-all duration-700 will-change-transform ${
        active ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0 pointer-events-none'
      }`}
      style={{
        backgroundImage:
          'radial-gradient(ellipse 65% 45% at 50% 6%, rgba(34, 211, 238, 0.14), transparent 65%), radial-gradient(ellipse 45% 40% at 88% 12%, rgba(16, 185, 129, 0.1), transparent 62%), radial-gradient(ellipse 50% 45% at 15% 88%, rgba(139, 92, 246, 0.12), transparent 65%), linear-gradient(180deg, #03060a 0%, #050c18 55%, #07111e 100%)',
      }}
      aria-hidden={!active}
    >
      {/* Scoped GPU-accelerated electric HUD animations */}
      <style>{`
        @keyframes hudGridScan {
          0% { transform: translateY(-25vh); opacity: 0; }
          12% { opacity: 0.9; }
          88% { opacity: 0.9; }
          100% { transform: translateY(115vh); opacity: 0; }
        }
        @keyframes hudReticlePulse {
          0%, 100% { opacity: 0.58; filter: drop-shadow(0 0 2px rgba(34,211,238,0.25)); }
          50% { opacity: 1; filter: drop-shadow(0 0 7px rgba(34,211,238,0.75)); }
        }
        @keyframes hudEdgeSweepL {
          0% { transform: translateX(-100%); opacity: 0; }
          30% { opacity: 1; }
          100% { transform: translateX(260%); opacity: 0; }
        }
        @keyframes hudEdgeSweepR {
          0% { transform: translateX(100%); opacity: 0; }
          30% { opacity: 1; }
          100% { transform: translateX(-260%); opacity: 0; }
        }
        @keyframes hudLetterBoot {
          0% { opacity: 0; stroke-opacity: 0; }
          18% { opacity: 1; stroke-opacity: 1; }
          30% { opacity: 0.25; stroke-opacity: 0.35; }
          48% { opacity: 0.95; stroke-opacity: 1; }
          60% { opacity: 0.55; stroke-opacity: 0.6; }
          100% { opacity: 1; stroke-opacity: 1; }
        }
        @keyframes hudDashFlow {
          from { stroke-dashoffset: 0; }
          to { stroke-dashoffset: -18; }
        }
        @keyframes hudNeonFlicker {
          0%, 92%, 95%, 97.5%, 100% { opacity: 1; }
          93% { opacity: 0.84; }
          96% { opacity: 0.9; }
          98.2% { opacity: 0.82; }
        }
        @keyframes hudHashWave {
          0%, 100% { opacity: 0.28; filter: none; }
          25% { opacity: 1; filter: drop-shadow(0 0 5px currentColor); }
          55% { opacity: 0.42; filter: none; }
        }
        @keyframes hudDotPulse {
          0%, 100% { opacity: 0.72; transform: scale(0.95); }
          50% { opacity: 1; transform: scale(1.18); }
        }
        @keyframes hudWirePulse {
          0% { stroke-dashoffset: 118; opacity: 0; }
          10% { opacity: 1; }
          85% { opacity: 1; }
          100% { stroke-dashoffset: -18; opacity: 0; }
        }
        @keyframes hudNodePing {
          0% { transform: scale(1); opacity: 0.85; }
          38% { transform: scale(2.6); opacity: 0; }
          100% { transform: scale(2.6); opacity: 0; }
        }
        @keyframes hudHaloSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes hudEmblemBreathe {
          0%, 100% { filter: drop-shadow(0 0 10px rgba(34,211,238,0.5)) drop-shadow(0 0 18px rgba(168,85,247,0.22)); }
          50% { filter: drop-shadow(0 0 16px rgba(34,211,238,0.82)) drop-shadow(0 0 28px rgba(232,121,249,0.45)); }
        }
        @keyframes hudHeadTrace {
          from { stroke-dashoffset: 100; }
          to { stroke-dashoffset: -100; }
        }
        @keyframes hudEkgDraw {
          0% { stroke-dashoffset: 100; opacity: 0.55; }
          55% { stroke-dashoffset: 0; opacity: 1; }
          100% { stroke-dashoffset: -100; opacity: 0.55; }
        }
        @keyframes hudRadarArc {
          0%, 100% { opacity: 0.25; }
          45% { opacity: 1; }
        }
        @keyframes hudStatusPulse {
          0%, 100% { box-shadow: 0 0 14px rgba(16,185,129,0.22), inset 0 0 10px rgba(16,185,129,0.08); }
          50% { box-shadow: 0 0 24px rgba(16,185,129,0.48), inset 0 0 14px rgba(16,185,129,0.18); }
        }
        @keyframes hudPanelBeam {
          0% { transform: translateX(-110%); opacity: 0; }
          15% { opacity: 1; }
          85% { opacity: 1; }
          100% { transform: translateX(220%); opacity: 0; }
        }
        @keyframes hudBarShimmer {
          0% { transform: translateX(-120%) skewX(-20deg); }
          100% { transform: translateX(280%) skewX(-20deg); }
        }
        @keyframes hudChevronSlideL {
          0%, 100% { transform: translateX(-4px); opacity: 0.55; }
          50% { transform: translateX(4px); opacity: 1; }
        }
        @keyframes hudChevronSlideR {
          0%, 100% { transform: translateX(4px); opacity: 0.55; }
          50% { transform: translateX(-4px); opacity: 1; }
        }
        @keyframes hudLaunchSweep {
          0% { transform: translateX(-140%) skewX(-22deg); }
          45%, 100% { transform: translateX(260%) skewX(-22deg); }
        }
        @keyframes hudLaunchAura {
          0%, 100% { box-shadow: 0 0 24px rgba(34,211,238,0.34), 0 0 14px rgba(52,211,153,0.2); }
          50% { box-shadow: 0 0 34px rgba(34,211,238,0.58), 0 0 26px rgba(168,85,247,0.34); }
        }

        .hud-grid-scan { animation: hudGridScan 8.5s linear infinite; }
        .hud-reticle-pulse { animation: hudReticlePulse 3.8s ease-in-out infinite; }
        .hud-edge-sweep-l { animation: hudEdgeSweepL 4.4s linear infinite; }
        .hud-edge-sweep-r { animation: hudEdgeSweepR 4.4s linear infinite; }
        .hud-letter-boot { animation: hudLetterBoot 0.72s ease-out both; }
        .hud-dash-flow { animation: hudDashFlow 1.6s linear infinite; }
        .hud-neon-flicker { animation: hudNeonFlicker 7.5s linear infinite; }
        .hud-hash-wave { animation: hudHashWave 2.2s ease-in-out infinite; }
        .hud-dot-pulse { animation: hudDotPulse 2.1s ease-in-out infinite; }
        .hud-wire-pulse { stroke-dasharray: 18 100; animation: hudWirePulse 2.8s linear infinite; }
        .hud-node-ping { animation: hudNodePing 2.8s ease-out infinite; }
        .hud-halo-spin { animation: hudHaloSpin 22s linear infinite; }
        .hud-emblem-breathe { animation: hudEmblemBreathe 3.4s ease-in-out infinite; }
        .hud-head-trace { stroke-dasharray: 18 82; animation: hudHeadTrace 3.6s linear infinite; }
        .hud-ekg-draw { stroke-dasharray: 65 35; animation: hudEkgDraw 2.1s linear infinite; }
        .hud-radar-inner { animation: hudRadarArc 1.8s ease-in-out infinite; }
        .hud-radar-outer { animation: hudRadarArc 1.8s ease-in-out 0.32s infinite; }
        .hud-status-pulse { animation: hudStatusPulse 2.8s ease-in-out infinite; }
        .hud-panel-beam { animation: hudPanelBeam 5.2s ease-in-out infinite; }
        .hud-bar-shimmer { animation: hudBarShimmer 2.6s ease-in-out infinite; }
        .hud-chevron-l { animation: hudChevronSlideL 1.7s ease-in-out infinite; }
        .hud-chevron-r { animation: hudChevronSlideR 1.7s ease-in-out infinite; }
        .hud-launch-sweep { animation: hudLaunchSweep 3.8s ease-in-out infinite; }
        .hud-launch-aura { animation: hudLaunchAura 2.8s ease-in-out infinite; }

        @media (prefers-reduced-motion: reduce) {
          .hud-grid-scan,
          .hud-reticle-pulse,
          .hud-edge-sweep-l,
          .hud-edge-sweep-r,
          .hud-letter-boot,
          .hud-dash-flow,
          .hud-neon-flicker,
          .hud-hash-wave,
          .hud-dot-pulse,
          .hud-wire-pulse,
          .hud-node-ping,
          .hud-halo-spin,
          .hud-emblem-breathe,
          .hud-head-trace,
          .hud-ekg-draw,
          .hud-radar-inner,
          .hud-radar-outer,
          .hud-status-pulse,
          .hud-panel-beam,
          .hud-bar-shimmer,
          .hud-chevron-l,
          .hud-chevron-r,
          .hud-launch-sweep,
          .hud-launch-aura {
            animation: none !important;
          }
        }
      `}</style>

      {/* Subtle coordinate grid & scanlines */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.26]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(34,211,238,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(34,211,238,0.08) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
        aria-hidden="true"
      />
      {/* Slow vertical radar scanline sweep */}
      <div
        className="hud-grid-scan pointer-events-none absolute inset-x-0 top-0 h-28"
        style={{
          background:
            'linear-gradient(180deg, transparent 0%, rgba(34,211,238,0.06) 65%, rgba(103,232,249,0.22) 98%, transparent 100%)',
        }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, #67e8f9 0px, #67e8f9 1px, transparent 1px, transparent 4px)',
        }}
        aria-hidden="true"
      />

      {/* Outer HUD frame border + crisp L-shaped corner reticles */}
      <div className="pointer-events-none fixed inset-3 sm:inset-5 hidden sm:block" aria-hidden="true">
        <div className="absolute inset-0 border border-cyan-500/12" />
        {/* Top-left reticle */}
        <span className="hud-reticle-pulse absolute top-0 left-0 h-8 w-8 border-t-2 border-l-2 border-cyan-400/80" />
        <span className="absolute top-1.5 left-12 h-[1px] w-24 overflow-hidden bg-cyan-400/20">
          <span className="hud-edge-sweep-l block h-full w-10 bg-gradient-to-r from-transparent via-cyan-200 to-transparent" />
        </span>
        {/* Top-right reticle */}
        <span className="hud-reticle-pulse absolute top-0 right-0 h-8 w-8 border-t-2 border-r-2 border-cyan-400/80" style={{ animationDelay: '-0.9s' }} />
        <span className="absolute top-1.5 right-12 h-[1px] w-24 overflow-hidden bg-cyan-400/20">
          <span className="hud-edge-sweep-r block h-full w-10 bg-gradient-to-l from-transparent via-cyan-200 to-transparent" />
        </span>
        {/* Bottom-left reticle */}
        <span className="hud-reticle-pulse absolute bottom-0 left-0 h-8 w-8 border-b-2 border-l-2 border-cyan-400/80" style={{ animationDelay: '-1.9s' }} />
        {/* Bottom-right reticle */}
        <span className="hud-reticle-pulse absolute bottom-0 right-0 h-8 w-8 border-b-2 border-r-2 border-cyan-400/80" style={{ animationDelay: '-2.8s' }} />
      </div>

      {/* Main scrollable container (fits cleanly on desktop viewports) */}
      <div className="relative z-10 mx-auto flex min-h-0 w-full max-w-[1260px] flex-1 flex-col justify-between overflow-y-auto px-4 py-4 sm:px-8 sm:py-5 lg:py-6">
        {/* ─── TOP HERO HEADER ─── */}
        <header className="flex flex-col items-center shrink-0">
          {/* Neon Outlined Display Title */}
          <div className="hud-neon-flicker w-full max-w-[680px]">
            <svg
              viewBox="0 0 760 88"
              className="w-full h-auto overflow-visible"
              role="img"
              aria-label="MY MICKEY AI"
            >
              <defs>
                <linearGradient id="heroTitleGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#22d3ee" />
                  <stop offset="35%" stopColor="#67e8f9" />
                  <stop offset="62%" stopColor="#a78bfa" />
                  <stop offset="100%" stopColor="#c084fc" />
                </linearGradient>
                <linearGradient id="heroTitleShimmer" x1="-30%" y1="0%" x2="15%" y2="0%">
                  <stop offset="0%" stopColor="rgba(255,255,255,0)" />
                  <stop offset="50%" stopColor="rgba(224,242,254,0.95)" />
                  <stop offset="100%" stopColor="rgba(255,255,255,0)" />
                  <animate attributeName="x1" values="-45%;125%" dur="4.2s" repeatCount="indefinite" />
                  <animate attributeName="x2" values="-5%;165%" dur="4.2s" repeatCount="indefinite" />
                </linearGradient>
                <filter id="heroTitleGlow" x="-10%" y="-40%" width="120%" height="180%">
                  <feGaussianBlur stdDeviation="3.2" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              {/* Primary glowing neon outline with letter-by-letter power-on */}
              <text
                x="50%"
                y="64"
                textAnchor="middle"
                fill="rgba(8, 22, 42, 0.72)"
                stroke="url(#heroTitleGrad)"
                strokeWidth="2.8"
                strokeLinejoin="round"
                filter="url(#heroTitleGlow)"
                style={{
                  fontFamily: "'Orbitron', ui-sans-serif, sans-serif",
                  fontSize: '64px',
                  fontWeight: 700,
                  letterSpacing: '0.11em',
                }}
              >
                {'MY MICKEY AI'.split('').map((ch, idx) => (
                  <tspan
                    key={`t-${idx}`}
                    className="hud-letter-boot"
                    style={{ animationDelay: `${0.06 + idx * 0.065}s` }}
                  >
                    {ch}
                  </tspan>
                ))}
              </text>
              {/* Flowing dashed inner electric filament */}
              <text
                x="50%"
                y="64"
                textAnchor="middle"
                fill="none"
                stroke="rgba(226, 248, 255, 0.58)"
                strokeWidth="0.9"
                strokeDasharray="6 3"
                className="hud-dash-flow"
                style={{
                  fontFamily: "'Orbitron', ui-sans-serif, sans-serif",
                  fontSize: '64px',
                  fontWeight: 700,
                  letterSpacing: '0.11em',
                }}
              >
                MY MICKEY AI
              </text>
              {/* Traveling electric shimmer highlight across title outline */}
              <text
                x="50%"
                y="64"
                textAnchor="middle"
                fill="none"
                stroke="url(#heroTitleShimmer)"
                strokeWidth="2.2"
                strokeLinejoin="round"
                style={{
                  fontFamily: "'Orbitron', ui-sans-serif, sans-serif",
                  fontSize: '64px',
                  fontWeight: 700,
                  letterSpacing: '0.11em',
                }}
              >
                MY MICKEY AI
              </text>
            </svg>
          </div>

          {/* Subtitle Strip flanked by circuit lines & angled hash marks */}
          <div className="mt-0.5 flex items-center justify-center gap-2 sm:gap-3 w-full max-w-[540px]">
            <div className="flex items-center gap-1.5 flex-1 justify-end">
              <span className="hidden sm:inline-block h-[1px] flex-1 bg-gradient-to-r from-transparent to-cyan-400/70" />
              <span className="inline-flex text-[10px] tracking-[0.14em] text-cyan-300 font-bold select-none" aria-hidden="true">
                {[0, 1, 2, 3, 4].map(i => (
                  <span
                    key={`lh-${i}`}
                    className="hud-hash-wave"
                    style={{ animationDelay: `${(4 - i) * 0.16}s` }}
                  >
                    \
                  </span>
                ))}
              </span>
              <span className="h-[1.5px] w-6 sm:w-10 overflow-hidden bg-cyan-400/45 relative">
                <span className="hud-edge-sweep-r block h-full w-5 bg-cyan-200 shadow-[0_0_6px_#67e8f9]" style={{ animationDuration: '2.2s' }} />
              </span>
              <span className="hud-dot-pulse h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
            </div>
            <span
              className="text-sm sm:text-base font-bold tracking-[0.14em] bg-gradient-to-r from-emerald-300 via-cyan-200 to-violet-300 bg-clip-text text-transparent whitespace-nowrap"
              style={{ fontFamily: "'Orbitron', ui-sans-serif, sans-serif" }}
            >
              My Mickey AI
            </span>
            <div className="flex items-center gap-1.5 flex-1">
              <span className="hud-dot-pulse h-2 w-2 rounded-full bg-violet-400 shadow-[0_0_8px_#a855f7]" style={{ animationDelay: '-1s' }} />
              <span className="h-[1.5px] w-6 sm:w-10 overflow-hidden bg-violet-400/45 relative">
                <span className="hud-edge-sweep-l block h-full w-5 bg-violet-200 shadow-[0_0_6px_#c084fc]" style={{ animationDuration: '2.2s' }} />
              </span>
              <span className="inline-flex text-[10px] tracking-[0.14em] text-violet-300 font-bold select-none" aria-hidden="true">
                {[0, 1, 2, 3, 4].map(i => (
                  <span
                    key={`rh-${i}`}
                    className="hud-hash-wave"
                    style={{ animationDelay: `${i * 0.16}s` }}
                  >
                    /
                  </span>
                ))}
              </span>
              <span className="hidden sm:inline-block h-[1px] flex-1 bg-gradient-to-l from-transparent to-violet-400/70" />
            </div>
          </div>

          {/* Flanking Pill Badges + Centerpiece Emblem */}
          <div className="mt-2 sm:mt-1 flex w-full flex-col lg:flex-row items-center justify-between gap-2.5 lg:gap-4 px-1">
            {/* Left Pill Badge */}
            <div className="inline-flex items-center gap-2.5 rounded-full border border-cyan-400/45 bg-[#081224]/85 px-4 py-1.5 shadow-[0_0_18px_rgba(34,211,238,0.16),inset_0_0_12px_rgba(168,85,247,0.16)] lg:min-w-[270px] justify-center">
              <span className="relative flex h-2 w-2 items-center justify-center">
                <span className="absolute inline-flex h-full w-full rounded-full bg-fuchsia-400 opacity-75 animate-ping" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-fuchsia-400 shadow-[0_0_8px_#e879f9]" />
              </span>
              <span className="text-[10px] sm:text-[11px] font-semibold tracking-[0.16em] text-cyan-100 whitespace-nowrap">
                VISITOR INTELLIGENCE OVERLAY
              </span>
              <svg viewBox="0 0 32 16" className="h-3.5 w-6 text-cyan-300 shrink-0 overflow-visible" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                <path d="M1 9 H7 L10 3 L14 14 L18 6 L21 10 L24 9 H31" strokeOpacity="0.25" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M1 9 H7 L10 3 L14 14 L18 6 L21 10 L24 9 H31" pathLength={100} className="hud-ekg-draw" stroke="#67e8f9" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>

            {/* Center Emblem with Circuit Traces */}
            <div className="flex items-center justify-center flex-1">
              <CyberMickeyEmblem />
            </div>

            {/* Right Status Pill Badge */}
            <div
              className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 border lg:min-w-[140px] justify-center transition-colors ${
                isLiveBadge
                  ? 'hud-status-pulse border-emerald-400/65 bg-emerald-950/50 text-emerald-300 shadow-[0_0_18px_rgba(16,185,129,0.28)]'
                  : isLimitedBadge
                  ? 'border-amber-400/55 bg-amber-950/40 text-amber-300 shadow-[0_0_18px_rgba(245,158,11,0.22)]'
                  : 'border-cyan-400/50 bg-cyan-950/45 text-cyan-300 shadow-[0_0_18px_rgba(34,211,238,0.22)]'
              }`}
            >
              <span className="relative flex h-2 w-2 items-center justify-center">
                <span
                  className={`absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping ${
                    isLiveBadge ? 'bg-emerald-400' : isLimitedBadge ? 'bg-amber-400' : 'bg-cyan-400'
                  }`}
                />
                <span
                  className={`relative inline-flex h-2 w-2 rounded-full ${
                    isLiveBadge
                      ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]'
                      : isLimitedBadge
                      ? 'bg-amber-400 shadow-[0_0_8px_#fbbf24]'
                      : 'bg-cyan-400 shadow-[0_0_8px_#22d3ee]'
                  }`}
                />
              </span>
              <span className="text-[10px] sm:text-[11px] font-bold tracking-[0.18em] whitespace-nowrap">
                {sectionState}
              </span>
              <svg viewBox="0 0 20 16" className="h-3.5 w-4 shrink-0 overflow-visible" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <circle cx="10" cy="8" r="1.6" fill="currentColor" />
                <circle cx="10" cy="8" r="2.2" fill="none" stroke="currentColor" strokeWidth="0.9" className="hud-node-ping" style={{ animationDuration: '2s', transformOrigin: '10px 8px' }} />
                <path d="M6.5 4.8 A5 5 0 0 0 6.5 11.2" strokeLinecap="round" className="hud-radar-inner" />
                <path d="M13.5 4.8 A5 5 0 0 1 13.5 11.2" strokeLinecap="round" className="hud-radar-inner" />
                <path d="M3.8 2.6 A8.5 8.5 0 0 0 3.8 13.4" strokeLinecap="round" className="hud-radar-outer" />
                <path d="M16.2 2.6 A8.5 8.5 0 0 1 16.2 13.4" strokeLinecap="round" className="hud-radar-outer" />
              </svg>
            </div>
          </div>
        </header>

        {/* ─── MAIN 3-COLUMN GROUPED HUD CONTAINERS ─── */}
        <section
          aria-label="Live visitor intelligence"
          className="my-4 lg:my-5 grid grid-cols-1 lg:grid-cols-3 gap-4 xl:gap-5 items-stretch"
        >
          {panelGroups.map((group, groupIndex) => {
            const theme = PANEL_THEMES[group.theme];
            return (
              <div
                key={group.title}
                className="relative p-[1.5px] flex flex-col overflow-hidden"
                style={{
                  clipPath: CHAMFER_CLIP,
                  background: theme.borderOuter,
                  boxShadow: theme.glowShadow,
                }}
              >
                {/* Moving light-beam trace along top chamfered edge */}
                <span
                  className="hud-panel-beam pointer-events-none absolute top-0 left-0 h-[2.5px] w-2/3 z-20"
                  style={{
                    animationDelay: `${groupIndex * 1.4}s`,
                    background:
                      group.theme === 'cyan'
                        ? 'linear-gradient(90deg, transparent 0%, rgba(165,243,252,0.95) 50%, transparent 100%)'
                        : group.theme === 'green'
                        ? 'linear-gradient(90deg, transparent 0%, rgba(110,231,183,0.95) 50%, transparent 100%)'
                        : 'linear-gradient(90deg, transparent 0%, rgba(216,180,254,0.95) 50%, transparent 100%)',
                  }}
                  aria-hidden="true"
                />
                <div
                  className="relative flex flex-1 flex-col bg-[#060f1d]/95 backdrop-blur-md p-3.5 sm:p-4 overflow-hidden"
                  style={{ clipPath: CHAMFER_CLIP }}
                >
                  {/* Decorative glowing top-corner tabs */}
                  <span className={`pointer-events-none absolute top-0 left-8 h-[2px] w-14 opacity-80 ${theme.cornerColor}`} />
                  <span className={`pointer-events-none absolute top-0 right-8 h-[2px] w-14 opacity-80 ${theme.cornerColor}`} />

                  {/* Angled Panel Header */}
                  <div className="mb-3 pb-2 border-b border-white/10 relative">
                    <h2 className={`text-[10.5px] sm:text-[11px] font-bold tracking-[0.18em] uppercase ${theme.headerText}`}>
                      {group.title}
                    </h2>
                    <span className={`mt-1.5 relative block h-[1px] w-full overflow-hidden bg-gradient-to-r ${theme.accentLine}`}>
                      <span
                        className="hud-panel-beam absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/90 to-transparent"
                        style={{ animationDelay: `${groupIndex * 1.4 + 0.6}s` }}
                        aria-hidden="true"
                      />
                    </span>
                  </div>

                  {/* 3 Stacked Diagnostic Rows */}
                  <div className="flex flex-1 flex-col gap-2.5 justify-between">
                    {group.items.map(({ section, index }) => {
                      const isVisible = index < visibleSectionCount || sequenceComplete;
                      return (
                        <div
                          key={section.id}
                          className={`rounded-lg border ${theme.rowBorder} bg-[#0b1628]/78 px-3.5 py-3 transition-all duration-300 ${
                            isVisible ? 'opacity-100 translate-y-0' : 'opacity-20 translate-y-1'
                          }`}
                        >
                          {/* Row Label */}
                          <div className="flex items-center gap-2 text-[9.5px] uppercase tracking-[0.16em] text-slate-400 mb-1.5">
                            <section.Icon size={13} className={`${theme.rowIconText} shrink-0`} strokeWidth={1.8} aria-hidden="true" />
                            <span>{section.label}</span>
                          </div>

                          {/* Custom rich content per row matching the reference HUD */}
                          {section.id === 'local-time' ? (
                            <div className="flex items-center gap-3.5">
                              <AnalogClock date={localDate} />
                              <div className="min-w-0">
                                <div className="text-lg sm:text-xl font-bold tracking-wider text-white tabular-nums leading-tight">
                                  {liveTime}
                                </div>
                                <div className="text-[11px] text-slate-300 mt-0.5 truncate">
                                  {liveDateLabel || section.detail}
                                </div>
                                <div className="text-[10px] text-slate-400 truncate">
                                  {section.extra || timezone}
                                </div>
                              </div>
                            </div>
                          ) : section.id === 'language-viewport' ? (
                            <div className="flex items-center justify-between gap-3">
                              <div className="min-w-0">
                                <div className="text-sm font-bold text-white truncate">
                                  {section.value}
                                </div>
                                <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                                  {section.detail}
                                </div>
                              </div>
                              <ViewportMiniGraphic />
                            </div>
                          ) : section.id === 'geo-location' ? (
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-emerald-400/35 bg-emerald-500/10">
                                <MapPin size={16} className="text-emerald-300" aria-hidden="true" />
                              </div>
                              <div className="min-w-0">
                                <div className="text-sm font-bold text-white leading-snug break-words">
                                  {section.flag && <span className="mr-1.5">{section.flag}</span>}
                                  {section.value}
                                </div>
                                <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                                  {section.detail}
                                </div>
                              </div>
                            </div>
                          ) : section.id === 'browser-device' ? (
                            <div className="flex items-center justify-between gap-3">
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-cyan-400/30 bg-cyan-500/10">
                                  <Monitor size={15} className="text-cyan-300" aria-hidden="true" />
                                </div>
                                <div className="min-w-0">
                                  <div className="text-sm font-bold text-white truncate">
                                    {section.value}
                                  </div>
                                  <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                                    {section.detail}
                                  </div>
                                </div>
                              </div>
                              <BrowserOsBadges
                                os={diagnostics?.operatingSystem || ''}
                                browser={diagnostics?.browser || ''}
                              />
                            </div>
                          ) : section.id === 'connection' ? (
                            <div className="flex items-center justify-between gap-3">
                              <div className="min-w-0">
                                <div className="text-sm font-bold text-white truncate">
                                  {section.value}
                                </div>
                                <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                                  {section.detail}
                                </div>
                              </div>
                              <div className="flex flex-col items-end shrink-0 gap-1 w-24">
                                <div className="h-1.5 w-full rounded-full bg-slate-800/90 overflow-hidden border border-white/10">
                                  <div
                                    className="relative overflow-hidden h-full rounded-full bg-gradient-to-r from-violet-400 via-cyan-400 to-emerald-400 shadow-[0_0_8px_rgba(34,211,238,0.6)] transition-all duration-700"
                                    style={{ width: `${speedRatio}%` }}
                                  >
                                    <span className="hud-bar-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/75 to-transparent" />
                                  </div>
                                </div>
                                <span className="text-[9px] text-slate-400 tracking-wider">Connect Speed</span>
                              </div>
                            </div>
                          ) : section.id === 'device-profile' ? (
                            <div className="flex items-center justify-between gap-3">
                              <div className="min-w-0">
                                <div className="text-sm font-bold text-white truncate">
                                  {section.value}
                                </div>
                                <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                                  {section.detail}
                                </div>
                              </div>
                              <div className="flex flex-col gap-1.5 shrink-0 w-20" aria-hidden="true">
                                <div className="h-1.5 w-full rounded-full bg-slate-800/90 overflow-hidden border border-white/10">
                                  <div
                                    className="relative overflow-hidden h-full rounded-full bg-gradient-to-r from-violet-400 to-cyan-400 shadow-[0_0_6px_rgba(168,85,247,0.6)]"
                                    style={{ width: `${coresRatio}%` }}
                                  >
                                    <span className="hud-bar-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/70 to-transparent" style={{ animationDelay: '-0.8s' }} />
                                  </div>
                                </div>
                                <div className="h-1.5 w-full rounded-full bg-slate-800/90 overflow-hidden border border-white/10">
                                  <div
                                    className="relative overflow-hidden h-full rounded-full bg-gradient-to-r from-fuchsia-400 to-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.5)]"
                                    style={{ width: `${memoryRatio}%` }}
                                  >
                                    <span className="hud-bar-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/70 to-transparent" style={{ animationDelay: '-1.7s' }} />
                                  </div>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div>
                              <div className="text-[15px] font-bold text-white tracking-wide break-words">
                                {section.value}
                              </div>
                              <div className="text-[11px] text-slate-400 mt-0.5">
                                {section.detail}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                    {/* Placeholder skeleton lines while initial fetch is resolving */}
                    {group.items.length === 0 && [0, 1, 2].map(slot => (
                      <div
                        key={slot}
                        className="h-[74px] rounded-lg border border-white/8 bg-[#0b1628]/45 px-3.5 py-3 animate-pulse"
                      >
                        <div className="h-2.5 w-24 rounded bg-slate-700/60 mb-3" />
                        <div className="h-3.5 w-3/4 rounded bg-slate-700/45" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </section>

        {/* ─── BOTTOM STATUS LINE & LAUNCH BUTTON ─── */}
        <footer className="shrink-0 pt-1">
          {/* Thin HUD Status Line */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-cyan-500/18 text-[10px] tracking-[0.16em]">
            <span className="inline-flex items-center gap-2 text-slate-200 font-semibold">
              <span
                className={`h-2 w-2 rounded-full animate-pulse ${
                  isLiveBadge
                    ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]'
                    : isLimitedBadge
                    ? 'bg-amber-400 shadow-[0_0_8px_#fbbf24]'
                    : 'bg-cyan-400 shadow-[0_0_8px_#22d3ee]'
                }`}
                aria-hidden="true"
              />
              {sectionState}
            </span>
            <span className="text-slate-400 uppercase text-[9.5px] sm:text-[10px]">
              LOCAL <span className="text-cyan-200 font-semibold tabular-nums">{liveTime}</span> · {timezone}{' '}
              <span className="mx-1.5 text-slate-600">|</span>
              <span className="text-slate-300">EPHEMERAL / NO PROFILE STORED</span>
            </span>
          </div>

          {/* Launch Button flanked by inward-pointing neon chevrons */}
          <div className="mt-3.5 flex items-center justify-center gap-3 sm:gap-5">
            {/* Left chevron trace */}
            <div
              className={`hidden sm:flex items-center gap-2 transition-all duration-300 ${
                active && sequenceComplete ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-2'
              }`}
              aria-hidden="true"
            >
              <span className="relative overflow-hidden h-[1.5px] w-16 md:w-28 bg-gradient-to-r from-transparent to-cyan-400/75">
                <span className="hud-edge-sweep-l block h-full w-10 bg-gradient-to-r from-transparent via-white to-transparent" style={{ animationDuration: '2s' }} />
              </span>
              <span className="hud-chevron-l h-3 w-3 rotate-45 border-t-2 border-r-2 border-cyan-300 shadow-[0_0_8px_rgba(34,211,238,0.85)]" />
            </div>

            <button
              type="button"
              onClick={onActivate}
              className={`group relative p-[1.5px] transition-all duration-300 ${
                active && sequenceComplete
                  ? 'hud-launch-aura opacity-100 translate-y-0 scale-100'
                  : 'opacity-0 translate-y-2 scale-95 pointer-events-none'
              }`}
              style={{
                clipPath: 'polygon(12px 0, calc(100% - 12px) 0, 100% 50%, calc(100% - 12px) 100%, 12px 100%, 0 50%)',
                background: 'linear-gradient(90deg, #22d3ee 0%, #34d399 50%, #a855f7 100%)',
              }}
              aria-label="Meet Mickey AI and open the workspace"
              aria-hidden={!active || !sequenceComplete}
              tabIndex={active && sequenceComplete ? 0 : -1}
            >
              <span
                className="relative overflow-hidden flex items-center gap-2.5 bg-[#081626]/95 px-7 sm:px-9 py-2.5 text-xs sm:text-sm font-bold tracking-[0.22em] text-cyan-100 uppercase transition-colors group-hover:bg-[#0c2238] group-hover:text-white"
                style={{
                  clipPath: 'polygon(11px 0, calc(100% - 11px) 0, 100% 50%, calc(100% - 11px) 100%, 11px 100%, 0 50%)',
                  fontFamily: "'Orbitron', ui-sans-serif, sans-serif",
                }}
              >
                {active && sequenceComplete && (
                  <span
                    className="hud-launch-sweep pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-cyan-200/35 to-transparent"
                    aria-hidden="true"
                  />
                )}
                <ArrowUp
                  size={16}
                  strokeWidth={2.2}
                  className="relative text-emerald-300 transition-transform group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
                <span className="relative">MEET MICKEY AI</span>
              </span>
            </button>

            {/* Right chevron trace */}
            <div
              className={`hidden sm:flex items-center gap-2 transition-all duration-300 ${
                active && sequenceComplete ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-2'
              }`}
              aria-hidden="true"
            >
              <span className="hud-chevron-r h-3 w-3 -rotate-45 border-t-2 border-l-2 border-cyan-300 shadow-[0_0_8px_rgba(34,211,238,0.85)]" />
              <span className="relative overflow-hidden h-[1.5px] w-16 md:w-28 bg-gradient-to-l from-transparent to-cyan-400/75">
                <span className="hud-edge-sweep-r block h-full w-10 bg-gradient-to-l from-transparent via-white to-transparent" style={{ animationDuration: '2s' }} />
              </span>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default Overlay;
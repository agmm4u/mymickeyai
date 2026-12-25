
import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { feedbackService } from '../services/feedbackService';
import { statsService, SessionStats } from '../services/statsService';
import { agentMemoryService } from '../services/agentMemoryService';
import { ttsService } from '../services/ttsService';
import {
  Send,
  Upload,
  Mic,
  Check,
  ExternalLink,
  Globe,
  MessageSquare,
  Edit3,
  Monitor,
  FileCode,
  FileText,
  Layout,
  Image as ImageIcon,
  Video,
  Radio,
  MicOff,
  Paperclip,
  ThumbsUp,
  ThumbsDown,
  Copy,
  RefreshCw,
  Share2,
  Volume2,
  VolumeX,
  Loader2,
  Pencil,
  ChevronDown,
  Phone,
  Download,
  X,
  Square,
  Sparkles,
  Zap,
  FileDown,
  Search,
  Command,
  CornerDownLeft,
  Keyboard,
  Info,
  BarChart3,
  Activity,
  AlertCircle,
  Clock,
  TrendingUp,
  Hash,
  Pin,
  Brain,
  ChevronRight,
  User,
  Trash2,
  Save,
  ToggleLeft,
  ToggleRight,
  Briefcase,
  Heart,
  Languages,
  MapPin,
  Calendar,
  Gamepad2,
  Table2,
  Braces,
  ArrowDown,
  ArrowUp,
  BookOpen,
  Bot,
  Bug,
  CheckCircle2,
  Gauge,
  Lightbulb,
  ListChecks,
  Mail,
  Map,
  Ruler,
  Wrench,
  type LucideIcon
} from 'lucide-react';
import ReactMarkdown, { defaultUrlTransform, type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import remarkBreaks from 'remark-breaks';
import rehypeKatex from 'rehype-katex';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/cjs/styles/prism';
import { Message, NeuralTool, SettingsState, WorkspaceMode, FileAttachment } from '../types';
import { AGENT_VOICE_MAP } from '../constants';
import VoiceCallModal from './VoiceCallModal';

// ============================================================================
// COLLAPSIBLE CODE BLOCK — foldable with arrow toggle
// ============================================================================
const CollapsibleCode: React.FC<{
  language: string;
  codeString: string;
  onCopy: (id: string, text: string) => void;
  msgId: string;
}> = ({ language, codeString, onCopy, msgId }) => {
  const [collapsed, setCollapsed] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const lineCount = codeString.split('\n').length;
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Determine if this code block is previewable (HTML, CSS, JS, JSX, TSX)
  const lang = language.toLowerCase();
  const isPreviewable = ['html', 'htm', 'css', 'javascript', 'js', 'jsx', 'tsx', 'typescript', 'ts', 'svg'].includes(lang);

  // Build the sandboxed HTML content for preview
  const buildPreviewHTML = () => {
    if (lang === 'html' || lang === 'htm') {
      // If it looks like a full HTML doc, use as-is; otherwise wrap in body
      if (codeString.includes('<html') || codeString.includes('<!DOCTYPE') || codeString.includes('<!doctype')) {
        return codeString;
      }
      return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;padding:16px;font-family:system-ui,-apple-system,sans-serif;background:#fff;color:#111;}</style></head><body>${codeString}</body></html>`;
    }
    if (lang === 'css') {
      return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${codeString}</style></head><body><div class="preview"><h1>CSS Preview</h1><p>This is a paragraph with the applied styles.</p><button>Button</button><a href="#">Link</a><ul><li>Item 1</li><li>Item 2</li></ul></div></body></html>`;
    }
    if (['javascript', 'js', 'jsx', 'tsx', 'typescript', 'ts'].includes(lang)) {
      return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{margin:0;padding:16px;font-family:'JetBrains Mono',monospace;background:#0d0d0d;color:#e0e0e0;font-size:13px;} .log-line{padding:2px 0;border-bottom:1px solid #1a1a1a;} .log-error{color:#f38ba8;} .log-warn{color:#febc2e;}</style></head><body><div id="output"></div><script>
const _out=document.getElementById('output');
const _log=(t,c)=>{const d=document.createElement('div');d.className='log-line'+(c?' log-'+c:'');d.textContent=typeof t==='object'?JSON.stringify(t,null,2):String(t);_out.appendChild(d);};
const origLog=console.log,origErr=console.error,origWarn=console.warn;
console.log=(...a)=>{a.forEach(x=>_log(x));origLog(...a);};
console.error=(...a)=>{a.forEach(x=>_log(x,'error'));origErr(...a);};
console.warn=(...a)=>{a.forEach(x=>_log(x,'warn'));origWarn(...a);};
window.onerror=(m)=>{_log('Error: '+m,'error');};
try{${codeString}}catch(e){_log('Error: '+e.message,'error');}
</script></body></html>`;
    }
    if (lang === 'svg') {
      return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{margin:0;padding:16px;background:#fff;display:flex;align-items:center;justify-content:center;min-height:100vh;}</style></head><body>${codeString}</body></html>`;
    }
    return '';
  };

  return (
    <div className="my-4 rounded-xl overflow-hidden bg-[#0d0d0d] border border-[#262626] shadow-2xl">
      {/* Header Bar — clickable to toggle */}
      <div
        className="flex items-center justify-between px-4 py-3 bg-[#161616] border-b border-[#262626] cursor-pointer select-none hover:bg-[#1a1a1a] transition-colors"
        onClick={() => setCollapsed(!collapsed)}
      >
        <div className="flex items-center gap-3">
          {/* Collapse arrow */}
          <ChevronRight
            size={16}
            className={`text-gray-500 transition-transform duration-200 ${collapsed ? '' : 'rotate-90'}`}
          />
          {/* macOS-style dots */}
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-full bg-[#ff5f57]"></div>
            <div className="w-3 h-3 rounded-full bg-[#febc2e]"></div>
            <div className="w-3 h-3 rounded-full bg-[#28c840]"></div>
          </div>
          {/* Language badge */}
          <span className="text-xs font-medium text-gray-400 bg-[#262626] px-2.5 py-1 rounded-md">
            {language.toUpperCase() || 'CODE'}
          </span>
          <span className="text-[10px] text-gray-600">{lineCount} lines</span>
        </div>
        <div className="flex items-center gap-1.5">
          {/* Run / Preview button for supported languages */}
          {isPreviewable && (
            <button
              onClick={(e) => { e.stopPropagation(); setShowPreview(!showPreview); setCollapsed(false); }}
              className={`flex items-center gap-1.5 text-xs transition-all duration-200 px-3 py-1.5 rounded-lg ${showPreview ? 'text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20' : 'text-gray-500 hover:text-emerald-400 hover:bg-emerald-500/10'}`}
              title={showPreview ? 'Hide preview' : 'Run & preview'}
            >
              {showPreview ? <Square size={13} /> : <Monitor size={13} />}
              <span>{showPreview ? 'Stop' : 'Run'}</span>
            </button>
          )}
          {/* Copy button — stop propagation so clicking copy doesn't toggle collapse */}
          <button
            onClick={(e) => { e.stopPropagation(); onCopy(msgId + '-code-' + Math.random(), codeString); }}
            className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-white transition-all duration-200 px-3 py-1.5 rounded-lg hover:bg-white/5"
          >
            <Copy size={14} />
            <span>Copy</span>
          </button>
        </div>
      </div>
      {/* Code content — collapsible */}
      {!collapsed && !showPreview && (
        <SyntaxHighlighter
          style={oneDark}
          language={language || 'text'}
          PreTag="div"
          showLineNumbers={true}
          lineNumberStyle={{
            minWidth: '3em',
            paddingRight: '1em',
            color: '#4a4a5a',
            textAlign: 'right',
            userSelect: 'none',
            borderRight: '1px solid #262626',
            marginRight: '1em',
          }}
          customStyle={{
            margin: 0,
            padding: '1.25rem',
            maxWidth: '100%',
            overflowX: 'auto',
            background: '#0d0d0d',
            fontSize: '13px',
            lineHeight: '1.6',
            fontFamily: '"JetBrains Mono", "Fira Code", "SF Mono", Consolas, monospace',
          }}
          codeTagProps={{
            style: { fontFamily: '"JetBrains Mono", "Fira Code", "SF Mono", Consolas, monospace' }
          }}
        >
          {codeString}
        </SyntaxHighlighter>
      )}
      {/* Live Preview — sandboxed iframe */}
      {showPreview && (
        <div className="relative">
          <div className="flex items-center justify-between px-3 py-1.5 bg-[#0a0a0a] border-b border-[#262626]">
            <span className="text-[10px] text-emerald-400 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              Live Preview
            </span>
            <button
              onClick={() => { setShowPreview(false); }}
              className="text-[10px] text-gray-500 hover:text-gray-300 flex items-center gap-1 px-2 py-0.5 rounded hover:bg-white/5 transition-colors"
            >
              <FileCode size={10} /> Show Code
            </button>
          </div>
          <iframe
            ref={iframeRef}
            srcDoc={buildPreviewHTML()}
            sandbox="allow-scripts"
            className="w-full border-0 bg-white"
            style={{ minHeight: '200px', maxHeight: '500px', height: '300px' }}
            title="Code Preview"
          />
        </div>
      )}
    </div>
  );
};

// ============================================================================
// COLLAPSIBLE IMAGE — foldable image with preview thumbnail when collapsed
// ============================================================================
const CollapsibleImage: React.FC<{
  src: string;
  alt: string;
  onLightbox: (src: string) => void;
  onShare: (src: string) => void;
  onDownload: (src: string) => void;
}> = ({ src, alt, onLightbox, onShare, onDownload }) => {
  const [collapsed, setCollapsed] = useState(false);
  const isGeneratedImage = alt === 'Generated Image';

  return (
    <div className="my-3 rounded-xl overflow-hidden border border-[#262626] shadow-lg">
      {/* Header — clickable to toggle */}
      <div
        className="flex items-center justify-between px-3 py-2 bg-[#161616] border-b border-[#262626] cursor-pointer select-none hover:bg-[#1a1a1a] transition-colors"
        onClick={() => setCollapsed(!collapsed)}
      >
        <div className="flex items-center gap-2">
          <ChevronRight
            size={14}
            className={`text-gray-500 transition-transform duration-200 ${collapsed ? '' : 'rotate-90'}`}
          />
          <ImageIcon size={14} className="text-purple-400" />
          <span className="text-xs text-gray-400">
            {isGeneratedImage ? 'AI Generated Image' : (alt || 'Image')}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={(e) => { e.stopPropagation(); onLightbox(src); }}
            className="p-1.5 text-gray-500 hover:text-white hover:bg-white/10 rounded-lg transition-all"
            title="View full size"
          >
            <ExternalLink size={12} />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onDownload(src); }}
            className="p-1.5 text-gray-500 hover:text-cyan-400 hover:bg-cyan-500/10 rounded-lg transition-all"
            title="Download"
          >
            <Download size={12} />
          </button>
        </div>
      </div>
      {/* Image content — collapsible */}
      {!collapsed && (
        <div className={`relative group/imgbox ${isGeneratedImage ? 'max-w-[300px]' : 'max-w-full'}`}>
          <img
            src={src}
            alt={alt || 'Image'}
            className={`w-full h-auto transition-all duration-200 ${isGeneratedImage ? 'aspect-square object-cover' : ''}`}
            loading="lazy"
          />
          {/* Hover overlay */}
          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover/imgbox:opacity-100 transition-opacity duration-200 flex items-center justify-center gap-3">
            <button
              onClick={() => onLightbox(src)}
              className="p-2.5 bg-white/20 hover:bg-white/30 rounded-full transition-all text-white"
              title="View full size"
            >
              <ExternalLink size={18} />
            </button>
            <button
              onClick={() => onShare(src)}
              className="p-2.5 bg-white/20 hover:bg-white/30 rounded-full transition-all text-white"
              title="Share"
            >
              <Share2 size={18} />
            </button>
            <button
              onClick={() => onDownload(src)}
              className="p-2.5 bg-cyan-500/30 hover:bg-cyan-500/50 rounded-full transition-all text-white"
              title="Download"
            >
              <Download size={18} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// LINK PREVIEW CARD — fetches OG metadata and shows rich preview + inline browser
// ============================================================================
const LinkPreviewCard: React.FC<{
  href: string;
  children: React.ReactNode;
}> = ({ href, children }) => {
  type LinkPreview = {
    title: string; description: string; image: string; siteName: string; favicon: string; domain: string;
  };
  const [preview, setPreview] = useState<LinkPreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [collapsed, setCollapsed] = useState(false);
  const [showEmbed, setShowEmbed] = useState(false);
  const [iframeLoading, setIframeLoading] = useState(false);
  const fetchedRef = useRef(false);

  // Detect if URL points to an image/video/binary — skip preview for those
  const isMediaUrl = (url: string) => {
    const lower = url.toLowerCase();
    const mediaExts = ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.bmp', '.ico', '.mp4', '.webm', '.mov', '.avi', '.mp3', '.wav', '.ogg', '.pdf'];
    if (mediaExts.some(ext => lower.split('?')[0].endsWith(ext))) return true;
    // Azure blob / DALL-E URLs
    if (lower.includes('blob.core.windows.net') && lower.includes('image')) return true;
    if (lower.includes('oaidalleapi')) return true;
    // Data URIs
    if (lower.startsWith('data:')) return true;
    return false;
  };

  const handleLinkClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setShowEmbed(true);
    setIframeLoading(true);
  };

  useEffect(() => {
    if (fetchedRef.current) return;
    fetchedRef.current = true;

    // Only fetch preview for http(s) links that are NOT media files
    if (!href || (!href.startsWith('http://') && !href.startsWith('https://')) || isMediaUrl(href)) {
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    fetch(`/api/agents/tools/link-preview?url=${encodeURIComponent(href)}`, { signal: controller.signal })
      .then(r => r.json() as Promise<{ success?: boolean; data?: Partial<LinkPreview> }>)
      .then(result => {
        const data = result.data;
        if (result.success && typeof data?.title === 'string') {
          setPreview({
            title: data.title,
            description: data.description || '',
            image: data.image || '',
            siteName: data.siteName || '',
            favicon: data.favicon || '',
            domain: data.domain || '',
          });
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));

    return () => controller.abort();
  }, [href]);

  // Inline embedded browser view
  const EmbeddedBrowser = () => (
    <span className="block mt-2 rounded-xl overflow-hidden border border-[#262626] bg-[#111] shadow-xl">
      {/* Browser toolbar */}
      <span className="flex items-center gap-2 px-3 py-2 bg-[#161616] border-b border-[#262626]">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500/80"></span>
          <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/80"></span>
          <span className="w-2.5 h-2.5 rounded-full bg-green-500/80"></span>
        </span>
        {/* URL bar */}
        <span className="flex-1 flex items-center gap-2 px-3 py-1 bg-[#0d0d0d] rounded-lg border border-[#333] text-[11px] text-gray-400 truncate font-mono">
          <Globe size={10} className="text-gray-500 flex-shrink-0" />
          {href}
        </span>
        {/* Actions */}
        <button
          onClick={() => window.open(href, '_blank', 'noopener,noreferrer')}
          className="p-1 rounded hover:bg-white/10 text-gray-400 hover:text-cyan-400 transition-colors"
          title="Open in new tab"
        >
          <ExternalLink size={13} />
        </button>
        <button
          onClick={() => { setShowEmbed(false); setIframeLoading(false); }}
          className="p-1 rounded hover:bg-white/10 text-gray-400 hover:text-red-400 transition-colors"
          title="Close browser"
        >
          <X size={13} />
        </button>
      </span>
      {/* Loading indicator */}
      {iframeLoading && (
        <span className="flex items-center justify-center gap-2 py-3 bg-[#0d0d0d]">
          <Loader2 size={14} className="animate-spin text-cyan-400" />
          <span className="text-[11px] text-gray-500">Loading page...</span>
        </span>
      )}
      {/* Iframe */}
      <iframe
        src={href}
        className="w-full bg-white"
        style={{ height: '400px', display: iframeLoading ? 'none' : 'block' }}
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
        onLoad={() => setIframeLoading(false)}
        title={preview?.title || href}
      />
    </span>
  );

  // No preview data — render as styled link with inline browser on click
  if (!loading && !preview) {
    return (
      <span className="inline">
        <a
          href={href}
          onClick={handleLinkClick}
          className="text-cyan-400 hover:text-cyan-300 underline decoration-cyan-400/30 underline-offset-2 hover:decoration-cyan-400 transition-all cursor-pointer"
        >
          {children}
          <Globe size={12} className="inline ml-1 opacity-50" />
        </a>
        {showEmbed && <EmbeddedBrowser />}
      </span>
    );
  }

  return (
    <span className="block my-3">
      {/* Inline link text */}
      <a
        href={href}
        onClick={handleLinkClick}
        className="text-cyan-400 hover:text-cyan-300 underline decoration-cyan-400/30 underline-offset-2 hover:decoration-cyan-400 transition-all cursor-pointer"
      >
        {children}
        <Globe size={12} className="inline ml-1 opacity-50" />
      </a>
      {/* Embedded browser view */}
      {showEmbed && <EmbeddedBrowser />}
      {/* Preview card — only show when embed is closed */}
      {!showEmbed && (
        <>
          {loading ? (
            <span className="flex items-center gap-2 mt-2 px-3 py-2 bg-[#161616] border border-[#262626] rounded-lg">
              <Loader2 size={12} className="animate-spin text-gray-500" />
              <span className="text-[10px] text-gray-600">Loading preview...</span>
            </span>
          ) : preview ? (
            <span className="block mt-2 rounded-xl overflow-hidden border border-[#262626] bg-[#111] hover:border-purple-500/30 transition-all shadow-lg">
              {/* Card header — clickable */}
              <span
                className="flex items-center gap-2 px-3 py-2 bg-[#161616] border-b border-[#262626] cursor-pointer select-none hover:bg-[#1a1a1a] transition-colors"
                onClick={() => setCollapsed(!collapsed)}
              >
                <ChevronRight
                  size={12}
                  className={`text-gray-500 transition-transform duration-200 ${collapsed ? '' : 'rotate-90'}`}
                />
                {preview.favicon && (
                  <img src={preview.favicon} alt="" className="w-4 h-4 rounded" loading="lazy" />
                )}
                <span className="text-[10px] text-gray-500 truncate">{preview.domain}</span>
              </span>
              {/* Card body — collapsible, opens inline browser on click */}
              {!collapsed && (
                <span
                  onClick={handleLinkClick}
                  className="flex gap-3 p-3 no-underline hover:bg-white/[0.02] transition-colors cursor-pointer"
                >
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm font-medium text-gray-200 truncate">{preview.title}</span>
                    {preview.description && (
                      <span className="block text-xs text-gray-500 mt-1 line-clamp-2">{preview.description}</span>
                    )}
                  </span>
                  {preview.image && (
                    <img
                      src={preview.image}
                      alt=""
                      className="w-20 h-20 object-cover rounded-lg flex-shrink-0 bg-[#1a1a1a]"
                      loading="lazy"
                      onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                    />
                  )}
                </span>
              )}
            </span>
          ) : null}
        </>
      )}
    </span>
  );
};

interface ChatBoxProps {
  messages: Message[];
  isThinking: boolean;
  isRecordingSTT: boolean;
  onSend: (text: string) => void;
  onFileUpload: (file: File) => void;
  onToggleSTT: () => void;
  onRegenerateResponse?: () => void;
  onEditMessage?: (messageId: string, newText: string) => void;
  onStopGeneration?: () => void;
  agentSettings: SettingsState;
  onUpdateSettings: (settings: SettingsState) => void;
  voiceText?: string;
  onClearVoiceText?: () => void;
  onPinChange?: (pinnedIds: string[]) => void;
  pinnedMessageIds?: string[];
}

const MODE_OPTIONS: { id: NeuralTool; Icon: LucideIcon; label: string; desc: string; tone: string }[] = [
  { id: 'none', Icon: MessageSquare, label: 'Chat', desc: 'Normal conversation', tone: 'cyan' },
  { id: 'web_search', Icon: Search, label: 'Web Search', desc: 'Search the internet', tone: 'blue' },
  { id: 'deep_research', Icon: Globe, label: 'Deep Research', desc: 'In-depth analysis', tone: 'violet' },
  { id: 'thinking', Icon: Brain, label: 'Thinking', desc: 'Step-by-step reasoning', tone: 'amber' },
  { id: 'image_gen', Icon: ImageIcon, label: 'Create Image', desc: 'Generate images with AI', tone: 'pink' },
  { id: 'video_generate', Icon: Video, label: 'Generate Video', desc: 'Generate videos with RunwayML', tone: 'rose' },
];

const ChatBox: React.FC<ChatBoxProps> = ({
  messages,
  isThinking,
  isRecordingSTT,
  onSend,
  onFileUpload,
  onToggleSTT,
  onRegenerateResponse,
  onEditMessage,
  onStopGeneration,
  agentSettings,
  onUpdateSettings,
  voiceText = '',
  onClearVoiceText,
  onPinChange,
  pinnedMessageIds: pinnedMessageIdsProp = []
}) => {
  const selectedMode = MODE_OPTIONS.find((mode) => mode.id === agentSettings.activeTool) ?? MODE_OPTIONS[0];
  const SelectedModeIcon = selectedMode.Icon;
  const [inputText, setInputText] = useState("");
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState("");
  const [showVoiceCall, setShowVoiceCall] = useState(false);
  const [liveToast, setLiveToast] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  // Pinned messages — initialized from DB via prop, synced back via onPinChange
  const [pinnedMessageIds, setPinnedMessageIds] = useState<Set<string>>(() => new Set(pinnedMessageIdsProp));
  const searchInputRef = useRef<HTMLInputElement>(null);
  // Liked/disliked messages — in-memory only, loaded from DB via effect (NO localStorage)
  const [likedMessages, setLikedMessages] = useState<Set<string>>(new Set());
  const [dislikedMessages, setDislikedMessages] = useState<Set<string>>(new Set());
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [isTTSLoading, setIsTTSLoading] = useState<string | null>(null);
  const [showProviderDropdown, setShowProviderDropdown] = useState(false);

  // Load the anonymous session identity through the same-origin API.
  const [userReady, setUserReady] = useState(false);

  // Load per-session preferences without exposing the HttpOnly cookie.
  const feedbackUserIdRef = useRef<string | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/auth/session', { credentials: 'include', signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error(`Session lookup failed (${response.status}).`);
        return response.json() as Promise<{ user?: { id?: string } }>;
      })
      .then(session => {
        const userId = session.user?.id;
        if (!userId) return;
        feedbackUserIdRef.current = userId;
        setUserReady(true);
        return feedbackService.load(userId).then(data => {
          if (data.success) {
            if (data.liked?.length) setLikedMessages(prev => new Set([...prev, ...(data.liked as string[])]));
            if (data.disliked?.length) setDislikedMessages(prev => new Set([...prev, ...(data.disliked as string[])]));
          }
        });
      })
      .catch(error => {
        if (!controller.signal.aborted) console.error('[Session] Could not load anonymous preferences:', error);
      });
    return () => controller.abort();
  }, []);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [showKeyboardShortcuts, setShowKeyboardShortcuts] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [thinkingDots, setThinkingDots] = useState(0);
  const [thinkingMessage, setThinkingMessage] = useState('Thinking');
  const [showTokenInfo, setShowTokenInfo] = useState(false);
  const [showPromptTemplates, setShowPromptTemplates] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [showMemoryPanel, setShowMemoryPanel] = useState(false);
  const [memoryTab, setMemoryTab] = useState<'intro' | 'agent'>('intro');
  const [memoryProfile, setMemoryProfile] = useState({ name: '', dateOfBirth: '', gender: '', nationality: '', language: '', profession: '', workplace: '', interests: '', hobbies: '' });
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [dropdownSearch, setDropdownSearch] = useState('');
  const [memoryProfileSaved, setMemoryProfileSaved] = useState(false);
  const [agentMemories, setAgentMemories] = useState<Array<{ id: string; type: string; content: string; importance: number; createdAt: string }>>([]);
  const [memoryEnabled, setMemoryEnabled] = useState(true);
  const [memoryLoading, setMemoryLoading] = useState(false);
  const [memorySaving, setMemorySaving] = useState(false);
  const [dobError, setDobError] = useState('');
  const memoryLoadedRef = useRef(false); // tracks if initial load completed (prevents auto-save of empty data)
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const providerDropdownRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const toolbarScrollRef = useRef<HTMLDivElement>(null);
  const [toolbarScrollHint, setToolbarScrollHint] = useState(false);

  // Session stats tracking (initialized client-side to avoid hydration mismatch)
  const [sessionStats, setSessionStats] = useState({
    totalMessages: 0,
    totalRequests: 0,
    totalErrors: 0,
    totalTokensUsed: 0,
    sessionStartTime: 0,
    requestLog: [] as Array<{ timestamp: number; tokens: number; latencyMs: number; success: boolean }>,
  });
  const sessionIdRef = useRef<string>('');
  const prevMessageCountRef = useRef(0);
  const statsLoadedRef = useRef(false);

  // Request timer tracking
  const [requestTimer, setRequestTimer] = useState(0);
  const [lastRequestTime, setLastRequestTime] = useState<number | null>(null);
  const requestStartRef = useRef<number | null>(null);
  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Load session stats from DB on mount (DB-first)
  useEffect(() => {
    if (statsLoadedRef.current) return;
    statsLoadedRef.current = true;

    const now = Date.now();
    if (!sessionIdRef.current) {
      sessionIdRef.current = `studio-${now}-${Math.random().toString(36).slice(2, 8)}`;
    }
    setSessionStats(prev => (prev.sessionStartTime ? prev : { ...prev, sessionStartTime: now }));
    const sid = sessionIdRef.current;
    if (!sid) return;

    (async () => {
      try {
        const data = await statsService.load(sid);
        if (data.success && data.stats) {
          const s = data.stats;
          setSessionStats(prev => ({
            totalMessages: s.totalMessages ?? prev.totalMessages,
            totalRequests: s.totalRequests ?? prev.totalRequests,
            totalErrors: s.totalErrors ?? prev.totalErrors,
            totalTokensUsed: s.totalTokensUsed ?? prev.totalTokensUsed,
            sessionStartTime: s.sessionStartTime ? new Date(s.sessionStartTime).getTime() : prev.sessionStartTime,
            requestLog: s.requestLog ?? prev.requestLog,
          }));
          // Update prevMessageCountRef to current message count so we don't double-count
          prevMessageCountRef.current = messages.length;
        }
      } catch {
        // Stats API unreachable — start fresh (no data loss, just reset counters)
      }
    })();
  }, []);

  // Load memory data from DB when memory panel opens
  const loadMemoryData = useCallback(async () => {
    const userId = feedbackUserIdRef.current;
    const agentId = agentSettings.agentId;
    console.log('[Memory] loadMemoryData called, userId:', userId, 'agentId:', agentId);
    if (!userId || !agentId) return;

    setMemoryLoading(true);
    try {
      const data = await agentMemoryService.load(userId, agentId);
      console.log('[Memory] load response:', JSON.stringify(data).substring(0, 300));
      if (data.success && data.data) {
        const d = data.data;
        // Load user profile
        if (d.userProfile && typeof d.userProfile === 'object') {
          setMemoryProfile({
            name: d.userProfile.name || '',
            dateOfBirth: d.userProfile.dateOfBirth || '',
            gender: d.userProfile.gender || '',
            nationality: d.userProfile.nationality || '',
            language: d.userProfile.language || '',
            profession: d.userProfile.profession || '',
            workplace: d.userProfile.workplace || '',
            interests: d.userProfile.interests || '',
            hobbies: d.userProfile.hobbies || '',
          });
          setMemoryProfileSaved(!!d.userProfile.name || !!d.userProfile.dateOfBirth || !!d.userProfile.gender || !!d.userProfile.nationality);
        }
        // Load memories array
        if (d.memories && Array.isArray(d.memories)) {
          setAgentMemories(d.memories);
        }
        // Load memory enabled status
        if (typeof d.memoryEnabled === 'boolean') {
          setMemoryEnabled(d.memoryEnabled);
        }
      }
      memoryLoadedRef.current = true;
    } catch (err) {
      console.error('[Memory] load error:', err);
    } finally {
      setMemoryLoading(false);
    }
  }, [agentSettings.agentId]);

  useEffect(() => {
    if (showMemoryPanel || userReady) {
      loadMemoryData();
    }
  }, [showMemoryPanel, userReady, loadMemoryData]);

  // Auto-save memory profile on change (debounced 1.5s after last keystroke)
  useEffect(() => {
    if (!memoryLoadedRef.current) return; // skip until initial load completes
    const userId = feedbackUserIdRef.current;
    const agentId = agentSettings.agentId;
    if (!userId || !agentId) return;
    // Only auto-save if at least one field has a value
    const hasData = Object.values(memoryProfile).some(v => v.trim() !== '');
    if (!hasData) return;

    const timer = setTimeout(async () => {
      try {
        await agentMemoryService.saveProfile(userId, agentId, memoryProfile);
        setMemoryProfileSaved(true);
      } catch (err) {
        console.error('[Memory] auto-save error:', err);
      }
    }, 1500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [memoryProfile, agentSettings.agentId]);

  // Close custom dropdowns on outside click
  useEffect(() => {
    if (!openDropdown) return;
    const handler = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.space-y-1.relative')) {
        setOpenDropdown(null);
        setDropdownSearch('');
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [openDropdown]);

  // Save memory profile to DB
  const saveMemoryProfile = useCallback(async () => {
    const userId = feedbackUserIdRef.current;
    const agentId = agentSettings.agentId;
    if (!userId || !agentId) return;

    // Enforce 18+ age requirement
    if (memoryProfile.dateOfBirth) {
      const dob = new Date(memoryProfile.dateOfBirth);
      const today = new Date();
      let age = today.getFullYear() - dob.getFullYear();
      const monthDiff = today.getMonth() - dob.getMonth();
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) age--;
      if (age < 18) {
        setDobError('You must be at least 18 years old');
        return;
      }
    }
    setDobError('');

    setMemorySaving(true);
    try {
      console.log('[Memory] saveProfile called, userId:', userId, 'agentId:', agentId, 'profile:', JSON.stringify(memoryProfile));
      await agentMemoryService.saveProfile(userId, agentId, memoryProfile);
      console.log('[Memory] saveProfile succeeded');
      setMemoryProfileSaved(true);
    } catch (err) {
      console.error('[Memory] saveProfile error:', err);
    } finally {
      setMemorySaving(false);
    }
  }, [agentSettings.agentId, memoryProfile]);

  // Delete memory profile from DB
  const deleteMemoryProfile = useCallback(async () => {
    const userId = feedbackUserIdRef.current;
    const agentId = agentSettings.agentId;
    if (!userId || !agentId) return;

    setMemorySaving(true);
    try {
      await agentMemoryService.deleteProfile(userId, agentId);
      memoryLoadedRef.current = false; // prevent auto-save of empty data
      setMemoryProfile({ name: '', dateOfBirth: '', gender: '', nationality: '', language: '', profession: '', workplace: '', interests: '', hobbies: '' });
      setMemoryProfileSaved(false);
      memoryLoadedRef.current = true; // re-enable after state is set
    } catch { /* ignore */ } finally {
      setMemorySaving(false);
    }
  }, [agentSettings.agentId]);

  // Toggle memory enabled/disabled
  const toggleMemoryEnabled = useCallback(async (enabled: boolean) => {
    const userId = feedbackUserIdRef.current;
    const agentId = agentSettings.agentId;
    if (!userId || !agentId) return;

    setMemoryEnabled(enabled);
    try {
      // Store memory enabled flag in profile
      await agentMemoryService.toggleEnabled(userId, agentId, enabled, memoryProfile);
    } catch { /* ignore */ }
  }, [agentSettings.agentId, memoryProfile]);

  // Clear all agent memories
  const clearAgentMemories = useCallback(async () => {
    const userId = feedbackUserIdRef.current;
    const agentId = agentSettings.agentId;
    if (!userId || !agentId) return;

    setMemorySaving(true);
    try {
      await agentMemoryService.clearAll(userId, agentId);
      setAgentMemories([]);
    } catch { /* ignore */ } finally {
      setMemorySaving(false);
    }
  }, [agentSettings.agentId]);

  // Auto-learn from conversation after each assistant response completes
  const wasThinkingRef = useRef(false);
  useEffect(() => {
    if (isThinking) {
      wasThinkingRef.current = true;
      return;
    }
    // isThinking just went false — a response finished
    if (!wasThinkingRef.current) return;
    wasThinkingRef.current = false;

    if (!memoryEnabled) return;
    const userId = feedbackUserIdRef.current;
    const agentId = agentSettings.agentId;
    if (!userId || !agentId) return;

    // Get the last few messages (user + assistant pair) to extract learnings
    const recentMessages = messages.slice(-4).map(m => ({
      role: m.sender === 'YOU' ? 'user' : 'assistant',
      content: m.text,
    })).filter(m => m.content);

    if (recentMessages.length > 0) {
      // Fire-and-forget — don't block UI
      agentMemoryService.learn(userId, agentId, recentMessages, sessionIdRef.current).catch(() => {});
    }
  }, [isThinking, memoryEnabled, messages, agentSettings.agentId]);

  // Auto-scroll hint for mobile toolbar (runs once)
  useEffect(() => {
    const el = toolbarScrollRef.current;
    if (!el) return;
    // Only trigger on smaller screens where content overflows
    const checkAndAnimate = () => {
      if (el.scrollWidth > el.clientWidth + 10) {
        setToolbarScrollHint(true);
        const maxScroll = el.scrollWidth - el.clientWidth;
        const duration = 1800;
        const pause = 400;
        let start: number | null = null;

        const animateScroll = (timestamp: number) => {
          if (!start) start = timestamp;
          const elapsed = timestamp - start;

          if (elapsed < duration) {
            // Phase 1: scroll right (ease-in-out)
            const progress = elapsed / duration;
            const eased = 0.5 - 0.5 * Math.cos(Math.PI * progress);
            el.scrollLeft = eased * maxScroll;
            requestAnimationFrame(animateScroll);
          } else if (elapsed < duration + pause) {
            // Pause at the end
            el.scrollLeft = maxScroll;
            requestAnimationFrame(animateScroll);
          } else if (elapsed < duration * 2 + pause) {
            // Phase 2: scroll back left (ease-in-out)
            const progress = (elapsed - duration - pause) / duration;
            const eased = 0.5 - 0.5 * Math.cos(Math.PI * progress);
            el.scrollLeft = maxScroll * (1 - eased);
            requestAnimationFrame(animateScroll);
          } else {
            el.scrollLeft = 0;
            setToolbarScrollHint(false);
          }
        };

        setTimeout(() => requestAnimationFrame(animateScroll), 600);
      }
    };
    checkAndAnimate();
  }, []);

  // Thinking animation messages
  const thinkingMessages = [
    'Thinking', 'Processing', 'Analyzing', 'Generating', 'Computing',
    'Understanding', 'Reasoning', 'Crafting response'
  ];

  // Prompt templates for quick actions
  const promptTemplates = [
    { Icon: FileCode, tone: 'cyan', label: 'Code', prompt: 'Write code to ' },
    { Icon: FileText, tone: 'violet', label: 'Write', prompt: 'Write a detailed ' },
    { Icon: Search, tone: 'blue', label: 'Explain', prompt: 'Explain in simple terms: ' },
    { Icon: BarChart3, tone: 'emerald', label: 'Analyze', prompt: 'Analyze the following: ' },
    { Icon: ImageIcon, tone: 'pink', label: 'Creative', prompt: 'Create a creative ' },
    { Icon: ListChecks, tone: 'teal', label: 'Summarize', prompt: 'Summarize the following: ' },
    { Icon: Wrench, tone: 'rose', label: 'Fix', prompt: 'Fix this issue: ' },
    { Icon: Lightbulb, tone: 'amber', label: 'Ideas', prompt: 'Give me 5 ideas for ' },
    { Icon: Mail, tone: 'sky', label: 'Email', prompt: 'Write a professional email about ' },
    { Icon: Languages, tone: 'indigo', label: 'Translate', prompt: 'Translate the following to ' },
    { Icon: Bug, tone: 'orange', label: 'Debug', prompt: 'Debug this code and explain the issue: ' },
    { Icon: Ruler, tone: 'purple', label: 'Design', prompt: 'Design a system architecture for ' },
    { Icon: Map, tone: 'lime', label: 'Plan', prompt: 'Create a step-by-step plan to ' },
    { Icon: BookOpen, tone: 'cyan', label: 'Story', prompt: 'Write a short story about ' },
    { Icon: Brain, tone: 'violet', label: 'Brainstorm', prompt: 'Brainstorm 10 creative ideas for ' },
    { Icon: Table2, tone: 'blue', label: 'Compare', prompt: 'Compare and contrast: ' },
    { Icon: CheckCircle2, tone: 'emerald', label: 'Review', prompt: 'Review this code for best practices: ' },
    { Icon: Gauge, tone: 'pink', label: 'Optimize', prompt: 'Optimize the following for performance: ' },
    { Icon: Globe, tone: 'teal', label: 'Research', prompt: 'Research and explain: ' },
    { Icon: Bot, tone: 'amber', label: 'Automate', prompt: 'Write an automation script for ' },
  ];

  const applyTemplate = (prompt: string) => {
    setInputText(prompt);
    setShowPromptTemplates(false);
    inputRef.current?.focus();
  };

  // Track messages for stats
  useEffect(() => {
    const currentCount = messages.length;
    if (currentCount > prevMessageCountRef.current) {
      const newMessages = messages.slice(prevMessageCountRef.current);
      let newUserMsgs = 0;
      let newAssistantMsgs = 0;
      let newTokens = 0;

      newMessages.forEach(m => {
        if (m.sender === 'YOU') newUserMsgs++;
        if (m.sender === 'AGENT') newAssistantMsgs++;
        newTokens += Math.ceil(m.text.length / 4);
      });

      setSessionStats(prev => {
        const updated = {
          ...prev,
          totalMessages: prev.totalMessages + newMessages.length,
          totalRequests: prev.totalRequests + newUserMsgs,
          totalTokensUsed: prev.totalTokensUsed + newTokens,
          requestLog: [
            ...prev.requestLog,
            ...newMessages.map(m => ({
              timestamp: Date.now(),
              tokens: Math.ceil(m.text.length / 4),
              latencyMs: 0,
              success: true,
            })),
          ],
        };
        // Persist stats to backend (fire-and-forget)
        persistStats(updated);
        return updated;
      });
    }
    prevMessageCountRef.current = currentCount;
  }, [messages.length]);

  // Track errors when generation fails
  useEffect(() => {
    if (!isThinking && messages.length > 0) {
      const lastMsg = messages[messages.length - 1];
      if (lastMsg.sender === 'AGENT' && (lastMsg.text.includes('Error:') || lastMsg.text.includes('error occurred'))) {
        setSessionStats(prev => ({ ...prev, totalErrors: prev.totalErrors + 1 }));
      }
    }
  }, [isThinking, messages]);

  // Persist stats to database
  const persistStats = useCallback(async (stats: typeof sessionStats) => {
    try {
      await statsService.save({
        sessionId: sessionIdRef.current,
        totalMessages: stats.totalMessages,
        totalRequests: stats.totalRequests,
        totalErrors: stats.totalErrors,
        totalTokensUsed: stats.totalTokensUsed,
        sessionStartTime: stats.sessionStartTime,
        requestLog: stats.requestLog.slice(-50), // Keep last 50 entries
      });
    } catch {
      // Silent fail - don't interrupt user experience
    }
  }, []);

  // Sync voice text with input when recording
  useEffect(() => {
    if (voiceText && isRecordingSTT) {
      setInputText(voiceText);
    }
  }, [voiceText, isRecordingSTT]);

  // Animated thinking indicator
  useEffect(() => {
    if (isThinking) {
      const dotsInterval = setInterval(() => {
        setThinkingDots(d => (d + 1) % 4);
      }, 400);
      const messageInterval = setInterval(() => {
        setThinkingMessage(thinkingMessages[Math.floor(Math.random() * thinkingMessages.length)]);
      }, 2000);
      return () => {
        clearInterval(dotsInterval);
        clearInterval(messageInterval);
      };
    }
  }, [isThinking]);

  // Request timer - tracks how long each request takes
  useEffect(() => {
    if (isThinking) {
      // New request started
      requestStartRef.current = Date.now();
      setRequestTimer(0);
      setLastRequestTime(null);
      timerIntervalRef.current = setInterval(() => {
        if (requestStartRef.current) {
          setRequestTimer(((Date.now() - requestStartRef.current) / 1000));
        }
      }, 100);
    } else {
      // Request finished
      if (requestStartRef.current) {
        const elapsed = (Date.now() - requestStartRef.current) / 1000;
        setLastRequestTime(elapsed);
        setRequestTimer(elapsed);
        requestStartRef.current = null;
      }
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
    }
    return () => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
    };
  }, [isThinking]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl/Cmd + Enter: Send message
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        if (inputText.trim() && !isThinking) {
          handleSend();
        }
      }
      // Ctrl/Cmd + K: Focus search/input
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
      // Ctrl/Cmd + Shift + S: Stop generation
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'S') {
        e.preventDefault();
        if (isThinking && onStopGeneration) {
          onStopGeneration();
        }
      }
      // Escape: Close modals, stop editing
      if (e.key === 'Escape') {
        setShowKeyboardShortcuts(false);
        setShowExportMenu(false);
        setShowStats(false);
        setShowPromptTemplates(false);
        setLightboxImage(null);
        if (editingMessageId) {
          cancelEdit();
        }
      }
      // Ctrl/Cmd + /: Show keyboard shortcuts
      if ((e.ctrlKey || e.metaKey) && e.key === '/') {
        e.preventDefault();
        setShowKeyboardShortcuts(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [inputText, isThinking, editingMessageId, onStopGeneration]);

  // Export chat functionality
  const exportChat = useCallback((format: 'md' | 'json' | 'txt') => {
    const chatName = agentSettings.agentName || 'AI Chat';
    const timestamp = new Date().toISOString().slice(0, 10);
    let content = '';
    let filename = '';
    let mimeType = '';

    if (format === 'md') {
      content = `# ${chatName} - Chat Export\n\n_Exported: ${new Date().toLocaleString()}_\n\n---\n\n`;
      messages.forEach(msg => {
        const role = msg.sender === 'YOU' ? '👤 **You**' : `🤖 **${chatName}**`;
        content += `### ${role}\n_${msg.timestamp}_\n\n${msg.text}\n\n---\n\n`;
      });
      filename = `${chatName}-${timestamp}.md`;
      mimeType = 'text/markdown';
    } else if (format === 'json') {
      content = JSON.stringify({
        chatName,
        exportedAt: new Date().toISOString(),
        messages: messages.map(m => ({
          role: m.sender,
          content: m.text,
          timestamp: m.timestamp
        }))
      }, null, 2);
      filename = `${chatName}-${timestamp}.json`;
      mimeType = 'application/json';
    } else {
      content = `${chatName} - Chat Export\nExported: ${new Date().toLocaleString()}\n${'='.repeat(50)}\n\n`;
      messages.forEach(msg => {
        const role = msg.sender === 'YOU' ? 'You' : chatName;
        content += `[${msg.timestamp}] ${role}:\n${msg.text}\n\n`;
      });
      filename = `${chatName}-${timestamp}.txt`;
      mimeType = 'text/plain';
    }

    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setShowExportMenu(false);
  }, [messages, agentSettings.agentName]);

  // Token estimation (rough approximation: ~4 chars per token for English text)
  const estimateTokens = useCallback((text: string): number => {
    // Simple estimation: average 4 characters per token
    return Math.ceil(text.length / 4);
  }, []);

  // Calculate total tokens in conversation
  const conversationTokens = messages.reduce((total, msg) => total + estimateTokens(msg.text), 0);
  const inputTokens = estimateTokens(inputText);
  const totalTokens = conversationTokens + inputTokens;

  // Get context limit for token display
  const getContextLimit = () => {
    return 200000; // Anthropic Claude context window
  };

  const contextLimit = getContextLimit();
  const tokenPercentage = Math.min((totalTokens / contextLimit) * 100, 100);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (providerDropdownRef.current && !providerDropdownRef.current.contains(event.target as Node)) {
        setShowProviderDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (scrollRef.current && agentSettings.workspaceMode === 'CHAT') {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isThinking, agentSettings.workspaceMode]);

  const handleSend = () => {
    if (!inputText.trim() || isThinking) return;
    onSend(inputText.trim());
    setInputText("");
    // Reset textarea height after sending
    if (inputRef.current) {
      inputRef.current.style.height = '38px';
    }
    // Clear voice text when sending
    onClearVoiceText?.();
  };

  // Copy message to clipboard
  const handleCopy = useCallback(async (messageId: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(messageId);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  }, []);

  // Like/Unlike message
  const handleLike = (messageId: string) => {
    const newLiked = new Set(likedMessages);
    const newDisliked = new Set(dislikedMessages);
    const wasLiked = newLiked.has(messageId);
    if (wasLiked) {
      newLiked.delete(messageId);
    } else {
      newLiked.add(messageId);
      newDisliked.delete(messageId);
    }
    setLikedMessages(newLiked);
    setDislikedMessages(newDisliked);
    // Save to DB only (NO localStorage)
    if (feedbackUserIdRef.current) {
      feedbackService.submit(feedbackUserIdRef.current, messageId, wasLiked ? 'remove' : 'like').catch(() => { });
    }
  };

  // Dislike message
  const handleDislike = (messageId: string) => {
    const newLiked = new Set(likedMessages);
    const newDisliked = new Set(dislikedMessages);
    const wasDisliked = newDisliked.has(messageId);
    if (wasDisliked) {
      newDisliked.delete(messageId);
    } else {
      newDisliked.add(messageId);
      newLiked.delete(messageId);
    }
    setLikedMessages(newLiked);
    setDislikedMessages(newDisliked);
    // Save to DB only (NO localStorage)
    if (feedbackUserIdRef.current) {
      feedbackService.submit(feedbackUserIdRef.current, messageId, wasDisliked ? 'remove' : 'dislike').catch(() => { });
    }
  };

  // Share message
  const handleShare = async (text: string) => {
    if (navigator.share) {
      try {
        await navigator.share({ text });
      } catch (err) {
        // User cancelled or error
      }
    } else {
      // Fallback: copy to clipboard
      await navigator.clipboard.writeText(text);
    }
  };

  // Toggle pin on a message — persisted via onPinChange callback
  const handleTogglePin = (msgId: string) => {
    setPinnedMessageIds(prev => {
      const next = new Set(prev);
      if (next.has(msgId)) {
        next.delete(msgId);
      } else {
        next.add(msgId);
      }
      // Sync to DB
      if (onPinChange) {
        onPinChange(Array.from(next));
      }
      return next;
    });
  };

  // Toggle search bar
  const handleToggleSearch = () => {
    setSearchOpen(prev => {
      if (!prev) {
        setTimeout(() => searchInputRef.current?.focus(), 100);
      } else {
        setSearchQuery("");
      }
      return !prev;
    });
  };

  // Filter messages by search
  const filteredMessages = searchQuery.trim()
    ? messages.filter(m => m.text.toLowerCase().includes(searchQuery.toLowerCase()))
    : messages;

  // Pinned messages for display at top
  const pinnedMessages = messages.filter(m => pinnedMessageIds.has(m.id));

  // Share image
  const handleShareImage = useCallback(async (imageUrl: string) => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'AI Generated Image',
          text: 'Check out this AI generated image!',
          url: imageUrl
        });
      } catch (err) {
        // User cancelled or error - fallback to copy
        await navigator.clipboard.writeText(imageUrl);
      }
    } else {
      // Fallback: copy URL to clipboard
      await navigator.clipboard.writeText(imageUrl);
      const { toast } = await import('./Toast');
      toast.success('Copied', 'Image URL copied to clipboard.');
    }
  }, []);

  // Download image
  const handleDownloadImage = useCallback(async (imageUrl: string) => {
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ai-generated-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      // If CORS blocks, open in new tab
      window.open(imageUrl, '_blank');
    }
  }, []);

  const markdownComponents = useMemo<Components>(() => ({
    code({ className, children, ...props }) {
      const match = /language-([\w+#.-]+)/.exec(className || '');
      const codeString = String(children).replace(/\n$/, '');
      const isInline = !match && !String(children).includes('\n');

      if (isInline) {
        return (
          <code
            className="markdown-inline-code"
            {...props}
          >
            {children}
          </code>
        );
      }

      return (
        <CollapsibleCode
          language={match?.[1] || 'text'}
          codeString={codeString}
          onCopy={handleCopy}
          msgId="markdown"
        />
      );
    },
    p({ children }) {
      return <p>{children}</p>;
    },
    ul({ children }) {
      return <ul className="markdown-list markdown-list--unordered">{children}</ul>;
    },
    ol({ children }) {
      return <ol className="markdown-list markdown-list--ordered">{children}</ol>;
    },
    li({ children, className, node }) {
      const isTaskItem = className?.includes('task-list-item') || false;
      const checkbox = node?.children[0];
      const isChecked = checkbox?.type === 'element' && checkbox.properties.checked === true;

      if (isTaskItem) {
        const taskChildren = React.Children.toArray(children).filter((child) => (
          !(React.isValidElement<{ type?: string }>(child) && child.type === 'input')
        ));
        return (
          <li className="markdown-task-item">
            <span className={`markdown-task-check ${isChecked ? 'is-checked' : ''}`}>
              {isChecked && <Check size={10} aria-hidden="true" />}
            </span>
            <span className={`min-w-0 ${isChecked ? 'line-through text-gray-500' : ''}`}>
              {taskChildren}
            </span>
          </li>
        );
      }

      return <li>{children}</li>;
    },
    img({ src, alt }) {
      if (typeof src !== 'string' || !src) return null;
      return (
        <CollapsibleImage
          src={src}
          alt={alt || ''}
          onLightbox={setLightboxImage}
          onShare={handleShareImage}
          onDownload={handleDownloadImage}
        />
      );
    },
    strong({ children }) {
      return <strong>{children}</strong>;
    },
    em({ children }) {
      return <em>{children}</em>;
    },
    h1({ children }) {
      return <h1>{children}</h1>;
    },
    h2({ children }) {
      return <h2>{children}</h2>;
    },
    h3({ children }) {
      return <h3>{children}</h3>;
    },
    h4({ children }) {
      return <h4>{children}</h4>;
    },
    h5({ children }) {
      return <h5>{children}</h5>;
    },
    h6({ children }) {
      return <h6>{children}</h6>;
    },
    blockquote({ children }) {
      return <blockquote>{children}</blockquote>;
    },
    a({ href, children }) {
      if (!href) return <>{children}</>;

      if (/^https?:\/\//i.test(href)) {
        const lower = href.toLowerCase();
        const path = lower.split('?')[0];
        const imageExtensions = ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.bmp'];
        const isImageUrl = imageExtensions.some((extension) => path.endsWith(extension)) ||
          (lower.includes('blob.core.windows.net') && lower.includes('image')) ||
          lower.includes('oaidalleapi');
        const isVideoUrl = ['.mp4', '.webm', '.mov', '.avi'].some((extension) => path.endsWith(extension));

        if (isImageUrl) {
          return (
            <CollapsibleImage
              src={href}
              alt={typeof children === 'string' ? children : 'Image'}
              onLightbox={setLightboxImage}
              onShare={handleShareImage}
              onDownload={handleDownloadImage}
            />
          );
        }

        if (isVideoUrl) {
          return (
            <div className="markdown-video">
              <video src={href} controls preload="metadata" />
              <button
                onClick={() => handleDownloadImage(href)}
                className="markdown-video-download"
              >
                <Download size={12} /> Download
              </button>
            </div>
          );
        }

        return <LinkPreviewCard href={href}>{children}</LinkPreviewCard>;
      }

      return (
        <a href={href} className="markdown-link">
          {children}
        </a>
      );
    },
    table({ children }) {
      return (
        <div className="markdown-table-wrap">
          <table>{children}</table>
        </div>
      );
    },
    thead({ children }) {
      return <thead>{children}</thead>;
    },
    tbody({ children }) {
      return <tbody>{children}</tbody>;
    },
    tr({ children }) {
      return <tr>{children}</tr>;
    },
    th({ children }) {
      return <th>{children}</th>;
    },
    td({ children }) {
      return <td>{children}</td>;
    },
    hr() {
      return <hr />;
    },
    del({ children }) {
      return <del>{children}</del>;
    },
    kbd({ children }) {
      return <kbd>{children}</kbd>;
    },
    mark({ children }) {
      return <mark>{children}</mark>;
    },
    pre({ children }) {
      return <>{children}</>;
    },
  }), [handleCopy, handleDownloadImage, handleShareImage]);

  // Text-to-speech for agent messages using ElevenLabs with agent-specific voices
  const handleSpeak = async (messageId: string, text: string) => {
    // If already playing this message, stop it (toggle off)
    if (speakingMessageId === messageId) {
      // Stop ElevenLabs audio
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
        audioRef.current = null;
      }
      // Stop browser speech synthesis
      window.speechSynthesis.cancel();
      setSpeakingMessageId(null);
      setIsTTSLoading(null);
      return;
    }

    // Stop any currently playing audio (from another message)
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    // Stop any browser speech
    window.speechSynthesis.cancel();

    // Get voice for current agent
    const agentId = agentSettings.agentId || 'default';
    const voiceConfig = AGENT_VOICE_MAP[agentId] || AGENT_VOICE_MAP['default'];

    setIsTTSLoading(messageId);
    setSpeakingMessageId(messageId);

    try {
      // Call ElevenLabs TTS API
      const response = await ttsService.synthesize(text, voiceConfig.voiceId);

      if (!response.ok) {
        // Fallback to browser speech synthesis if API fails
        console.warn('ElevenLabs TTS failed, using browser fallback');
        setIsTTSLoading(null);
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 1;
        utterance.pitch = 1;
        utterance.onend = () => setSpeakingMessageId(null);
        utterance.onerror = () => setSpeakingMessageId(null);
        window.speechSynthesis.speak(utterance);
        return;
      }

      // Get audio blob and create URL
      const audioBlob = await response.blob();
      const audioUrl = URL.createObjectURL(audioBlob);

      // Create and play audio
      const audio = new Audio(audioUrl);
      audioRef.current = audio;

      audio.onended = () => {
        setSpeakingMessageId(null);
        URL.revokeObjectURL(audioUrl);
        audioRef.current = null;
      };

      audio.onerror = () => {
        setSpeakingMessageId(null);
        setIsTTSLoading(null);
        URL.revokeObjectURL(audioUrl);
        audioRef.current = null;
        // Fallback to browser synthesis
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 1;
        utterance.pitch = 1;
        utterance.onend = () => setSpeakingMessageId(null);
        window.speechSynthesis.speak(utterance);
      };

      setIsTTSLoading(null);
      await audio.play();

    } catch (error) {
      console.error('TTS error:', error);
      setIsTTSLoading(null);
      // Fallback to browser speech synthesis
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1;
      utterance.pitch = 1;
      utterance.onend = () => setSpeakingMessageId(null);
      utterance.onerror = () => setSpeakingMessageId(null);
      window.speechSynthesis.speak(utterance);
    }
  };

  // Start editing a user message
  const startEditing = (messageId: string, text: string) => {
    setEditingMessageId(messageId);
    setEditingText(text);
  };

  // Submit edited message
  const submitEdit = () => {
    if (editingMessageId && editingText.trim()) {
      if (onEditMessage) {
        onEditMessage(editingMessageId, editingText.trim());
      } else {
        // Fallback: just resend as new message
        onSend(editingText.trim());
      }
      setEditingMessageId(null);
      setEditingText("");
    }
  };

  // Cancel editing
  const cancelEdit = () => {
    setEditingMessageId(null);
    setEditingText("");
  };

  const setWorkspace = (mode: WorkspaceMode) => {
    onUpdateSettings({ ...agentSettings, workspaceMode: mode });
  };

  const mountPortal = (url: string) => {
    onUpdateSettings({ ...agentSettings, portalUrl: url, workspaceMode: 'PORTAL' });
  };

  const handleCanvasEdit = (content: string) => {
    onUpdateSettings({
      ...agentSettings,
      canvas: { ...agentSettings.canvas, content }
    });
  };

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    console.log('[ChatBox] File selected:', file?.name, file?.type, file?.size);
    if (file) {
      onFileUpload(file);
    }
    // Reset the input so the same file can be selected again
    e.target.value = '';
  };

  const renderCanvasContent = () => {
    const { type, content } = agentSettings.canvas;

    switch (type) {
      case 'html':
        return (
          <div className="w-full h-full bg-white rounded shadow-2xl overflow-hidden border border-gray-300 ring-4 ring-black">
            <iframe srcDoc={content} className="w-full h-full border-none" title="Canvas Preview" />
          </div>
        );
      case 'video':
        return (
          <div className="w-full h-full bg-black rounded flex items-center justify-center overflow-hidden">
            {content.includes('youtube.com') || content.includes('vimeo.com') ? (
              <iframe src={content} className="w-full h-full aspect-video" allowFullScreen title="Video Player" />
            ) : (
              <video src={content} controls className="max-w-full max-h-full" />
            )}
          </div>
        );
      case 'image':
        return (
          <div className="w-full h-full flex items-center justify-center bg-[#050505] p-4">
            <img src={content} alt="Sync Asset" className="max-w-full max-h-full object-contain rounded shadow-[0_0_50px_rgba(34,211,238,0.2)]" />
          </div>
        );
      case 'code':
      case 'text':
      default:
        return (
          <textarea
            value={content}
            onChange={(e) => handleCanvasEdit(e.target.value)}
            spellCheck="false"
            className={`w-full h-full bg-transparent outline-none resize-none leading-relaxed custom-scrollbar ${type === 'code' ? 'font-mono text-cyan-300/80 text-sm' : 'font-serif text-gray-400 text-lg'}`}
            placeholder="Start typing or let AI generate content here..."
          />
        );
    }
  };

  return (
    <main className="chat-workspace relative flex-grow bg-black/20 flex flex-col overflow-hidden z-10">


      <div className="flex-1 flex flex-col relative overflow-hidden bg-black/10 min-h-0">
        {/* CHAT VIEW */}
        <div className={`absolute inset-0 flex flex-col overflow-y-auto custom-scrollbar transition-opacity duration-300 ${agentSettings.workspaceMode === 'CHAT' ? 'opacity-100 z-10' : 'opacity-0 pointer-events-none'}`} ref={scrollRef}>
          {/* Message count header - non-sticky so it scrolls with content */}
          {messages.length > 0 && (
            <div className="flex-shrink-0 flex items-center justify-between px-4 sm:px-6 py-2 border-b border-white/5">
              <div className="flex items-center gap-2">
                <MessageSquare size={14} className="text-gray-500" />
                <span className="text-xs text-gray-400 font-medium">{messages.length} message{messages.length !== 1 ? 's' : ''}</span>
              </div>
              <button onClick={handleToggleSearch} className={`transition-colors p-1 ${searchOpen ? 'text-cyan-400' : 'text-gray-500 hover:text-gray-300'}`} title="Search messages">
                <Search size={14} />
              </button>
            </div>
          )}

          {/* Search Bar (slides open) */}
          {searchOpen && (
            <div className="flex-shrink-0 px-4 sm:px-6 py-2 border-b border-white/5 bg-[#0a0a0a]/60 animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="relative flex items-center">
                <Search size={13} className="absolute left-3 text-gray-500" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search messages..."
                  className="w-full bg-[#151515] border border-gray-800 rounded-lg pl-9 pr-8 py-1.5 text-xs text-gray-200 placeholder:text-gray-600 focus:outline-none focus:border-cyan-500/50 transition-colors"
                />
                {searchQuery && (
                  <button onClick={() => setSearchQuery("")} className="absolute right-2 text-gray-500 hover:text-gray-300 transition-colors">
                    <X size={12} />
                  </button>
                )}
              </div>
              {searchQuery && (
                <span className="text-[10px] text-gray-600 mt-1 block">{filteredMessages.length} result{filteredMessages.length !== 1 ? 's' : ''}</span>
              )}
            </div>
          )}

          {/* Pinned Messages Section */}
          {pinnedMessages.length > 0 && !searchOpen && (
            <div className="flex-shrink-0 px-4 sm:px-6 py-2 border-b border-amber-500/10 bg-amber-500/[0.02]">
              <div className="flex items-center gap-1.5 mb-1.5">
                <Pin size={11} className="text-amber-400" />
                <span className="text-[10px] text-amber-400/80 font-medium uppercase tracking-widest">Pinned</span>
              </div>
              <div className="space-y-1 max-h-24 overflow-y-auto custom-scrollbar">
                {pinnedMessages.map(pm => (
                  <div key={pm.id} className="flex items-start gap-2 group/pin">
                    <span className="text-[10px] text-gray-500 shrink-0 mt-0.5">[{pm.timestamp}]</span>
                    <p className="text-[11px] text-gray-400 truncate flex-1">{pm.text.slice(0, 120)}{pm.text.length > 120 ? '...' : ''}</p>
                    <button onClick={() => handleTogglePin(pm.id)} className="opacity-0 group-hover/pin:opacity-100 text-gray-600 hover:text-amber-400 transition-all shrink-0">
                      <X size={10} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
          <div className="flex flex-col p-4 sm:p-6">
            {filteredMessages.map((msg) => (
              <div key={msg.id} className={`group mb-8 animate-in fade-in slide-in-from-bottom-2 duration-300 flex flex-col ${msg.sender === 'YOU' ? 'items-end' : 'items-start'}`}>
                <div className={`flex items-baseline gap-3 mb-1 ${msg.sender === 'YOU' ? 'flex-row-reverse' : 'flex-row'}`}>
                  <span className={`font-bold text-[10px] tracking-widest uppercase px-1.5 py-0.5 rounded-sm ${msg.sender === 'YOU' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'}`}>
                    {msg.sender === 'AGENT' ? agentSettings.agentName : msg.sender}:
                  </span>
                  <span className="text-[9px] text-gray-700 select-none tabular-nums">[{msg.timestamp}]</span>
                </div>

                <div className={`max-w-[85%] sm:max-w-[75%] px-4 border-l ${msg.sender === 'YOU' ? 'border-l-0 border-r text-right border-emerald-500/20' : 'border-l border-cyan-500/20'} mb-2`}>
                  {/* Editing mode for user messages */}
                  {editingMessageId === msg.id ? (
                    <div className="flex flex-col gap-2">
                      <input
                        type="text"
                        value={editingText}
                        onChange={(e) => setEditingText(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && submitEdit()}
                        className="w-full bg-black/40 border border-emerald-500/50 rounded px-3 py-2 text-gray-200 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500/30"
                        autoFocus
                      />
                      <div className="flex gap-2 justify-end">
                        <button onClick={cancelEdit} className="text-[10px] text-gray-500 hover:text-gray-300 px-2 py-1">
                          Cancel
                        </button>
                        <button onClick={submitEdit} className="text-[10px] text-emerald-400 hover:text-emerald-300 px-2 py-1 bg-emerald-500/10 rounded border border-emerald-500/20">
                          Send
                        </button>
                      </div>
                    </div>
                  ) : msg.isImage ? (
                    <div className="relative group/img overflow-hidden rounded-lg border border-cyan-500/30 shadow-2xl cursor-pointer" onClick={() => onUpdateSettings({ ...agentSettings, canvas: { content: msg.text, type: 'image', title: 'Asset View' }, workspaceMode: 'CANVAS' })}>
                      <img src={msg.text} alt="Synth" className="max-w-full transition-transform duration-500 group-hover/img:scale-105" />
                    </div>
                  ) : msg.imagePreview ? (
                    // User uploaded image with preview
                    <div className="space-y-3">
                      <div className="relative group/img overflow-hidden rounded-lg border border-emerald-500/30 shadow-lg max-w-[300px]">
                        <img src={msg.imagePreview} alt="Uploaded" className="max-w-full transition-transform duration-300 group-hover/img:scale-105" />
                      </div>
                      <p className="text-sm text-gray-300">{msg.text.replace(/\[Uploaded Image:.*?\]\n\n/g, '')}</p>
                    </div>
                  ) : msg.fileAttachment ? (
                    // File upload card with proper icon and metadata
                    <div className={msg.text.trim() ? 'space-y-3' : ''}>
                      <div className="flex items-center gap-3 px-4 py-3 rounded-lg border border-gray-700/60 bg-gray-900/50 max-w-[340px]">
                        <div className="flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center bg-gray-800/80 border border-gray-700/40">
                          {(() => {
                            const t = msg.fileAttachment!.type;
                            if (t === 'pdf') return <FileText size={20} className="text-red-400" />;
                            if (t === 'doc' || t === 'docx') return <FileText size={20} className="text-blue-400" />;
                            if (t === 'csv' || t === 'tsv' || t === 'spreadsheet') return <Table2 size={20} className="text-green-400" />;
                            if (t === 'code') return <FileCode size={20} className="text-yellow-400" />;
                            if (t === 'image') return <ImageIcon size={20} className="text-purple-400" />;
                            if (t === 'video') return <Video size={20} className="text-pink-400" />;
                            return <FileText size={20} className="text-gray-400" />;
                          })()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-200 truncate">{msg.fileAttachment!.name}</p>
                          <p className="text-[11px] text-gray-500">
                            {msg.fileAttachment!.type.toUpperCase()} &middot; {msg.fileAttachment!.sizeKB >= 1024 ? `${(msg.fileAttachment!.sizeKB / 1024).toFixed(1)}MB` : `${msg.fileAttachment!.sizeKB}KB`}
                            {msg.fileAttachment!.meta ? ` · ${msg.fileAttachment!.meta}` : ''}
                          </p>
                        </div>
                      </div>
                      {msg.text.trim() && (
                        <div className="markdown-body text-[15px] leading-[1.7] text-gray-100 max-w-none">
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm, remarkMath, remarkBreaks]}
                            rehypePlugins={[rehypeKatex]}
                            components={markdownComponents}
                            skipHtml
                            urlTransform={defaultUrlTransform}
                          >
                            {msg.text.trim()}
                          </ReactMarkdown>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="markdown-body text-[15px] leading-[1.7] text-gray-100 max-w-none">
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm, remarkMath, remarkBreaks]}
                        rehypePlugins={[rehypeKatex]}
                        components={markdownComponents}
                        skipHtml
                        urlTransform={defaultUrlTransform}
                      >
                        {msg.text}
                      </ReactMarkdown>
                      {/* Streaming cursor indicator */}
                      {msg.isStreaming && (
                        <span className="inline-block w-2 h-5 ml-1 bg-cyan-400 animate-pulse rounded-sm" />
                      )}
                    </div>
                  )}
                  {msg.groundingUrls && msg.groundingUrls.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {msg.groundingUrls.map((url, i) => (
                        <button key={i} onClick={() => mountPortal(url)} className="flex items-center gap-1.5 text-[9px] text-cyan-400 hover:text-white transition-all bg-cyan-500/10 px-2 py-1 rounded border border-cyan-500/20 hover:border-cyan-400 shadow-sm">
                          <Globe size={10} /> OPEN_PORTAL_{i + 1}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Message Action Buttons */}
                {editingMessageId !== msg.id && (
                  <div className={`flex items-center gap-1 mt-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200 ${msg.sender === 'YOU' ? 'flex-row-reverse' : 'flex-row'}`}>
                    {msg.sender === 'AGENT' ? (
                      <>
                        {/* Agent Message Actions: Thumbs Up, Thumbs Down, Copy, Refresh, Share, Speaker */}
                        <button
                          onClick={() => handleLike(msg.id)}
                          className={`p-1.5 rounded transition-all ${likedMessages.has(msg.id) ? 'text-emerald-400 bg-emerald-500/10' : 'text-gray-600 hover:text-emerald-400 hover:bg-emerald-500/10'}`}
                          title="Positive Feedback"
                        >
                          <ThumbsUp size={14} />
                        </button>
                        <button
                          onClick={() => handleDislike(msg.id)}
                          className={`p-1.5 rounded transition-all ${dislikedMessages.has(msg.id) ? 'text-red-400 bg-red-500/10' : 'text-gray-600 hover:text-red-400 hover:bg-red-500/10'}`}
                          title="Negative Feedback"
                        >
                          <ThumbsDown size={14} />
                        </button>
                        <button
                          onClick={() => handleCopy(msg.id, msg.text)}
                          className={`p-1.5 rounded transition-all ${copiedId === msg.id ? 'text-cyan-400 bg-cyan-500/10' : 'text-gray-600 hover:text-cyan-400 hover:bg-cyan-500/10'}`}
                          title={copiedId === msg.id ? "Copied!" : "Copy Response"}
                        >
                          {copiedId === msg.id ? <Check size={14} /> : <Copy size={14} />}
                        </button>
                        <button
                          onClick={() => onRegenerateResponse?.()}
                          className="p-1.5 text-gray-600 hover:text-purple-400 hover:bg-purple-500/10 rounded transition-all"
                          title="Regenerate Response"
                        >
                          <RefreshCw size={14} />
                        </button>
                        <button
                          onClick={() => handleShare(msg.text)}
                          className="p-1.5 text-gray-600 hover:text-blue-400 hover:bg-blue-500/10 rounded transition-all"
                          title="Share Response"
                        >
                          <Share2 size={14} />
                        </button>
                        <button
                          onClick={() => handleTogglePin(msg.id)}
                          className={`p-1.5 rounded transition-all ${pinnedMessageIds.has(msg.id) ? 'text-amber-400 bg-amber-500/10' : 'text-gray-600 hover:text-amber-400 hover:bg-amber-500/10'}`}
                          title={pinnedMessageIds.has(msg.id) ? "Unpin message" : "Pin message"}
                        >
                          <Pin size={14} />
                        </button>
                        <button
                          onClick={() => handleSpeak(msg.id, msg.text)}
                          disabled={isTTSLoading === msg.id}
                          className={`p-1.5 rounded transition-all ${isTTSLoading === msg.id
                            ? 'text-yellow-400 bg-yellow-500/10 cursor-wait'
                            : speakingMessageId === msg.id
                              ? 'text-cyan-400 bg-cyan-500/10 animate-pulse'
                              : 'text-gray-600 hover:text-cyan-400 hover:bg-cyan-500/10'
                            }`}
                          title={
                            isTTSLoading === msg.id
                              ? "Loading voice..."
                              : speakingMessageId === msg.id
                                ? "Stop Speaking"
                                : "Listen to Response"
                          }
                        >
                          {isTTSLoading === msg.id ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : speakingMessageId === msg.id ? (
                            <VolumeX size={14} />
                          ) : (
                            <Volume2 size={14} />
                          )}
                        </button>
                      </>
                    ) : (
                      <>
                        {/* User Message Actions: Copy, Edit */}
                        <button
                          onClick={() => handleCopy(msg.id, msg.text)}
                          className={`p-1.5 rounded transition-all ${copiedId === msg.id ? 'text-emerald-400 bg-emerald-500/10' : 'text-gray-600 hover:text-emerald-400 hover:bg-emerald-500/10'}`}
                          title={copiedId === msg.id ? "Copied!" : "Copy Message"}
                        >
                          {copiedId === msg.id ? <Check size={14} /> : <Copy size={14} />}
                        </button>
                        <button
                          onClick={() => startEditing(msg.id, msg.text)}
                          className="p-1.5 text-gray-600 hover:text-emerald-400 hover:bg-emerald-500/10 rounded transition-all"
                          title="Edit & Resend"
                        >
                          <Pencil size={14} />
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            ))}
            {/* Enhanced Thinking Indicator with Stop Button */}
            {isThinking && (
              <div className="flex items-center gap-4 mb-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
                <div className="flex items-center gap-3 px-4 py-3 bg-gradient-to-r from-cyan-500/10 to-purple-500/10 border border-cyan-500/20 rounded-xl">
                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <Sparkles size={16} className="text-cyan-400 animate-pulse" />
                      <div className="absolute inset-0 bg-cyan-400/20 blur-md animate-ping"></div>
                    </div>
                    <span className="text-cyan-400 text-xs font-medium">
                      {thinkingMessage}{'.'.repeat(thinkingDots)}
                    </span>
                  </div>
                  <div className="flex gap-0.5">
                    <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                    <span className="w-1.5 h-1.5 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                    <span className="w-1.5 h-1.5 bg-pink-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                  </div>
                </div>
                {onStopGeneration && (
                  <button
                    onClick={onStopGeneration}
                    className="flex items-center gap-2 px-3 py-2 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 hover:border-red-500/50 rounded-lg text-red-400 text-xs font-medium transition-all group"
                    title="Stop generation (Ctrl+Shift+S)"
                  >
                    <Square size={12} className="group-hover:scale-110 transition-transform" />
                    <span>Stop</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* PORTAL VIEW */}
        <div className={`absolute inset-0 bg-[#050505] transition-opacity duration-300 ${agentSettings.workspaceMode === 'PORTAL' ? 'opacity-100 z-10' : 'opacity-0 pointer-events-none'}`}>
          <div className="h-full flex flex-col">
            <div className="bg-[#111] p-2 flex items-center gap-3 border-b border-gray-800">
              <div className="flex-grow bg-black/50 border border-gray-800 rounded px-3 py-1.5 flex items-center gap-3 overflow-hidden">
                <Globe size={12} className="text-cyan-600 flex-shrink-0" />
                <span className="text-[10px] text-gray-400 truncate font-mono uppercase tracking-widest">{agentSettings.portalUrl}</span>
              </div>
              <button onClick={() => window.open(agentSettings.portalUrl, '_blank')} className="text-gray-500 hover:text-cyan-400 p-1.5 transition-colors">
                <ExternalLink size={16} />
              </button>
            </div>
            <div className="flex-grow relative bg-[#0a0a0a]">
              <iframe src={agentSettings.portalUrl} className="w-full h-full border-none opacity-90 hover:opacity-100 transition-opacity" title="Web Browser" />
            </div>
          </div>
        </div>

        {/* CANVAS VIEW */}
        <div className={`absolute inset-0 bg-[#080808] transition-opacity duration-300 ${agentSettings.workspaceMode === 'CANVAS' ? 'opacity-100 z-10' : 'opacity-0 pointer-events-none'}`}>
          <div className="h-full flex flex-col overflow-hidden">
            <div className="p-4 bg-[#111] border-b border-gray-800 flex justify-between items-center shadow-md">
              <div className="flex items-center gap-3">
                {/* File type icon based on extension */}
                {agentSettings.canvas.title?.toLowerCase().endsWith('.json') ? <FileCode size={18} className="text-yellow-400" /> :
                  agentSettings.canvas.title?.toLowerCase().endsWith('.js') || agentSettings.canvas.title?.toLowerCase().endsWith('.ts') ? <FileCode size={18} className="text-yellow-400" /> :
                    agentSettings.canvas.title?.toLowerCase().endsWith('.py') ? <FileCode size={18} className="text-blue-400" /> :
                      agentSettings.canvas.title?.toLowerCase().endsWith('.html') || agentSettings.canvas.title?.toLowerCase().endsWith('.css') ? <Layout size={18} className="text-orange-400" /> :
                        agentSettings.canvas.type === 'code' ? <FileCode size={18} className="text-purple-400" /> :
                          agentSettings.canvas.type === 'video' ? <Video size={18} className="text-red-400" /> :
                            agentSettings.canvas.type === 'image' ? <ImageIcon size={18} className="text-cyan-400" /> :
                              agentSettings.canvas.type === 'html' ? <Layout size={18} className="text-orange-400" /> :
                                <FileText size={18} className="text-emerald-400" />}
                <span className="text-xs font-mono uppercase tracking-widest text-gray-400 font-bold">
                  {agentSettings.canvas.title?.replace('UPLOAD_', '') || 'WORKSPACE'}
                </span>
                {/* File size indicator if it's an upload */}
                {agentSettings.canvas.title?.startsWith('UPLOAD_') && agentSettings.canvas.content && (
                  <span className="text-[10px] text-gray-500 bg-gray-800 px-2 py-0.5 rounded">
                    {(agentSettings.canvas.content.length / 1024).toFixed(1)}KB
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {/* Send to Chat Button - only show for uploads */}
                {agentSettings.canvas.title?.startsWith('UPLOAD_') && agentSettings.canvas.content && (
                  <button
                    onClick={() => {
                      const fileName = agentSettings.canvas.title?.replace('UPLOAD_', '') || 'file';
                      const content = agentSettings.canvas.content;
                      // Truncate if too long for display
                      const displayContent = content.length > 2000
                        ? content.slice(0, 2000) + '\n... (truncated)'
                        : content;
                      onSend(`I have uploaded a file: **${fileName}**\n\n\`\`\`\n${displayContent}\n\`\`\`\n\nPlease analyze this file.`);
                      // Close canvas and switch to chat
                      onUpdateSettings({
                        ...agentSettings,
                        workspaceMode: 'CHAT',
                        canvas: {
                          ...agentSettings.canvas,
                          content: '',
                          title: 'WORKSPACE',
                          type: 'text'
                        }
                      });
                    }}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 hover:border-cyan-500/50 text-cyan-400 hover:text-cyan-300 transition-all text-sm font-medium"
                    title="Send file to chat for analysis"
                  >
                    <Send size={14} />
                    <span>Send to Chat</span>
                  </button>
                )}
                {/* Close Canvas Button */}
                <button
                  onClick={() => {
                    onUpdateSettings({
                      ...agentSettings,
                      workspaceMode: 'CHAT',
                      canvas: {
                        ...agentSettings.canvas,
                        content: '',
                        title: 'WORKSPACE',
                        type: 'text'
                      }
                    });
                  }}
                  className="p-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 hover:border-red-500/50 text-red-400 hover:text-red-300 transition-all"
                  title="Close preview"
                >
                  <X size={18} />
                </button>
              </div>
            </div>
            <div className="flex-grow relative p-6 sm:p-12 overflow-y-auto custom-scrollbar">
              <div className="max-w-5xl mx-auto w-full h-full">
                {renderCanvasContent()}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Token Counter & Tools Bar */}
      <div className="chat-toolbar-surface relative z-40 border-y border-cyan-500/20 bg-[#060d16]/90 backdrop-blur-md text-[11px]">
        <div
          ref={toolbarScrollRef}
          className={`flex items-center gap-1.5 px-3 py-1.5 overflow-x-auto scrollbar-hide transition-colors duration-500 ${toolbarScrollHint ? 'bg-gradient-to-r from-purple-500/5 via-cyan-500/8 to-purple-500/5' : ''}`}
          style={{ WebkitOverflowScrolling: 'touch', scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {/* Export Button */}
          <button
            onClick={() => { setShowExportMenu(!showExportMenu); setShowKeyboardShortcuts(false); setShowPromptTemplates(false); setShowStats(false); setShowMemoryPanel(false); }}
            className={`toolbar-control toolbar-control--cyan rounded-full border border-transparent text-gray-400 hover:text-cyan-200 hover:border-cyan-500/30 hover:bg-cyan-500/5 transition-all ${showExportMenu ? 'is-active border-cyan-400/60 bg-cyan-500/15 text-cyan-200 shadow-[0_0_12px_rgba(0,240,255,0.3)]' : ''}`}
            aria-pressed={showExportMenu}
            title="Export chat"
          >
            <FileDown size={13} strokeWidth={1.65} />
            <span>Export</span>
          </button>

          {/* Shortcuts Button */}
          <button
            onClick={() => { setShowKeyboardShortcuts(!showKeyboardShortcuts); setShowExportMenu(false); setShowPromptTemplates(false); setShowStats(false); setShowMemoryPanel(false); }}
            className={`toolbar-control toolbar-control--blue rounded-full border border-transparent text-gray-400 hover:text-cyan-200 hover:border-cyan-500/30 hover:bg-cyan-500/5 transition-all ${showKeyboardShortcuts ? 'is-active border-cyan-400/60 bg-cyan-500/15 text-cyan-200 shadow-[0_0_12px_rgba(0,240,255,0.3)]' : ''}`}
            aria-pressed={showKeyboardShortcuts}
            title="Keyboard shortcuts (Ctrl+/)"
          >
            <Keyboard size={13} strokeWidth={1.65} />
            <span>Shortcuts</span>
          </button>

          {/* Templates Button */}
          <button
            onClick={() => { setShowPromptTemplates(!showPromptTemplates); setShowExportMenu(false); setShowKeyboardShortcuts(false); setShowStats(false); setShowMemoryPanel(false); }}
            className={`toolbar-control toolbar-control--purple rounded-full border border-transparent text-gray-400 hover:text-violet-200 hover:border-violet-500/30 hover:bg-violet-500/5 transition-all ${showPromptTemplates ? 'is-active border-violet-400/60 bg-violet-500/15 text-violet-200 shadow-[0_0_12px_rgba(168,85,247,0.3)]' : ''}`}
            aria-pressed={showPromptTemplates}
            title="Prompt templates"
          >
            <Sparkles size={13} strokeWidth={1.65} />
            <span>Templates</span>
          </button>

          {/* Stats Button */}
          <button
            onClick={() => { setShowStats(!showStats); setShowExportMenu(false); setShowKeyboardShortcuts(false); setShowPromptTemplates(false); setShowMemoryPanel(false); }}
            className={`toolbar-control toolbar-control--emerald rounded-full border border-transparent text-gray-400 hover:text-emerald-200 hover:border-emerald-500/30 hover:bg-emerald-500/5 transition-all ${showStats ? 'is-active border-emerald-400/60 bg-emerald-500/15 text-emerald-200 shadow-[0_0_12px_rgba(0,255,136,0.25)]' : ''}`}
            aria-pressed={showStats}
            title="Session statistics"
          >
            <BarChart3 size={13} strokeWidth={1.65} />
            <span>Stats</span>
          </button>

          {/* Memory Button */}
          <button
            onClick={() => { setShowMemoryPanel(!showMemoryPanel); setShowExportMenu(false); setShowKeyboardShortcuts(false); setShowPromptTemplates(false); setShowStats(false); }}
            className={`toolbar-control toolbar-control--amber rounded-full border border-transparent text-gray-400 hover:text-violet-200 hover:border-violet-500/30 hover:bg-violet-500/5 transition-all ${showMemoryPanel ? 'is-active border-fuchsia-400/60 bg-fuchsia-500/15 text-fuchsia-200 shadow-[0_0_12px_rgba(217,70,239,0.28)]' : ''}`}
            aria-pressed={showMemoryPanel}
            title="Agent memory & personalization"
          >
            <Brain size={13} strokeWidth={1.65} />
            <span>Memory</span>
          </button>

          {/* Token limit bar */}
          <div
            className="relative flex items-center gap-2 cursor-pointer group shrink-0 min-w-[112px] sm:min-w-[170px] md:flex-1 md:max-w-md"
            onMouseEnter={() => setShowTokenInfo(true)}
            onMouseLeave={() => setShowTokenInfo(false)}
          >
            <div className="flex-1 h-1.5 bg-cyan-950/60 rounded-full overflow-hidden border border-cyan-500/30">
              <div
                className={`h-full transition-all duration-500 rounded-full shadow-[0_0_8px_rgba(0,240,255,0.5)] ${tokenPercentage > 80 ? 'bg-gradient-to-r from-red-600 to-red-400' :
                  tokenPercentage > 50 ? 'bg-gradient-to-r from-amber-400 via-violet-400 to-emerald-400' :
                    'bg-gradient-to-r from-cyan-400 via-violet-400 to-emerald-400'
                  }`}
                style={{ width: `${tokenPercentage}%` }}
              />
            </div>
            <span className={`toolbar-indicator font-mono text-[10px] tracking-[0.15em] text-cyan-300/90 ${tokenPercentage > 80 ? 'toolbar-indicator--danger' :
              tokenPercentage > 50 ? 'toolbar-indicator--warning' :
                'toolbar-indicator--cyan'
              }`}>
              {totalTokens.toLocaleString()} tok
            </span>
            {showTokenInfo && (
              <div className="cyber-popover absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 p-3 bg-[#111] border border-gray-800 rounded-lg shadow-xl z-50 animate-in fade-in slide-in-from-bottom-2">
                <div className="text-gray-400 font-medium mb-2 flex items-center gap-2">
                  <Info size={12} className="text-cyan-500" />
                  Token Breakdown
                </div>
                <div className="space-y-1.5 text-gray-500">
                  <div className="flex justify-between">
                    <span>Conversation:</span>
                    <span className="text-gray-300 font-mono">{conversationTokens.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Current input:</span>
                    <span className="text-cyan-400 font-mono">{inputTokens.toLocaleString()}</span>
                  </div>
                  <div className="border-t border-gray-800 pt-1.5 mt-1.5 flex justify-between">
                    <span>Context limit:</span>
                    <span className="text-gray-300 font-mono">{contextLimit.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Usage:</span>
                    <span className={`font-mono ${tokenPercentage > 80 ? 'text-red-400' :
                      tokenPercentage > 50 ? 'text-yellow-400' :
                        'text-green-400'
                      }`}>{tokenPercentage.toFixed(1)}%</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Request Timer */}
          <div className={`toolbar-indicator font-mono text-[10px] tracking-[0.15em] text-cyan-300/90 ${isThinking ? 'toolbar-indicator--processing' : lastRequestTime !== null ? 'toolbar-indicator--green' : ''}`}
            title={isThinking ? 'Request in progress...' : lastRequestTime !== null ? `Last request: ${lastRequestTime.toFixed(1)}s` : 'No requests yet'}>
            <Clock size={13} className={isThinking ? 'animate-pulse' : ''} />
            <span className="tabular-nums">
              {isThinking ? `${requestTimer.toFixed(1)}s` : lastRequestTime !== null ? `${lastRequestTime.toFixed(1)}s` : '0.0s'}
            </span>
          </div>

          {/* File Upload */}
          <button
            onClick={() => fileInputRef.current?.click()}
            className="toolbar-control toolbar-control--teal rounded-full border border-transparent text-gray-400 hover:text-cyan-200 hover:border-cyan-500/30 hover:bg-cyan-500/5 transition-all"
            title="Upload file or image"
          >
            <Paperclip size={13} strokeWidth={1.65} />
            <span>Upload</span>
          </button>

          {/* STT (Speech-to-Text) Mic */}
          <button
            onClick={onToggleSTT}
            className={`toolbar-control rounded-full border border-transparent text-gray-400 hover:text-cyan-200 hover:border-cyan-500/30 hover:bg-cyan-500/5 transition-all ${isRecordingSTT ? 'toolbar-control--red is-active border-cyan-400/60 bg-cyan-500/15 text-cyan-200 shadow-[0_0_12px_rgba(0,240,255,0.3)]' : 'toolbar-control--sky'}`}
            aria-pressed={isRecordingSTT}
            title="Voice input"
          >
            {isRecordingSTT ? <MicOff size={13} strokeWidth={1.65} /> : <Mic size={13} strokeWidth={1.65} />}
            <span>{isRecordingSTT ? 'Stop' : 'Mic'}</span>
          </button>

          {/* Voice to Voice Conversation */}
          <button
            onClick={() => {
              if (agentSettings.agentId === 'ai-studio') {
                setLiveToast(true);
                setTimeout(() => setLiveToast(false), 3000);
              } else {
                setShowVoiceCall(true);
              }
            }}
            className={`toolbar-control toolbar-control--pink rounded-full border border-transparent text-gray-400 hover:text-rose-200 hover:border-rose-500/30 hover:bg-rose-500/5 transition-all ${agentSettings.agentId === 'ai-studio'
              ? 'is-disabled'
              : showVoiceCall ? 'is-active border-rose-400/60 bg-rose-500/15 text-rose-200 shadow-[0_0_12px_rgba(251,113,133,0.3)]' : ''
              }`}
            aria-pressed={showVoiceCall}
            aria-disabled={agentSettings.agentId === 'ai-studio'}
            title={agentSettings.agentId === 'ai-studio' ? 'Live conversation is not available in Studio' : 'Live conversation'}
          >
            <Radio size={13} strokeWidth={1.65} className={showVoiceCall ? 'animate-pulse' : ''} />
            <span>Live</span>
          </button>

          {/* Live not available toast */}
          {liveToast && (
            <div className="cyber-popover absolute bottom-full mb-2 left-1/2 -translate-x-1/2 px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-sm text-gray-300 whitespace-nowrap shadow-lg z-50 animate-in fade-in slide-in-from-bottom-2 duration-200">
              Live conversation is not available in Studio
            </div>
          )}
        </div>
      </div>

      {/* Export Panel - Full Width Inline */}
      {showExportMenu && (
        <div className="toolbar-panel toolbar-panel--export relative z-40 rounded-t-xl border border-cyan-500/35 bg-[#060d16]/90 backdrop-blur-md p-4 shadow-[0_-8px_30px_rgba(0,240,255,0.08),inset_0_0_24px_rgba(0,240,255,0.04)] animate-in fade-in slide-in-from-bottom-2 duration-200"
          style={{ backgroundImage: 'linear-gradient(rgba(0,240,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(0,240,255,0.03) 1px, transparent 1px)', backgroundSize: '28px 28px' }}>
          <span className="pointer-events-none absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-cyan-400" />
          <span className="pointer-events-none absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-emerald-400" />
          <div className="grid grid-cols-3 gap-3">
            <button onClick={() => exportChat('md')} className="toolbar-panel-card relative rounded-lg border border-white/10 bg-[#08121e]/85 p-3.5 transition-all duration-200 hover:border-cyan-400/60 hover:bg-cyan-500/5 hover:shadow-[0_0_16px_rgba(0,240,255,0.15)] flex flex-col items-center gap-2 group" data-tone="violet">
              <FileText size={19} strokeWidth={1.65} className="toolbar-card-icon" />
              <span className="toolbar-card-label text-sm font-medium">Markdown</span>
              <span className="toolbar-card-description text-[10px]">.md format</span>
            </button>
            <button onClick={() => exportChat('json')} className="toolbar-panel-card relative rounded-lg border border-white/10 bg-[#08121e]/85 p-3.5 transition-all duration-200 hover:border-cyan-400/60 hover:bg-cyan-500/5 hover:shadow-[0_0_16px_rgba(0,240,255,0.15)] flex flex-col items-center gap-2 group" data-tone="cyan">
              <Braces size={19} strokeWidth={1.65} className="toolbar-card-icon" />
              <span className="toolbar-card-label text-sm font-medium">JSON</span>
              <span className="toolbar-card-description text-[10px]">.json format</span>
            </button>
            <button onClick={() => exportChat('txt')} className="toolbar-panel-card relative rounded-lg border border-white/10 bg-[#08121e]/85 p-3.5 transition-all duration-200 hover:border-cyan-400/60 hover:bg-cyan-500/5 hover:shadow-[0_0_16px_rgba(0,240,255,0.15)] flex flex-col items-center gap-2 group" data-tone="emerald">
              <FileText size={19} strokeWidth={1.65} className="toolbar-card-icon" />
              <span className="toolbar-card-label text-sm font-medium">Plain Text</span>
              <span className="toolbar-card-description text-[10px]">.txt format</span>
            </button>
          </div>
        </div>
      )}

      {/* Shortcuts Panel - Full Width Inline */}
      {showKeyboardShortcuts && (
        <div className="toolbar-panel toolbar-panel--shortcuts relative z-40 rounded-t-xl border border-cyan-500/35 bg-[#060d16]/90 backdrop-blur-md p-4 shadow-[0_-8px_30px_rgba(0,240,255,0.08),inset_0_0_24px_rgba(0,240,255,0.04)] animate-in fade-in slide-in-from-bottom-2 duration-200 max-h-[280px] overflow-y-auto custom-scrollbar"
          style={{ backgroundImage: 'linear-gradient(rgba(0,240,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(0,240,255,0.03) 1px, transparent 1px)', backgroundSize: '28px 28px' }}>
          <span className="pointer-events-none absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-cyan-400" />
          <span className="pointer-events-none absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-emerald-400" />
          <div className="grid grid-cols-2 gap-2">
            {[
              { keys: ['Ctrl', 'Enter'], action: 'Send message', Icon: CornerDownLeft, tone: 'cyan' },
              { keys: ['Ctrl', 'K'], action: 'Focus input', Icon: Search, tone: 'blue' },
              { keys: ['Ctrl', 'Shift', 'S'], action: 'Stop generation', Icon: Square, tone: 'rose' },
              { keys: ['Ctrl', '/'], action: 'Toggle shortcuts', Icon: Keyboard, tone: 'violet' },
              { keys: ['Escape'], action: 'Close panel / Cancel', Icon: X, tone: 'amber' },
              { keys: ['Ctrl', 'Shift', 'E'], action: 'Export chat', Icon: FileDown, tone: 'emerald' },
              { keys: ['↑'], action: 'Previous message', Icon: ArrowUp, tone: 'teal' },
              { keys: ['↓'], action: 'Next message', Icon: ArrowDown, tone: 'sky' },
            ].map((shortcut, i) => (
              <div key={i} className="toolbar-shortcut-card relative flex items-center justify-between py-2.5 px-3 rounded-lg border border-white/10 bg-[#08121e]/85 transition-all duration-200 hover:border-cyan-400/60 hover:bg-cyan-500/5 hover:shadow-[0_0_16px_rgba(0,240,255,0.15)]" data-tone={shortcut.tone}>
                <div className="flex items-center gap-2">
                  <shortcut.Icon size={15} strokeWidth={1.65} className="toolbar-shortcut-icon" />
                  <span className="toolbar-shortcut-action text-xs">{shortcut.action}</span>
                </div>
                <div className="flex items-center gap-0.5">
                  {shortcut.keys.map((key, j) => (
                    <React.Fragment key={j}>
                      <kbd className="px-1.5 py-0.5 bg-gray-800 border border-gray-700 rounded text-[10px] text-gray-300 font-mono min-w-[22px] text-center">
                        {key}
                      </kbd>
                      {j < shortcut.keys.length - 1 && <span className="text-gray-700 text-[10px]">+</span>}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Templates Panel - Full Width Inline */}
      {showPromptTemplates && (
        <div className="toolbar-panel toolbar-panel--templates relative z-40 rounded-t-xl border border-cyan-500/35 bg-[#060d16]/90 backdrop-blur-md p-4 shadow-[0_-8px_30px_rgba(0,240,255,0.08),inset_0_0_24px_rgba(0,240,255,0.04)] animate-in fade-in slide-in-from-bottom-2 duration-200 max-h-[320px] overflow-y-auto custom-scrollbar"
          style={{ backgroundImage: 'linear-gradient(rgba(0,240,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(0,240,255,0.03) 1px, transparent 1px)', backgroundSize: '28px 28px' }}>
          <span className="pointer-events-none absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-cyan-400" />
          <span className="pointer-events-none absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-emerald-400" />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {promptTemplates.map((t, i) => (
              <button
                key={i}
                onClick={() => applyTemplate(t.prompt)}
                className="toolbar-panel-card relative flex flex-col items-center gap-1.5 p-3.5 rounded-lg border border-white/10 bg-[#08121e]/85 transition-all duration-200 hover:border-violet-400/60 hover:bg-violet-500/5 hover:shadow-[0_0_16px_rgba(168,85,247,0.18)] group text-center"
                data-tone={t.tone}
              >
                <t.Icon size={17} strokeWidth={1.65} className="toolbar-card-icon" />
                <span className="toolbar-card-label text-xs font-medium">{t.label}</span>
                <span className="toolbar-card-description text-[9px] truncate w-full">{t.prompt}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Stats Panel - Full Width Inline */}
      {showStats && (
        <div className="toolbar-panel toolbar-panel--stats relative z-40 rounded-t-xl border border-cyan-500/35 bg-[#060d16]/90 backdrop-blur-md p-4 shadow-[0_-8px_30px_rgba(0,240,255,0.08),inset_0_0_24px_rgba(0,240,255,0.04)] animate-in fade-in slide-in-from-bottom-2 duration-200 max-h-[320px] overflow-y-auto custom-scrollbar"
          style={{ backgroundImage: 'linear-gradient(rgba(0,240,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(0,240,255,0.03) 1px, transparent 1px)', backgroundSize: '28px 28px' }}>
          <span className="pointer-events-none absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-cyan-400" />
          <span className="pointer-events-none absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-emerald-400" />
          {/* Gauges Row */}
          <div className="grid grid-cols-3 gap-3">
            {/* Total Messages */}
            <div className="toolbar-stat-card relative flex flex-col items-center p-3.5 rounded-lg border border-white/10 bg-[#08121e]/85 transition-all duration-200 hover:border-cyan-400/60 hover:bg-cyan-500/5 hover:shadow-[0_0_16px_rgba(0,240,255,0.15)]" data-tone="cyan">
              <div className="flex items-center gap-1.5 mb-2">
                <MessageSquare size={12} strokeWidth={1.65} className="toolbar-stat-icon" />
                <span className="toolbar-stat-title text-[10px] uppercase tracking-widest">Messages</span>
              </div>
              <span className="text-2xl font-mono font-bold text-cyan-400 tabular-nums">{sessionStats.totalMessages}</span>
              <div className="w-full mt-2 h-1 bg-gray-800 rounded-full overflow-hidden">
                <div className="h-full bg-cyan-500 rounded-full transition-all duration-700" style={{ width: `${Math.min(sessionStats.totalMessages / Math.max(sessionStats.totalMessages, 50) * 100, 100)}%` }} />
              </div>
            </div>

            {/* Total Requests */}
            <div className="toolbar-stat-card relative flex flex-col items-center p-3.5 rounded-lg border border-white/10 bg-[#08121e]/85 transition-all duration-200 hover:border-violet-400/60 hover:bg-violet-500/5 hover:shadow-[0_0_16px_rgba(168,85,247,0.18)]" data-tone="violet">
              <div className="flex items-center gap-1.5 mb-2">
                <Activity size={12} strokeWidth={1.65} className="toolbar-stat-icon" />
                <span className="toolbar-stat-title text-[10px] uppercase tracking-widest">Requests</span>
              </div>
              <span className="text-2xl font-mono font-bold text-purple-400 tabular-nums">{sessionStats.totalRequests}</span>
              <div className="w-full mt-2 h-1 bg-gray-800 rounded-full overflow-hidden">
                <div className="h-full bg-purple-500 rounded-full transition-all duration-700" style={{ width: `${Math.min(sessionStats.totalRequests / Math.max(sessionStats.totalRequests, 25) * 100, 100)}%` }} />
              </div>
            </div>

            {/* Errors */}
            <div className="toolbar-stat-card relative flex flex-col items-center p-3.5 rounded-lg border border-white/10 bg-[#08121e]/85 transition-all duration-200 hover:border-emerald-400/60 hover:bg-emerald-500/5 hover:shadow-[0_0_16px_rgba(0,255,136,0.15)]" data-tone={sessionStats.totalErrors > 0 ? 'rose' : 'emerald'}>
              <div className="flex items-center gap-1.5 mb-2">
                <AlertCircle size={12} strokeWidth={1.65} className="toolbar-stat-icon" />
                <span className="toolbar-stat-title text-[10px] uppercase tracking-widest">Errors</span>
              </div>
              <span className={`text-2xl font-mono font-bold tabular-nums ${sessionStats.totalErrors > 0 ? 'text-red-400' : 'text-green-400'}`}>{sessionStats.totalErrors}</span>
              <div className="w-full mt-2 h-1 bg-gray-800 rounded-full overflow-hidden">
                <div className={`h-full rounded-full transition-all duration-700 ${sessionStats.totalErrors > 0 ? 'bg-red-500' : 'bg-green-500'}`} style={{ width: sessionStats.totalErrors > 0 ? `${Math.min(sessionStats.totalErrors / 10 * 100, 100)}%` : '100%' }} />
              </div>
            </div>
          </div>

          {/* Counters Row */}
          <div className="flex items-center justify-between px-4 pb-3">
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-gray-500 uppercase tracking-widest">Total Tokens</span>
              <span className="text-sm font-mono font-bold text-cyan-400 tabular-nums">{sessionStats.totalTokensUsed.toLocaleString()}</span>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-gray-500 uppercase tracking-wider">Avg/Req</span>
                <span className="text-sm font-mono font-bold text-purple-400 tabular-nums">
                  {sessionStats.totalRequests > 0 ? Math.round(sessionStats.totalTokensUsed / sessionStats.totalRequests).toLocaleString() : '0'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-gray-500 uppercase tracking-wider">Session</span>
                <span className="text-sm font-mono font-bold text-green-400 tabular-nums flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse inline-block" />
                  Active
                </span>
              </div>
            </div>
          </div>

          {/* Token Usage Log */}
          <div className="border-t border-gray-800/30 px-4 py-3 max-h-32 overflow-y-auto custom-scrollbar">
            {sessionStats.requestLog.length > 0 ? (
              <div className="space-y-1">
                {sessionStats.requestLog.slice().reverse().slice(0, 20).map((entry, i) => (
                  <div key={i} className="flex items-center justify-between py-1 px-3 text-[11px] bg-[#111] rounded-lg hover:bg-gray-800/30 transition-colors">
                    <span className="text-gray-600 font-mono">
                      {new Date(entry.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="text-cyan-500 font-mono">{entry.tokens} tok</span>
                      {entry.success ?
                        <span className="w-1.5 h-1.5 rounded-full bg-green-500" /> :
                        <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                      }
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center text-gray-600 text-sm py-2">
                No requests yet — send a message to start tracking
              </div>
            )}
          </div>
        </div>
      )}

      {/* Memory Panel - Full Width Inline */}
      {showMemoryPanel && (
        <div className="toolbar-panel toolbar-panel--memory relative z-40 rounded-t-xl border border-cyan-500/35 bg-[#060d16]/90 backdrop-blur-md p-4 shadow-[0_-8px_30px_rgba(0,240,255,0.08),inset_0_0_24px_rgba(0,240,255,0.04)] animate-in fade-in slide-in-from-bottom-2 duration-200 max-h-[480px] overflow-y-auto custom-scrollbar"
          style={{ backgroundImage: 'linear-gradient(rgba(0,240,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(0,240,255,0.03) 1px, transparent 1px)', backgroundSize: '28px 28px' }}>
          <span className="pointer-events-none absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-cyan-400" />
          <span className="pointer-events-none absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-emerald-400" />
          {memoryLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 size={20} className="animate-spin text-amber-400" />
              <span className="ml-2 text-gray-500 text-sm">Loading memory...</span>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Tab Switcher */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setMemoryTab('intro')}
                  aria-pressed={memoryTab === 'intro'}
                  data-tone="amber"
                  className={`memory-panel-tab flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${memoryTab === 'intro' ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30' : 'text-gray-500 hover:text-gray-300 bg-gray-800/30 border border-transparent'}`}
                >
                  <User size={12} />
                  About Yourself
                </button>
                <button
                  onClick={() => setMemoryTab('agent')}
                  aria-pressed={memoryTab === 'agent'}
                  data-tone="violet"
                  className={`memory-panel-tab flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${memoryTab === 'agent' ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30' : 'text-gray-500 hover:text-gray-300 bg-gray-800/30 border border-transparent'}`}
                >
                  <Brain size={12} />
                  Agent Memory
                </button>
                <div className="flex-1" />
                <span className="text-[10px] text-gray-600 uppercase tracking-widest">Memory</span>
              </div>

              {/* Introduction / About Yourself Tab */}
              {memoryTab === 'intro' && (
                <div className="space-y-3">
                  {/* Personal Info Section */}
                  <div className="relative rounded-lg border border-white/10 bg-[#08121e]/85 p-3.5 transition-all duration-200 hover:border-violet-400/60 hover:bg-violet-500/5 hover:shadow-[0_0_16px_rgba(168,85,247,0.18)]">
                    <div className="flex items-center gap-2 mb-4">
                      <div className="w-6 h-6 rounded-lg bg-amber-500/10 flex items-center justify-center">
                        <User size={13} className="text-amber-400" />
                      </div>
                      <span className="text-[11px] font-semibold text-gray-300 uppercase tracking-widest">Personal</span>
                      {memoryProfileSaved && (
                        <span className="text-[9px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full ml-auto flex items-center gap-1"><Check size={8} /> Saved</span>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {/* Name */}
                      <div className="space-y-1">
                        <label className="text-[10px] text-gray-500 font-medium uppercase tracking-wider">Call me</label>
                        <input
                          type="text"
                          value={memoryProfile.name}
                          onChange={(e) => setMemoryProfile(prev => ({ ...prev, name: e.target.value }))}
                          placeholder="Your name or nickname"
                          className="w-full bg-[#0a0a0a] border border-gray-800/60 rounded-lg px-3 py-2 text-xs text-gray-200 placeholder-gray-600 focus:border-amber-500/40 focus:ring-1 focus:ring-amber-500/20 focus:outline-none transition-all"
                        />
                      </div>
                      {/* Date of Birth - Calendar (18+ only) */}
                      <div className="space-y-1">
                        <label className="text-[10px] text-gray-500 font-medium uppercase tracking-wider flex items-center gap-1"><Calendar size={9} /> Date of Birth <span className="text-gray-600 normal-case tracking-normal">(18+)</span></label>
                        <input
                          type="date"
                          value={memoryProfile.dateOfBirth}
                          max={(() => { const d = new Date(); d.setFullYear(d.getFullYear() - 18); return d.toISOString().split('T')[0]; })()}
                          onChange={(e) => { setMemoryProfile(prev => ({ ...prev, dateOfBirth: e.target.value })); setDobError(''); }}
                          className={`w-full bg-[#0a0a0a] border rounded-lg px-3 py-2 text-xs text-gray-200 focus:border-amber-500/40 focus:ring-1 focus:ring-amber-500/20 focus:outline-none transition-all [color-scheme:dark] ${dobError ? 'border-red-500/60' : 'border-gray-800/60'}`}
                        />
                        {dobError && <p className="text-[10px] text-red-400 mt-0.5">{dobError}</p>}
                      </div>
                      {/* Gender - Custom Dropdown */}
                      <div className="space-y-1 relative">
                        <label className="text-[10px] text-gray-500 font-medium uppercase tracking-wider">Gender</label>
                        <button
                          type="button"
                          onClick={() => { setOpenDropdown(openDropdown === 'gender' ? null : 'gender'); setDropdownSearch(''); }}
                          aria-expanded={openDropdown === 'gender'}
                          className={`w-full bg-[#0a0a0a] border rounded-lg px-3 py-2 text-xs text-left flex items-center justify-between transition-all cursor-pointer ${openDropdown === 'gender' ? 'border-amber-500/40 ring-1 ring-amber-500/20' : 'border-gray-800/60'}`}
                        >
                          <span className={memoryProfile.gender ? 'text-gray-200' : 'text-gray-600'}>{memoryProfile.gender || 'Select gender'}</span>
                          <ChevronDown size={12} className={`text-gray-500 transition-transform ${openDropdown === 'gender' ? 'rotate-180' : ''}`} />
                        </button>
                        {openDropdown === 'gender' && (
                          <div className="mt-1 bg-[#0c0c0c] border border-gray-800/60 rounded-lg overflow-hidden shadow-xl shadow-black/40 z-50 relative">
                            <div className="max-h-[140px] overflow-y-auto custom-scrollbar">
                              {['Male', 'Female', 'Non-binary', 'Prefer not to say'].map(g => (
                                <button key={g} type="button" onClick={() => { setMemoryProfile(prev => ({ ...prev, gender: g })); setOpenDropdown(null); }}
                                  className={`w-full text-left px-3 py-2 text-xs transition-colors ${memoryProfile.gender === g ? 'bg-amber-500/15 text-amber-400' : 'text-gray-300 hover:bg-gray-800/50'}`}
                                >{g}</button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                      {/* Nationality - Custom Dropdown */}
                      <div className="space-y-1 relative">
                        <label className="text-[10px] text-gray-500 font-medium uppercase tracking-wider flex items-center gap-1"><MapPin size={9} /> Nationality</label>
                        <button
                          type="button"
                          onClick={() => { setOpenDropdown(openDropdown === 'nationality' ? null : 'nationality'); setDropdownSearch(''); }}
                          aria-expanded={openDropdown === 'nationality'}
                          className={`w-full bg-[#0a0a0a] border rounded-lg px-3 py-2 text-xs text-left flex items-center justify-between transition-all cursor-pointer ${openDropdown === 'nationality' ? 'border-amber-500/40 ring-1 ring-amber-500/20' : 'border-gray-800/60'}`}
                        >
                          <span className={memoryProfile.nationality ? 'text-gray-200' : 'text-gray-600'}>{memoryProfile.nationality || 'Select country'}</span>
                          <ChevronDown size={12} className={`text-gray-500 transition-transform ${openDropdown === 'nationality' ? 'rotate-180' : ''}`} />
                        </button>
                        {openDropdown === 'nationality' && (
                          <div className="mt-1 bg-[#0c0c0c] border border-gray-800/60 rounded-lg overflow-hidden shadow-xl shadow-black/40 z-50 relative">
                            <div className="sticky top-0 bg-[#0c0c0c] p-2 border-b border-gray-800/40">
                              <div className="flex items-center gap-2 bg-[#0a0a0a] border border-gray-800/50 rounded-lg px-2.5 py-1.5">
                                <Search size={11} className="text-gray-500 shrink-0" />
                                <input
                                  type="text" autoFocus
                                  value={dropdownSearch}
                                  onChange={(e) => setDropdownSearch(e.target.value)}
                                  placeholder="Search countries..."
                                  className="w-full bg-transparent text-xs text-gray-200 placeholder-gray-600 focus:outline-none"
                                />
                              </div>
                            </div>
                            <div className="max-h-[160px] overflow-y-auto custom-scrollbar">
                              {['Afghanistan', 'Albania', 'Algeria', 'Andorra', 'Angola', 'Antigua and Barbuda', 'Argentina', 'Armenia', 'Australia', 'Austria', 'Azerbaijan', 'Bahamas', 'Bahrain', 'Bangladesh', 'Barbados', 'Belarus', 'Belgium', 'Belize', 'Benin', 'Bhutan', 'Bolivia', 'Bosnia and Herzegovina', 'Botswana', 'Brazil', 'Brunei', 'Bulgaria', 'Burkina Faso', 'Burundi', 'Cabo Verde', 'Cambodia', 'Cameroon', 'Canada', 'Central African Republic', 'Chad', 'Chile', 'China', 'Colombia', 'Comoros', 'Congo', 'Costa Rica', 'Croatia', 'Cuba', 'Cyprus', 'Czech Republic', 'Denmark', 'Djibouti', 'Dominica', 'Dominican Republic', 'East Timor', 'Ecuador', 'Egypt', 'El Salvador', 'Equatorial Guinea', 'Eritrea', 'Estonia', 'Eswatini', 'Ethiopia', 'Fiji', 'Finland', 'France', 'Gabon', 'Gambia', 'Georgia', 'Germany', 'Ghana', 'Greece', 'Grenada', 'Guatemala', 'Guinea', 'Guinea-Bissau', 'Guyana', 'Haiti', 'Honduras', 'Hungary', 'Iceland', 'India', 'Indonesia', 'Iran', 'Iraq', 'Ireland', 'Israel', 'Italy', 'Ivory Coast', 'Jamaica', 'Japan', 'Jordan', 'Kazakhstan', 'Kenya', 'Kiribati', 'Kosovo', 'Kuwait', 'Kyrgyzstan', 'Laos', 'Latvia', 'Lebanon', 'Lesotho', 'Liberia', 'Libya', 'Liechtenstein', 'Lithuania', 'Luxembourg', 'Madagascar', 'Malawi', 'Malaysia', 'Maldives', 'Mali', 'Malta', 'Marshall Islands', 'Mauritania', 'Mauritius', 'Mexico', 'Micronesia', 'Moldova', 'Monaco', 'Mongolia', 'Montenegro', 'Morocco', 'Mozambique', 'Myanmar', 'Namibia', 'Nauru', 'Nepal', 'Netherlands', 'New Zealand', 'Nicaragua', 'Niger', 'Nigeria', 'North Korea', 'North Macedonia', 'Norway', 'Oman', 'Pakistan', 'Palau', 'Palestine', 'Panama', 'Papua New Guinea', 'Paraguay', 'Peru', 'Philippines', 'Poland', 'Portugal', 'Qatar', 'Romania', 'Russia', 'Rwanda', 'Saint Kitts and Nevis', 'Saint Lucia', 'Saint Vincent and the Grenadines', 'Samoa', 'San Marino', 'Sao Tome and Principe', 'Saudi Arabia', 'Senegal', 'Serbia', 'Seychelles', 'Sierra Leone', 'Singapore', 'Slovakia', 'Slovenia', 'Solomon Islands', 'Somalia', 'South Africa', 'South Korea', 'South Sudan', 'Spain', 'Sri Lanka', 'Sudan', 'Suriname', 'Sweden', 'Switzerland', 'Syria', 'Taiwan', 'Tajikistan', 'Tanzania', 'Thailand', 'Togo', 'Tonga', 'Trinidad and Tobago', 'Tunisia', 'Turkey', 'Turkmenistan', 'Tuvalu', 'Uganda', 'Ukraine', 'United Arab Emirates', 'United Kingdom', 'United States', 'Uruguay', 'Uzbekistan', 'Vanuatu', 'Vatican City', 'Venezuela', 'Vietnam', 'Yemen', 'Zambia', 'Zimbabwe']
                                .filter(c => !dropdownSearch || c.toLowerCase().includes(dropdownSearch.toLowerCase()))
                                .map(c => (
                                  <button key={c} type="button" onClick={() => { setMemoryProfile(prev => ({ ...prev, nationality: c })); setOpenDropdown(null); setDropdownSearch(''); }}
                                    className={`w-full text-left px-3 py-2 text-xs transition-colors ${memoryProfile.nationality === c ? 'bg-amber-500/15 text-amber-400' : 'text-gray-300 hover:bg-gray-800/50'}`}
                                  >{c}</button>
                                ))}
                            </div>
                          </div>
                        )}
                      </div>
                      {/* Language - Custom Dropdown */}
                      <div className="space-y-1 relative sm:col-span-2">
                        <label className="text-[10px] text-gray-500 font-medium uppercase tracking-wider flex items-center gap-1"><Languages size={9} /> Language</label>
                        <button
                          type="button"
                          onClick={() => { setOpenDropdown(openDropdown === 'language' ? null : 'language'); setDropdownSearch(''); }}
                          aria-expanded={openDropdown === 'language'}
                          className={`w-full bg-[#0a0a0a] border rounded-lg px-3 py-2 text-xs text-left flex items-center justify-between transition-all cursor-pointer ${openDropdown === 'language' ? 'border-amber-500/40 ring-1 ring-amber-500/20' : 'border-gray-800/60'}`}
                        >
                          <span className={memoryProfile.language ? 'text-gray-200' : 'text-gray-600'}>{memoryProfile.language || 'Select language'}</span>
                          <ChevronDown size={12} className={`text-gray-500 transition-transform ${openDropdown === 'language' ? 'rotate-180' : ''}`} />
                        </button>
                        {openDropdown === 'language' && (
                          <div className="mt-1 bg-[#0c0c0c] border border-gray-800/60 rounded-lg overflow-hidden shadow-xl shadow-black/40 z-50 relative">
                            <div className="sticky top-0 bg-[#0c0c0c] p-2 border-b border-gray-800/40">
                              <div className="flex items-center gap-2 bg-[#0a0a0a] border border-gray-800/50 rounded-lg px-2.5 py-1.5">
                                <Search size={11} className="text-gray-500 shrink-0" />
                                <input
                                  type="text" autoFocus
                                  value={dropdownSearch}
                                  onChange={(e) => setDropdownSearch(e.target.value)}
                                  placeholder="Search languages..."
                                  className="w-full bg-transparent text-xs text-gray-200 placeholder-gray-600 focus:outline-none"
                                />
                              </div>
                            </div>
                            <div className="max-h-[160px] overflow-y-auto custom-scrollbar">
                              {['English', 'Spanish', 'French', 'German', 'Italian', 'Portuguese', 'Russian', 'Japanese', 'Korean', 'Chinese (Mandarin)', 'Chinese (Cantonese)', 'Arabic', 'Hindi', 'Bengali', 'Urdu', 'Turkish', 'Vietnamese', 'Thai', 'Indonesian', 'Malay', 'Filipino', 'Swahili', 'Dutch', 'Polish', 'Romanian', 'Greek', 'Czech', 'Swedish', 'Norwegian', 'Danish', 'Finnish', 'Hungarian', 'Hebrew', 'Persian', 'Ukrainian', 'Tamil', 'Telugu', 'Marathi', 'Gujarati', 'Kannada', 'Malayalam', 'Punjabi', 'Sinhala', 'Nepali', 'Burmese', 'Khmer', 'Lao', 'Amharic', 'Somali', 'Hausa', 'Yoruba', 'Igbo', 'Zulu', 'Afrikaans', 'Catalan', 'Basque', 'Welsh', 'Irish', 'Scottish Gaelic', 'Icelandic', 'Estonian', 'Latvian', 'Lithuanian', 'Slovak', 'Slovenian', 'Croatian', 'Serbian', 'Bosnian', 'Macedonian', 'Albanian', 'Georgian', 'Armenian', 'Azerbaijani', 'Kazakh', 'Uzbek', 'Mongolian', 'Tibetan', 'Pashto', 'Kurdish', 'Maltese', 'Luxembourgish', 'Latin', 'Esperanto']
                                .filter(l => !dropdownSearch || l.toLowerCase().includes(dropdownSearch.toLowerCase()))
                                .map(l => (
                                  <button key={l} type="button" onClick={() => { setMemoryProfile(prev => ({ ...prev, language: l })); setOpenDropdown(null); setDropdownSearch(''); }}
                                    className={`w-full text-left px-3 py-2 text-xs transition-colors ${memoryProfile.language === l ? 'bg-amber-500/15 text-amber-400' : 'text-gray-300 hover:bg-gray-800/50'}`}
                                  >{l}</button>
                                ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Professional Section */}
                  <div className="p-4 rounded-xl bg-[#111] border border-gray-800/40">
                    <div className="flex items-center gap-2 mb-4">
                      <div className="w-6 h-6 rounded-lg bg-purple-500/10 flex items-center justify-center">
                        <Briefcase size={13} className="text-purple-400" />
                      </div>
                      <span className="text-[11px] font-semibold text-gray-300 uppercase tracking-widest">Professional</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {/* Profession */}
                      <div className="space-y-1">
                        <label className="text-[10px] text-gray-500 font-medium uppercase tracking-wider">Profession</label>
                        <input
                          type="text"
                          value={memoryProfile.profession}
                          onChange={(e) => setMemoryProfile(prev => ({ ...prev, profession: e.target.value }))}
                          placeholder="e.g. Software Engineer"
                          className="w-full bg-[#0a0a0a] border border-gray-800/60 rounded-lg px-3 py-2 text-xs text-gray-200 placeholder-gray-600 focus:border-purple-500/40 focus:ring-1 focus:ring-purple-500/20 focus:outline-none transition-all"
                        />
                      </div>
                      {/* Workplace */}
                      <div className="space-y-1">
                        <label className="text-[10px] text-gray-500 font-medium uppercase tracking-wider">Workplace</label>
                        <input
                          type="text"
                          value={memoryProfile.workplace}
                          onChange={(e) => setMemoryProfile(prev => ({ ...prev, workplace: e.target.value }))}
                          placeholder="Company or organization"
                          className="w-full bg-[#0a0a0a] border border-gray-800/60 rounded-lg px-3 py-2 text-xs text-gray-200 placeholder-gray-600 focus:border-purple-500/40 focus:ring-1 focus:ring-purple-500/20 focus:outline-none transition-all"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Interests & Hobbies Section */}
                  <div className="p-4 rounded-xl bg-[#111] border border-gray-800/40">
                    <div className="flex items-center gap-2 mb-4">
                      <div className="w-6 h-6 rounded-lg bg-cyan-500/10 flex items-center justify-center">
                        <Heart size={13} className="text-cyan-400" />
                      </div>
                      <span className="text-[11px] font-semibold text-gray-300 uppercase tracking-widest">Interests & Hobbies</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {/* Interests */}
                      <div className="space-y-1">
                        <label className="text-[10px] text-gray-500 font-medium uppercase tracking-wider flex items-center gap-1"><Heart size={9} /> Interests</label>
                        <input
                          type="text"
                          value={memoryProfile.interests}
                          onChange={(e) => setMemoryProfile(prev => ({ ...prev, interests: e.target.value }))}
                          placeholder="e.g. AI, Music, Travel"
                          className="w-full bg-[#0a0a0a] border border-gray-800/60 rounded-lg px-3 py-2 text-xs text-gray-200 placeholder-gray-600 focus:border-cyan-500/40 focus:ring-1 focus:ring-cyan-500/20 focus:outline-none transition-all"
                        />
                      </div>
                      {/* Hobbies */}
                      <div className="space-y-1">
                        <label className="text-[10px] text-gray-500 font-medium uppercase tracking-wider flex items-center gap-1"><Gamepad2 size={9} /> Hobbies</label>
                        <input
                          type="text"
                          value={memoryProfile.hobbies}
                          onChange={(e) => setMemoryProfile(prev => ({ ...prev, hobbies: e.target.value }))}
                          placeholder="e.g. Reading, Gaming, Cooking"
                          className="w-full bg-[#0a0a0a] border border-gray-800/60 rounded-lg px-3 py-2 text-xs text-gray-200 placeholder-gray-600 focus:border-cyan-500/40 focus:ring-1 focus:ring-cyan-500/20 focus:outline-none transition-all"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Save / Delete Actions */}
                  <div className="flex items-center gap-2 px-1">
                    <button
                      onClick={saveMemoryProfile}
                      disabled={memorySaving}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium bg-gradient-to-r from-amber-500/20 to-amber-600/10 text-amber-400 border border-amber-500/30 hover:from-amber-500/30 hover:to-amber-600/20 hover:shadow-[0_0_12px_rgba(245,158,11,0.1)] transition-all disabled:opacity-50"
                    >
                      {memorySaving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
                      Save Profile
                    </button>
                    {memoryProfileSaved && (
                      <span className="text-[10px] text-emerald-400/70 flex items-center gap-1"><Check size={10} /> Auto-saved</span>
                    )}
                    <button
                      onClick={deleteMemoryProfile}
                      disabled={memorySaving}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium text-red-400/80 hover:text-red-400 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 transition-all ml-auto disabled:opacity-50"
                    >
                      <Trash2 size={13} />
                      Reset All
                    </button>
                  </div>
                </div>
              )}

              {/* Agent Memory Tab */}
              {memoryTab === 'agent' && (
                <div className="space-y-3">
                  {/* Enable/Disable Toggle */}
                  <div className="flex items-center justify-between p-3 rounded-xl bg-[#111] border border-gray-800/50">
                    <div className="flex items-center gap-2">
                      <Brain size={14} className="text-amber-400" />
                      <span className="text-xs font-medium text-gray-300">Agent Memory</span>
                      <span className="text-[9px] text-gray-600">({agentMemories.length} memories)</span>
                    </div>
                    <button
                      onClick={() => toggleMemoryEnabled(!memoryEnabled)}
                      className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all ${memoryEnabled ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30' : 'bg-gray-800/50 text-gray-500 border border-gray-700/30'}`}
                    >
                      {memoryEnabled ? <ToggleRight size={14} /> : <ToggleLeft size={14} />}
                      {memoryEnabled ? 'Enabled' : 'Disabled'}
                    </button>
                  </div>

                  {/* Memories List */}
                  <div className="rounded-xl bg-[#111] border border-gray-800/50 max-h-[220px] overflow-y-auto custom-scrollbar">
                    {agentMemories.length > 0 ? (
                      <div className="p-2 space-y-1">
                        {agentMemories.slice().reverse().map((mem, i) => (
                          <div key={mem.id || i} className="flex items-start gap-2 p-2 rounded-lg hover:bg-gray-800/30 transition-colors group">
                            <div className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${mem.type === 'user_fact' ? 'bg-cyan-500' :
                              mem.type === 'user_preference' ? 'bg-purple-500' :
                                mem.type === 'correction' ? 'bg-orange-500' :
                                  mem.type === 'emotional_cue' ? 'bg-pink-500' :
                                    'bg-gray-500'
                              }`} />
                            <div className="flex-1 min-w-0">
                              <p className="text-[11px] text-gray-300 leading-relaxed break-words">{mem.content}</p>
                              <div className="flex items-center gap-2 mt-1">
                                <span className="text-[9px] text-gray-600 uppercase tracking-wider">{mem.type?.replace(/_/g, ' ')}</span>
                                {mem.createdAt && (
                                  <span className="text-[9px] text-gray-700">{new Date(mem.createdAt).toLocaleDateString()}</span>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8">
                        <Brain size={24} className="mx-auto text-gray-700 mb-2" />
                        <p className="text-xs text-gray-600">No memories yet</p>
                        <p className="text-[10px] text-gray-700 mt-1">Chat with the agent to build memory</p>
                      </div>
                    )}
                  </div>

                  {/* Clear Memories */}
                  {agentMemories.length > 0 && (
                    <div className="flex justify-end">
                      <button
                        onClick={clearAgentMemories}
                        disabled={memorySaving}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-medium text-red-400/70 hover:text-red-400 hover:bg-red-500/10 transition-all disabled:opacity-50"
                      >
                        <Trash2 size={11} />
                        Clear All Memories
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Universal Input Bar - Gaming Style */}
      <div className="chat-composer-surface flex-shrink-0 relative z-40 px-3 py-2 border-t border-cyan-500/20 bg-[#03060a]/95 backdrop-blur-md flex items-end gap-3">
        <input
          type="file"
          ref={fileInputRef}
          onChange={onFileChange}
          accept="image/*,video/*,.pdf,.doc,.docx,.js,.ts,.py,.html,.css,.json,.txt,.md,.csv,.xml,.yaml,.yml"
          className="hidden"
        />

        {/* Search Mode Dropdown */}
        <div className="relative" ref={providerDropdownRef}>
          <button
            onClick={() => setShowProviderDropdown(!showProviderDropdown)}
            className="mode-selector-trigger flex items-center gap-2 px-3 py-2.5 bg-[#151515] border border-gray-800 rounded-lg transition-all duration-300 text-sm"
            title="Select mode"
            data-tone={selectedMode.tone}
            aria-expanded={showProviderDropdown}
          >
            <span className="mode-selector-icon flex items-center justify-center">
              <SelectedModeIcon size={15} strokeWidth={1.8} />
            </span>
            <span className="mode-selector-label hidden sm:inline text-xs max-w-[80px] truncate">
              {selectedMode.label}
            </span>
            <ChevronDown size={14} className={`text-gray-500 transition-transform ${showProviderDropdown ? 'rotate-180' : ''}`} />
          </button>

          {/* Mode Dropdown Menu */}
          {showProviderDropdown && (
            <div className="mode-selector-menu absolute bottom-full left-0 mb-2 w-56 bg-[#111] border border-gray-800/80 rounded-xl overflow-hidden z-50 animate-in fade-in slide-in-from-bottom-2 duration-200">
              <div className="mode-selector-heading p-2 border-b border-gray-800/50">
                <span className="text-[10px] text-gray-500 px-2">Select Mode</span>
              </div>
              <div className="p-1">
                {MODE_OPTIONS.map((mode) => (
                  <button
                    key={mode.id}
                    onClick={() => {
                      onUpdateSettings({ ...agentSettings, activeTool: mode.id as NeuralTool });
                      setShowProviderDropdown(false);
                    }}
                    className={`mode-selector-option w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all duration-200 ${agentSettings.activeTool === mode.id ? 'is-selected' : ''}`}
                    data-tone={mode.tone}
                  >
                    <mode.Icon size={15} strokeWidth={1.8} className="mode-selector-icon flex-shrink-0" />
                    <div className="text-left">
                      <div className="mode-selector-label text-xs font-medium">{mode.label}</div>
                      <div className="mode-selector-description text-[10px]">{mode.desc}</div>
                    </div>
                    {agentSettings.activeTool === mode.id && (
                      <Check size={14} className="mode-selector-active-check ml-auto" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* typer / input field container */}
        <div className="flex-1 min-w-0 relative group">
          <textarea
            ref={inputRef}
            value={inputText}
            onChange={(e) => {
              setInputText(e.target.value);
              // Auto-resize: set height smoothly without causing layout shifts
              requestAnimationFrame(() => {
                if (inputRef.current) {
                  inputRef.current.style.height = '38px';
                  const scrollHeight = inputRef.current.scrollHeight;
                  inputRef.current.style.height = Math.min(scrollHeight, 240) + 'px';
                }
              });
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            rows={1}
            className={`w-full border border-cyan-500/30 focus-within:border-cyan-400/80 focus-within:shadow-[0_0_20px_rgba(0,240,255,0.2)] bg-[#060d16]/90 rounded-xl px-4 py-2 pr-12 text-gray-200 placeholder:text-gray-600 text-sm focus:outline-none focus:border-cyan-400/80 focus:shadow-[0_0_20px_rgba(0,240,255,0.2)] transition-all duration-300 resize-none overflow-y-auto custom-scrollbar ${isRecordingSTT ? 'border-red-500/50 shadow-[0_0_15px_rgba(239,68,68,0.2)]' : ''}`}
            style={{ minHeight: '38px', maxHeight: '240px', height: '38px' }}
            placeholder={
              isRecordingSTT ? "Listening..." :
                isThinking ? "AI is generating..." :
                  agentSettings.workspaceMode === 'PORTAL' ? "Enter URL or ask to browse..." :
                    agentSettings.workspaceMode === 'CANVAS' ? "Describe what to create..." :
                      "Type a message... (Shift+Enter for new line)"
            }
            disabled={isThinking}
          />

          {/* Send or Stop Button Inside Input */}
          {isThinking ? (
            <button
              onClick={onStopGeneration}
              className="absolute right-3 bottom-3 text-red-500 hover:text-red-400 hover:drop-shadow-[0_0_8px_rgba(239,68,68,0.5)] transition-all duration-300 p-1"
              title="Stop generation (Ctrl+Shift+S)"
            >
              <Square size={18} />
            </button>
          ) : (
            <button
              onClick={handleSend}
              disabled={!inputText.trim()}
              className="absolute right-3 bottom-3 rounded-md text-cyan-400 hover:text-emerald-300 hover:bg-cyan-500/10 hover:drop-shadow-[0_0_8px_rgba(0,240,255,0.55)] disabled:text-gray-700 transition-all duration-300 p-1"
              title="Send message (Ctrl+Enter)"
            >
              <Send size={18} className={!inputText.trim() ? "" : "glow-green"} />
            </button>
          )}

          {isRecordingSTT && (
            <div className="absolute right-12 bottom-3 flex items-center gap-2">
              <span className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse"></span>
            </div>
          )}
        </div>


      </div>

      {/* Voice Call Modal */}
      <VoiceCallModal
        isOpen={showVoiceCall}
        onClose={() => setShowVoiceCall(false)}
        agentId={agentSettings.agentId}
        agentName={agentSettings.agentName || 'AI Assistant'}
        onSaveTranscript={(callTranscript) => {
          // Inject voice call transcript as a summary message into chat
          if (callTranscript.length > 0) {
            const summary = callTranscript.map(t => `**${t.role === 'user' ? 'You' : agentSettings.agentName || 'Agent'}:** ${t.text}`).join('\n\n');
            onSend(`📞 Voice call transcript:\n\n${summary}`);
          }
        }}
      />

      {/* Image Lightbox Modal */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="relative max-w-4xl max-h-[90vh] mx-4"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close button */}
            <button
              onClick={() => setLightboxImage(null)}
              className="absolute -top-12 right-0 p-2 text-white/70 hover:text-white transition-colors"
              title="Close"
            >
              <X size={28} />
            </button>

            {/* Image */}
            <img
              src={lightboxImage}
              alt="Full size"
              className="max-w-full max-h-[80vh] rounded-xl shadow-2xl border border-white/10"
            />

            {/* Action buttons */}
            <div className="absolute -bottom-16 left-1/2 -translate-x-1/2 flex items-center gap-4">
              {/* Share button */}
              <button
                onClick={() => handleShareImage(lightboxImage)}
                className="flex items-center gap-2 px-5 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-full transition-all border border-white/20 hover:border-white/40"
                title="Share"
              >
                <Share2 size={18} />
                <span className="text-sm font-medium">Share</span>
              </button>

              {/* Download button */}
              <button
                onClick={() => handleDownloadImage(lightboxImage)}
                className="flex items-center gap-2 px-5 py-2.5 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-400 rounded-full transition-all border border-cyan-500/30 hover:border-cyan-500/50"
                title="Download"
              >
                <Download size={18} />
                <span className="text-sm font-medium">Download</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};

export default ChatBox;

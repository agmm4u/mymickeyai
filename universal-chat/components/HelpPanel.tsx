import React, { useState, useRef } from 'react';
import {
  HelpCircle,
  Bug,
  Smartphone,
  Headphones,
  Wrench,
  FlaskConical,
  Gift,
  X,
  Send,
  Image,
  Loader2,
  Check,
  ExternalLink,
  ChevronLeft,
  Activity,
  Zap,
} from 'lucide-react';

interface HelpPanelProps {
  isOpen: boolean;
  onClose: () => void;
  userEmail?: string;
  userId?: string;
}

const HelpPanel: React.FC<HelpPanelProps> = ({ isOpen, onClose, userEmail, userId }) => {
  const [showBugReport, setShowBugReport] = useState(false);
  const [bugDescription, setBugDescription] = useState('');
  const [bugImages, setBugImages] = useState<File[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const menuItems = [
    {
      id: 'bug',
      icon: Bug,
      label: 'Report Bug',
      description: 'Found an issue? Let us know',
      color: 'red',
      action: () => setShowBugReport(true)
    },
    {
      id: 'apps',
      icon: Smartphone,
      label: 'Download Apps',
      description: 'Get My Mickey AI on your devices',
      color: 'cyan',
      href: 'https://mymickey.ai/apps'
    },
    {
      id: 'support',
      icon: Headphones,
      label: 'Live Support',
      description: 'Chat with our support team',
      color: 'green',
      href: 'https://mymickey.ai/support/live-support'
    },
    {
      id: 'tools',
      icon: Wrench,
      label: 'AI Tools',
      description: 'Explore our AI tools',
      color: 'purple',
      href: 'https://mymickey.ai/tools'
    },
    {
      id: 'lab',
      icon: FlaskConical,
      label: 'AI Lab',
      description: 'Experimental features',
      color: 'amber',
      href: 'https://mymickey.ai/lab'
    },
    {
      id: 'rewards',
      icon: Gift,
      label: 'Rewards',
      description: 'Earn rewards & benefits',
      color: 'pink',
      href: 'https://mymickey.ai/rewards'
    }
  ];

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      const newImages = Array.from(files).slice(0, 5 - bugImages.length); // Max 5 images
      setBugImages([...bugImages, ...newImages]);
    }
  };

  const removeImage = (index: number) => {
    setBugImages(bugImages.filter((_, i) => i !== index));
  };

  const handleSubmitBug = async () => {
    if (!bugDescription.trim()) {
      setSubmitError('Please describe the bug');
      return;
    }

    setIsSubmitting(true);
    setSubmitError('');

    try {
      const formData = new FormData();
      formData.append('description', bugDescription);
      formData.append('userEmail', userEmail || 'anonymous');
      formData.append('userId', userId || 'anonymous');
      formData.append('userAgent', navigator.userAgent);
      formData.append('url', window.location.href);
      formData.append('timestamp', new Date().toISOString());

      bugImages.forEach((image, index) => {
        formData.append(`image_${index}`, image);
      });

      const response = await fetch('/api/support/bug-report', {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        throw new Error('Failed to submit bug report');
      }

      setSubmitSuccess(true);
      setBugDescription('');
      setBugImages([]);

      setTimeout(() => {
        setSubmitSuccess(false);
        setShowBugReport(false);
      }, 2000);
    } catch (error) {
      setSubmitError('Failed to submit. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getColorClasses = (color: string) => {
    const colors: Record<
      string,
      { bg: string; border: string; text: string; hover: string; corner: string; glow: string }
    > = {
      red: {
        bg: 'bg-[#140507] border-red-500/35',
        border: 'border-slate-800/90',
        text: 'text-red-400',
        corner: 'border-red-400/70',
        glow: 'shadow-[inset_0_1px_0_rgba(148,163,184,0.05)]',
        hover: 'hover:border-red-500/50 hover:bg-[#140507] hover:shadow-[0_0_14px_rgba(239,68,68,0.12)]',
      },
      cyan: {
        bg: 'bg-[#031018] border-[#00f0ff]/35',
        border: 'border-slate-800/90',
        text: 'text-[#00f0ff]',
        corner: 'border-[#00f0ff]/70',
        glow: 'shadow-[inset_0_1px_0_rgba(148,163,184,0.05)]',
        hover: 'hover:border-[#00f0ff]/50 hover:bg-[#031018] hover:shadow-[0_0_14px_rgba(0,240,255,0.12)]',
      },
      green: {
        bg: 'bg-[#03120c] border-[#00ff88]/35',
        border: 'border-slate-800/90',
        text: 'text-[#00ff88]',
        corner: 'border-[#00ff88]/70',
        glow: 'shadow-[inset_0_1px_0_rgba(148,163,184,0.05)]',
        hover: 'hover:border-[#00ff88]/50 hover:bg-[#03120c] hover:shadow-[0_0_14px_rgba(0,255,136,0.12)]',
      },
      purple: {
        bg: 'bg-[#0c0614] border-violet-400/35',
        border: 'border-slate-800/90',
        text: 'text-violet-300',
        corner: 'border-violet-400/70',
        glow: 'shadow-[inset_0_1px_0_rgba(148,163,184,0.05)]',
        hover: 'hover:border-violet-400/50 hover:bg-[#0c0614] hover:shadow-[0_0_14px_rgba(168,85,247,0.14)]',
      },
      amber: {
        bg: 'bg-[#120c02] border-[#ffaa00]/35',
        border: 'border-slate-800/90',
        text: 'text-[#ffaa00]',
        corner: 'border-[#ffaa00]/70',
        glow: 'shadow-[inset_0_1px_0_rgba(148,163,184,0.05)]',
        hover: 'hover:border-[#ffaa00]/50 hover:bg-[#120c02] hover:shadow-[0_0_14px_rgba(255,170,0,0.12)]',
      },
      pink: {
        bg: 'bg-[#140614] border-fuchsia-400/35',
        border: 'border-slate-800/90',
        text: 'text-fuchsia-300',
        corner: 'border-fuchsia-400/70',
        glow: 'shadow-[inset_0_1px_0_rgba(148,163,184,0.05)]',
        hover: 'hover:border-fuchsia-400/50 hover:bg-[#140614] hover:shadow-[0_0_14px_rgba(232,121,249,0.14)]',
      },
    };
    return colors[color] || colors.cyan;
  };

  return (
    <aside
      className={`workspace-panel workspace-panel--right absolute top-0 right-0 h-full w-[85%] sm:w-72 md:w-80 bg-[#020408] border-l border-slate-800/85 transition-transform duration-500 ease-out z-[55] flex flex-col font-mono text-[#e2e8f0] overflow-hidden shadow-[-20px_0_60px_rgba(0,0,0,0.75)] ${
        isOpen ? 'translate-x-0' : 'translate-x-full'
      }`}
    >
      {/* Inline Keyframes for Cyberpunk Scanline & Equalizer */}
      <style>{`
        @keyframes helpPanelScanline {
          0% { transform: translateY(-100%); }
          100% { transform: translateY(100vh); }
        }
        @keyframes helpPanelEq {
          0%, 100% { transform: scaleY(0.3); opacity: 0.6; }
          50% { transform: scaleY(1); opacity: 1; }
        }
        @media (prefers-reduced-motion: reduce) {
          .hp-motion { animation: none !important; transition: none !important; }
        }
      `}</style>

      {/* Deep Grid & Scanline Overlay */}
      <div
        className="absolute inset-0 pointer-events-none opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(rgba(0,240,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(0,240,255,0.035) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.03]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, #00f0ff 0px, #00f0ff 1px, transparent 1px, transparent 4px)',
        }}
        aria-hidden="true"
      />
      <div
        className="hp-motion absolute left-0 right-0 h-20 pointer-events-none opacity-[0.04] bg-gradient-to-b from-transparent via-[#00f0ff] to-transparent"
        style={{ animation: 'helpPanelScanline 9s linear infinite' }}
        aria-hidden="true"
      />

      {/* TOP HEADER BAR */}
      <div className="relative z-10 flex items-center justify-between px-4 py-3.5 border-b border-slate-800/85 bg-[#03060b]">
        <div className="flex items-center gap-3 min-w-0">
          {showBugReport ? (
            <button
              onClick={() => setShowBugReport(false)}
              className="p-1.5 rounded-lg bg-[#04080f] border border-slate-800/90 hover:border-[#00f0ff]/50 text-[#64748b] hover:text-[#00f0ff] transition-all"
              aria-label="Back to Help Center"
            >
              <ChevronLeft size={16} />
            </button>
          ) : (
            <div className="relative p-2 rounded-lg bg-[#0c0614] border border-violet-400/40 shadow-[inset_0_0_12px_rgba(168,85,247,0.12)] flex-shrink-0">
              <HelpCircle size={16} className="text-violet-300 animate-pulse" />
              <span className="absolute -top-0.5 -left-0.5 w-1.5 h-1.5 border-t border-l border-[#00f0ff]/80" />
              <span className="absolute -bottom-0.5 -right-0.5 w-1.5 h-1.5 border-b border-r border-violet-400/80" />
            </div>
          )}
          <div className="min-w-0">
            <h2 className="text-[#e2e8f0] font-bold uppercase tracking-[0.2em] text-xs sm:text-sm truncate">
              {showBugReport ? 'REPORT_BUG' : 'HELP_CENTER'}
            </h2>
            <p className="text-[8px] text-[#64748b] uppercase tracking-[0.22em] mt-0.5">
              SUPPORT: <span className="text-[#00ff88]">ONLINE</span> // v2.4.9
            </p>
          </div>
        </div>
        <button
          onClick={onClose}
          aria-label="Close help panel"
          className="p-1.5 rounded-full bg-[#04080f] border border-slate-800/90 text-[#64748b] hover:text-red-400 hover:border-red-500/50 transition-all flex-shrink-0"
        >
          <X size={16} />
        </button>
      </div>

      {/* CONTENT */}
      <div className="relative z-10 flex-grow overflow-y-auto custom-scrollbar p-4">
        {showBugReport ? (
          /* Bug Report Form */
          <div className="space-y-4">
            {submitSuccess ? (
              <div className="relative flex flex-col items-center justify-center py-10 px-4 rounded-xl bg-[#04080f] border border-[#00ff88]/35 space-y-3">
                <span className="absolute top-0 left-0 w-2 h-2 border-t border-l border-[#00ff88]/70" />
                <span className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-[#00ff88]/70" />
                <div className="w-16 h-16 rounded-full bg-[#03120c] border border-[#00ff88]/40 flex items-center justify-center">
                  <Check size={32} className="text-[#00ff88]" />
                </div>
                <p className="text-[#00ff88] font-bold text-xs tracking-[0.18em] uppercase">
                  Bug Report Submitted!
                </p>
                <p className="text-[#64748b] text-[10px] text-center tracking-wider">
                  Thank you for helping us improve
                </p>
              </div>
            ) : (
              <>
                {/* Description */}
                <div className="space-y-2">
                  <label className="text-[9px] text-[#00f0ff] font-bold uppercase tracking-[0.2em]">
                    | Describe the issue
                  </label>
                  <textarea
                    value={bugDescription}
                    onChange={(e) => setBugDescription(e.target.value)}
                    placeholder="What went wrong? Please be as detailed as possible..."
                    className="w-full h-32 bg-[#03060c] border border-slate-800/90 rounded-lg px-3 py-2.5 text-xs text-[#e2e8f0] placeholder-[#475569] focus:border-red-500/55 focus:ring-1 focus:ring-red-500/20 focus:outline-none transition-all resize-none"
                  />
                </div>

                {/* Image Upload */}
                <div className="space-y-2">
                  <label className="text-[9px] text-[#00f0ff] font-bold uppercase tracking-[0.2em]">
                    | Screenshots (optional)
                  </label>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleImageUpload}
                    accept="image/*"
                    multiple
                    className="hidden"
                  />

                  {bugImages.length < 5 && (
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full py-3 border border-dashed border-slate-700/80 bg-[#03060c] rounded-lg flex items-center justify-center gap-2 text-[#64748b] hover:text-[#e2e8f0] hover:border-[#00f0ff]/45 hover:bg-[#031018] transition-all"
                    >
                      <Image size={15} />
                      <span className="text-[11px] uppercase tracking-wider">Add Screenshots</span>
                    </button>
                  )}

                  {/* Image Previews */}
                  {bugImages.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {bugImages.map((image, index) => (
                        <div key={index} className="relative group">
                          <img
                            src={URL.createObjectURL(image)}
                            alt={`Screenshot ${index + 1}`}
                            className="w-16 h-16 object-cover rounded-lg border border-slate-700/80"
                          />
                          <button
                            onClick={() => removeImage(index)}
                            className="absolute -top-1 -right-1 w-5 h-5 bg-[#140507] border border-red-500/60 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <X size={10} className="text-red-400" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  <p className="text-[9px] text-[#64748b] tracking-widest">{bugImages.length}/5 IMAGES</p>
                </div>

                {/* User Info Note */}
                <div className="p-3 bg-[#04080f] rounded-lg border border-slate-800/85">
                  <p className="text-[10px] text-[#64748b] leading-relaxed">
                    Your account details and device info will be included to help us investigate.
                  </p>
                </div>

                {/* Error Message */}
                {submitError && (
                  <p className="text-[11px] text-red-400 text-center tracking-wide">{submitError}</p>
                )}

                {/* Submit Button */}
                <button
                  onClick={handleSubmitBug}
                  disabled={isSubmitting || !bugDescription.trim()}
                  className="w-full py-3 bg-[#140507] hover:bg-[#1f070a] text-red-400 border border-red-500/45 rounded-lg font-bold text-xs uppercase tracking-[0.2em] flex items-center justify-center gap-2 hover:border-red-400/70 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 size={15} className="animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      <Send size={15} />
                      Submit Bug Report
                    </>
                  )}
                </button>
              </>
            )}
          </div>
        ) : (
          /* Menu Items */
          <div className="space-y-3">
            {menuItems.map((item) => {
              const colors = getColorClasses(item.color);
              const Icon = item.icon;

              if (item.href) {
                return (
                  <a
                    key={item.id}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`relative flex items-center gap-3.5 p-3.5 rounded-xl bg-[#04080f] border ${colors.border} ${colors.glow} ${colors.hover} transition-all group overflow-hidden`}
                  >
                    <span
                      className="hp-motion pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 skew-x-[-20deg] bg-gradient-to-r from-transparent via-cyan-400/10 to-transparent -translate-x-full group-hover:translate-x-[400%] transition-transform duration-700 ease-out"
                      aria-hidden="true"
                    />
                    <span className={`absolute top-0 left-0 w-1.5 h-1.5 border-t border-l pointer-events-none ${colors.corner}`} />
                    <span className={`absolute bottom-0 right-0 w-1.5 h-1.5 border-b border-r pointer-events-none ${colors.corner}`} />
                    <div className={`w-9 h-9 rounded-lg border ${colors.bg} flex items-center justify-center flex-shrink-0`}>
                      <Icon size={18} className={colors.text} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-[#e2e8f0] tracking-wider uppercase truncate">
                          {item.label}
                        </span>
                        <ExternalLink size={11} className="text-[#64748b] group-hover:text-[#00f0ff] transition-colors flex-shrink-0" />
                      </div>
                      <p className="text-[10px] text-[#64748b] mt-0.5 truncate">{item.description}</p>
                    </div>
                  </a>
                );
              }

              return (
                <button
                  key={item.id}
                  onClick={item.action}
                  className={`relative w-full flex items-center gap-3.5 p-3.5 rounded-xl bg-[#04080f] border ${colors.border} ${colors.glow} ${colors.hover} transition-all group text-left overflow-hidden`}
                >
                  <span
                    className="hp-motion pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 skew-x-[-20deg] bg-gradient-to-r from-transparent via-cyan-400/10 to-transparent -translate-x-full group-hover:translate-x-[400%] transition-transform duration-700 ease-out"
                    aria-hidden="true"
                  />
                  <span className={`absolute top-0 left-0 w-1.5 h-1.5 border-t border-l pointer-events-none ${colors.corner}`} />
                  <span className={`absolute bottom-0 right-0 w-1.5 h-1.5 border-b border-r pointer-events-none ${colors.corner}`} />
                  <div className={`w-9 h-9 rounded-lg border ${colors.bg} flex items-center justify-center flex-shrink-0`}>
                    <Icon size={18} className={colors.text} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-xs font-bold text-[#e2e8f0] tracking-wider uppercase block truncate">
                      {item.label}
                    </span>
                    <p className="text-[10px] text-[#64748b] mt-0.5 truncate">{item.description}</p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* BOTTOM STATUS FOOTER BAR */}
      <div className="relative z-10 px-4 py-3 border-t border-slate-800/85 bg-[#020408] space-y-2">
        <p className="text-[10px] text-[#64748b] text-center tracking-wider">
          Need help?{' '}
          <a href="mailto:support@mymickey.ai" className="text-[#00f0ff]/85 hover:text-[#00ff88] transition-colors">
            support@mymickey.ai
          </a>
        </p>
        <div className="flex items-center justify-between pt-1.5 border-t border-slate-800/75">
          <div className="flex items-center gap-1.5 text-[8px] text-[#64748b] uppercase tracking-[0.2em]">
            <span
              className="hp-motion w-1.5 h-1.5 rounded-full bg-[#00ff88] shadow-[0_0_6px_#00ff88] animate-pulse"
              aria-hidden="true"
            />
            <Activity size={11} className="hp-motion text-[#00ff88] animate-pulse" />
            <span className="hp-motion text-[#00ff88]/85">SYS: STABLE</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex gap-[3px] items-end h-3">
              {[0.5, 0.9, 0.6, 1, 0.45, 0.8].map((peak, i) => (
                <span
                  key={i}
                  className="hp-motion w-[2px] rounded-sm bg-gradient-to-t from-cyan-600 to-[#00ff88]"
                  style={{
                    height: `${Math.round(peak * 10)}px`,
                    animation: `helpPanelEq ${0.85 + (i % 3) * 0.2}s ease-in-out infinite`,
                    animationDelay: `${i * 80}ms`,
                  }}
                />
              ))}
            </div>
            <Zap size={11} className="text-[#00f0ff]/80" />
          </div>
        </div>
      </div>
    </aside>
  );
};

export default HelpPanel;
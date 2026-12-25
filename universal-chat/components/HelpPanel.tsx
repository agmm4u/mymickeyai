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
        bg: 'bg-red-500/10 border-red-400/35',
        border: 'border-red-500/35',
        text: 'text-red-300',
        corner: 'border-red-400',
        glow: 'shadow-[inset_0_0_20px_rgba(239,68,68,0.06)]',
        hover: 'hover:border-red-400/75 hover:bg-red-500/10 hover:shadow-[0_0_18px_rgba(239,68,68,0.18)]',
      },
      cyan: {
        bg: 'bg-cyan-500/10 border-cyan-400/35',
        border: 'border-cyan-500/35',
        text: 'text-cyan-300',
        corner: 'border-cyan-400',
        glow: 'shadow-[inset_0_0_20px_rgba(0,240,255,0.06)]',
        hover: 'hover:border-cyan-400/75 hover:bg-cyan-500/10 hover:shadow-[0_0_18px_rgba(0,240,255,0.18)]',
      },
      green: {
        bg: 'bg-emerald-500/10 border-emerald-400/35',
        border: 'border-emerald-500/35',
        text: 'text-emerald-300',
        corner: 'border-emerald-400',
        glow: 'shadow-[inset_0_0_20px_rgba(0,255,136,0.06)]',
        hover: 'hover:border-emerald-400/75 hover:bg-emerald-500/10 hover:shadow-[0_0_18px_rgba(0,255,136,0.18)]',
      },
      purple: {
        bg: 'bg-violet-500/10 border-violet-400/35',
        border: 'border-violet-500/35',
        text: 'text-violet-300',
        corner: 'border-violet-400',
        glow: 'shadow-[inset_0_0_20px_rgba(168,85,247,0.07)]',
        hover: 'hover:border-violet-400/75 hover:bg-violet-500/10 hover:shadow-[0_0_18px_rgba(168,85,247,0.2)]',
      },
      amber: {
        bg: 'bg-amber-500/10 border-amber-400/35',
        border: 'border-amber-500/35',
        text: 'text-amber-300',
        corner: 'border-amber-400',
        glow: 'shadow-[inset_0_0_20px_rgba(255,170,0,0.06)]',
        hover: 'hover:border-amber-400/75 hover:bg-amber-500/10 hover:shadow-[0_0_18px_rgba(255,170,0,0.18)]',
      },
      pink: {
        bg: 'bg-fuchsia-500/10 border-fuchsia-400/35',
        border: 'border-fuchsia-500/35',
        text: 'text-fuchsia-300',
        corner: 'border-fuchsia-400',
        glow: 'shadow-[inset_0_0_20px_rgba(232,121,249,0.07)]',
        hover: 'hover:border-fuchsia-400/75 hover:bg-fuchsia-500/10 hover:shadow-[0_0_18px_rgba(232,121,249,0.2)]',
      },
    };
    return colors[color] || colors.cyan;
  };

  return (
    <aside
      className={`workspace-panel workspace-panel--right absolute top-0 right-0 h-full w-[85%] sm:w-72 md:w-80 bg-[#03060a] backdrop-blur-xl border-l border-cyan-500/35 transition-transform duration-500 ease-out z-[55] flex flex-col font-mono text-gray-100 overflow-hidden shadow-[-20px_0_80px_rgba(0,240,255,0.14)] ${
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
        className="hp-motion absolute left-0 right-0 h-20 pointer-events-none opacity-[0.07] bg-gradient-to-b from-transparent via-cyan-400 to-transparent"
        style={{ animation: 'helpPanelScanline 8s linear infinite' }}
        aria-hidden="true"
      />

      {/* TOP HEADER BAR */}
      <div className="relative z-10 flex items-center justify-between px-4 py-3.5 border-b border-cyan-500/25 bg-[#050b12]/90 backdrop-blur-md">
        <div className="flex items-center gap-3 min-w-0">
          {showBugReport ? (
            <button
              onClick={() => setShowBugReport(false)}
              className="p-1.5 rounded-lg bg-black/40 border border-cyan-500/25 hover:border-cyan-400/60 text-cyan-300/80 hover:text-cyan-200 transition-all"
              aria-label="Back to Help Center"
            >
              <ChevronLeft size={16} />
            </button>
          ) : (
            <div className="relative p-2 rounded-lg bg-violet-500/10 border border-violet-400/50 shadow-[0_0_16px_rgba(168,85,247,0.3)] flex-shrink-0">
              <HelpCircle size={16} className="text-violet-300 animate-pulse" />
              <span className="absolute -top-0.5 -left-0.5 w-1.5 h-1.5 border-t-2 border-l-2 border-cyan-300" />
              <span className="absolute -bottom-0.5 -right-0.5 w-1.5 h-1.5 border-b-2 border-r-2 border-violet-300" />
            </div>
          )}
          <div className="min-w-0">
            <h2 className="text-cyan-300 font-bold uppercase tracking-[0.2em] text-xs sm:text-sm drop-shadow-[0_0_8px_rgba(0,240,255,0.55)] truncate">
              {showBugReport ? 'REPORT_BUG' : 'HELP_CENTER'}
            </h2>
            <p className="text-[8px] text-cyan-200/55 uppercase tracking-[0.22em] mt-0.5">
              SUPPORT: <span className="text-emerald-400">ONLINE</span> // v2.4.9
            </p>
          </div>
        </div>
        <button
          onClick={onClose}
          aria-label="Close help panel"
          className="p-1.5 rounded-full bg-black/50 border border-cyan-500/30 text-cyan-300/70 hover:text-red-400 hover:border-red-500/60 hover:shadow-[0_0_14px_rgba(239,68,68,0.45)] transition-all flex-shrink-0"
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
              <div className="relative flex flex-col items-center justify-center py-10 px-4 rounded-xl bg-[#070f18]/85 border border-emerald-500/40 shadow-[inset_0_0_24px_rgba(0,255,136,0.08)] space-y-3">
                <span className="absolute top-0 left-0 w-2.5 h-2.5 border-t-2 border-l-2 border-emerald-400" />
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 border-b-2 border-r-2 border-emerald-400" />
                <div className="w-16 h-16 rounded-full bg-emerald-500/15 border border-emerald-400/50 shadow-[0_0_20px_rgba(0,255,136,0.35)] flex items-center justify-center">
                  <Check size={32} className="text-emerald-300" />
                </div>
                <p className="text-emerald-300 font-bold text-xs tracking-[0.18em] uppercase">
                  Bug Report Submitted!
                </p>
                <p className="text-cyan-200/55 text-[10px] text-center tracking-wider">
                  Thank you for helping us improve
                </p>
              </div>
            ) : (
              <>
                {/* Description */}
                <div className="space-y-2">
                  <label className="text-[9px] text-cyan-300/80 font-bold uppercase tracking-[0.2em]">
                    | Describe the issue
                  </label>
                  <textarea
                    value={bugDescription}
                    onChange={(e) => setBugDescription(e.target.value)}
                    placeholder="What went wrong? Please be as detailed as possible..."
                    className="w-full h-32 bg-[#070f18]/90 border border-cyan-500/30 rounded-lg px-3 py-2.5 text-xs text-cyan-100 placeholder-cyan-500/35 focus:border-red-400/70 focus:ring-1 focus:ring-red-400/30 focus:outline-none transition-all resize-none shadow-[inset_0_0_16px_rgba(0,240,255,0.04)]"
                  />
                </div>

                {/* Image Upload */}
                <div className="space-y-2">
                  <label className="text-[9px] text-cyan-300/80 font-bold uppercase tracking-[0.2em]">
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
                      className="w-full py-3 border border-dashed border-cyan-500/35 bg-[#070f18]/70 rounded-lg flex items-center justify-center gap-2 text-cyan-300/65 hover:text-cyan-200 hover:border-cyan-400/70 hover:bg-cyan-500/10 transition-all"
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
                            className="w-16 h-16 object-cover rounded-lg border border-cyan-500/35"
                          />
                          <button
                            onClick={() => removeImage(index)}
                            className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 border border-red-300 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-[0_0_8px_rgba(239,68,68,0.6)]"
                          >
                            <X size={10} className="text-white" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  <p className="text-[9px] text-cyan-400/55 tracking-widest">{bugImages.length}/5 IMAGES</p>
                </div>

                {/* User Info Note */}
                <div className="p-3 bg-[#070f18]/80 rounded-lg border border-cyan-500/20">
                  <p className="text-[10px] text-cyan-200/55 leading-relaxed">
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
                  className="w-full py-3 bg-gradient-to-r from-red-500/25 to-red-600/15 text-red-300 border border-red-400/50 rounded-lg font-bold text-xs uppercase tracking-[0.2em] flex items-center justify-center gap-2 hover:border-red-400 hover:shadow-[0_0_20px_rgba(239,68,68,0.35)] transition-all disabled:opacity-45 disabled:cursor-not-allowed"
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
                    className={`relative flex items-center gap-3.5 p-3.5 rounded-xl bg-[#070f18]/85 border ${colors.border} ${colors.glow} ${colors.hover} transition-all group overflow-hidden`}
                  >
                    <span
                      className="hp-motion pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 skew-x-[-20deg] bg-gradient-to-r from-transparent via-white/15 to-transparent -translate-x-full group-hover:translate-x-[400%] transition-transform duration-700 ease-out"
                      aria-hidden="true"
                    />
                    <span className={`absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 pointer-events-none ${colors.corner}`} />
                    <span className={`absolute bottom-0 right-0 w-2 h-2 border-b-2 border-r-2 pointer-events-none ${colors.corner}`} />
                    <div className={`w-9 h-9 rounded-lg border ${colors.bg} flex items-center justify-center flex-shrink-0`}>
                      <Icon size={18} className={colors.text} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-white tracking-wider uppercase truncate">
                          {item.label}
                        </span>
                        <ExternalLink size={11} className="text-cyan-400/50 group-hover:text-cyan-200 transition-colors flex-shrink-0" />
                      </div>
                      <p className="text-[10px] text-cyan-200/55 mt-0.5 truncate">{item.description}</p>
                    </div>
                  </a>
                );
              }

              return (
                <button
                  key={item.id}
                  onClick={item.action}
                  className={`relative w-full flex items-center gap-3.5 p-3.5 rounded-xl bg-[#070f18]/85 border ${colors.border} ${colors.glow} ${colors.hover} transition-all group text-left overflow-hidden`}
                >
                  <span
                    className="hp-motion pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 skew-x-[-20deg] bg-gradient-to-r from-transparent via-white/15 to-transparent -translate-x-full group-hover:translate-x-[400%] transition-transform duration-700 ease-out"
                    aria-hidden="true"
                  />
                  <span className={`absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 pointer-events-none ${colors.corner}`} />
                  <span className={`absolute bottom-0 right-0 w-2 h-2 border-b-2 border-r-2 pointer-events-none ${colors.corner}`} />
                  <div className={`w-9 h-9 rounded-lg border ${colors.bg} flex items-center justify-center flex-shrink-0`}>
                    <Icon size={18} className={colors.text} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-xs font-bold text-white tracking-wider uppercase block truncate">
                      {item.label}
                    </span>
                    <p className="text-[10px] text-cyan-200/55 mt-0.5 truncate">{item.description}</p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* BOTTOM STATUS FOOTER BAR */}
      <div className="relative z-10 px-4 py-3 border-t border-cyan-500/25 bg-[#04080e]/95 space-y-2">
        <p className="text-[10px] text-cyan-200/55 text-center tracking-wider">
          Need help?{' '}
          <a href="mailto:support@mymickey.ai" className="text-cyan-300 hover:text-emerald-300 transition-colors">
            support@mymickey.ai
          </a>
        </p>
        <div className="flex items-center justify-between pt-1 border-t border-cyan-500/15">
          <div className="flex items-center gap-1.5 text-[8px] text-cyan-300/65 uppercase tracking-[0.2em]">
            <span
              className="hp-motion w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_#00ff88] animate-pulse"
              aria-hidden="true"
            />
            <Activity size={11} className="hp-motion text-emerald-400 animate-pulse" />
            <span className="hp-motion animate-pulse text-emerald-300/90">SYS: STABLE</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex gap-[3px] items-end h-3">
              {[0.5, 0.9, 0.6, 1, 0.45, 0.8].map((peak, i) => (
                <span
                  key={i}
                  className="hp-motion w-[2px] rounded-sm bg-gradient-to-t from-cyan-500 to-emerald-300"
                  style={{
                    height: `${Math.round(peak * 10)}px`,
                    animation: `helpPanelEq ${0.85 + (i % 3) * 0.2}s ease-in-out infinite`,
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

export default HelpPanel;
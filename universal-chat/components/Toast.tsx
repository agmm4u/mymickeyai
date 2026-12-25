/**
 * Toast Notification System — Lightweight, zero-dependency
 * Uses React state + CSS animations (no zustand/framer-motion needed)
 */
import React, { useEffect, useState, useCallback } from 'react';
import { CheckCircle, AlertTriangle, XCircle, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

interface ToastItem {
    id: string;
    type: ToastType;
    title: string;
    message?: string;
    duration?: number;
}

// Global toast state — simple pub/sub pattern
let toastListeners: Array<(toasts: ToastItem[]) => void> = [];
let toasts: ToastItem[] = [];

function notify() {
    toastListeners.forEach(fn => fn([...toasts]));
}

function addToast(item: Omit<ToastItem, 'id'>) {
    const id = `t_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
    toasts = [...toasts, { ...item, id }].slice(-5);
    notify();
    // Auto-remove
    setTimeout(() => {
        toasts = toasts.filter(t => t.id !== id);
        notify();
    }, item.duration || 3500);
    return id;
}

/** Convenience functions — import and call from anywhere */
export const toast = {
    success: (title: string, message?: string) => addToast({ type: 'success', title, message }),
    error: (title: string, message?: string) => addToast({ type: 'error', title, message }),
    warning: (title: string, message?: string) => addToast({ type: 'warning', title, message }),
    info: (title: string, message?: string) => addToast({ type: 'info', title, message }),
};

const iconMap: Record<ToastType, React.ElementType> = {
    success: CheckCircle,
    error: XCircle,
    warning: AlertTriangle,
    info: Info,
};

const colorMap: Record<
    ToastType,
    {
        border: string;
        icon: string;
        bg: string;
        corner: string;
        badge: string;
        glow: string;
        label: string;
        title: string;
    }
> = {
    success: {
        border: 'border-emerald-400/50',
        icon: 'text-emerald-300',
        bg: 'from-[#061412]/95 via-[#070f18]/95 to-[#050b12]/95',
        corner: 'border-emerald-400',
        badge: 'bg-emerald-500/15 border-emerald-400/40',
        glow: 'shadow-[0_0_24px_rgba(0,255,136,0.18),inset_0_0_18px_rgba(0,255,136,0.06)]',
        label: 'SYS_OK',
        title: 'text-emerald-200',
    },
    error: {
        border: 'border-red-400/55',
        icon: 'text-red-300',
        bg: 'from-[#16070a]/95 via-[#0b0a12]/95 to-[#050b12]/95',
        corner: 'border-red-400',
        badge: 'bg-red-500/15 border-red-400/45',
        glow: 'shadow-[0_0_24px_rgba(239,68,68,0.2),inset_0_0_18px_rgba(239,68,68,0.06)]',
        label: 'ERR_ALERT',
        title: 'text-red-200',
    },
    warning: {
        border: 'border-amber-400/55',
        icon: 'text-amber-300',
        bg: 'from-[#161006]/95 via-[#0b0d14]/95 to-[#050b12]/95',
        corner: 'border-amber-400',
        badge: 'bg-amber-500/15 border-amber-400/45',
        glow: 'shadow-[0_0_24px_rgba(255,170,0,0.18),inset_0_0_18px_rgba(255,170,0,0.06)]',
        label: 'WARN_SIG',
        title: 'text-amber-200',
    },
    info: {
        border: 'border-cyan-400/55',
        icon: 'text-cyan-300',
        bg: 'from-[#06131c]/95 via-[#070f18]/95 to-[#050b12]/95',
        corner: 'border-cyan-400',
        badge: 'bg-cyan-500/15 border-cyan-400/45',
        glow: 'shadow-[0_0_24px_rgba(0,240,255,0.2),inset_0_0_18px_rgba(0,240,255,0.06)]',
        label: 'INFO_LINK',
        title: 'text-cyan-200',
    },
};

/** Mount this once at app root */
const ToastContainer: React.FC = () => {
    const [items, setItems] = useState<ToastItem[]>([]);

    useEffect(() => {
        toastListeners.push(setItems);
        return () => { toastListeners = toastListeners.filter(fn => fn !== setItems); };
    }, []);

    const dismiss = useCallback((id: string) => {
        toasts = toasts.filter(t => t.id !== id);
        notify();
    }, []);

    if (items.length === 0) return null;

    return (
        <div className="fixed top-4 right-4 z-[9999] flex flex-col gap-2.5 pointer-events-none font-mono">
            {/* Inline Keyframes for HUD Slide-In */}
            <style>{`
                @keyframes toastHudIn {
                    from { opacity: 0; transform: translateX(18px) scale(0.96); }
                    to { opacity: 1; transform: translateX(0) scale(1); }
                }
            `}</style>

            {items.map(item => {
                const Icon = iconMap[item.type];
                const colors = colorMap[item.type];
                return (
                    <div
                        key={item.id}
                        style={{ animation: 'toastHudIn 0.28s cubic-bezier(0.16, 1, 0.3, 1)' }}
                        className={`pointer-events-auto relative flex items-start gap-3 px-4 py-3 rounded-xl border ${colors.border} bg-gradient-to-r ${colors.bg} backdrop-blur-xl ${colors.glow} max-w-sm overflow-hidden`}
                    >
                        {/* Corner Brackets */}
                        <span className={`absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 pointer-events-none ${colors.corner}`} />
                        <span className={`absolute bottom-0 right-0 w-2 h-2 border-b-2 border-r-2 pointer-events-none ${colors.corner}`} />

                        {/* Faint Scanline Strip */}
                        <div
                            className="absolute inset-0 pointer-events-none opacity-[0.06]"
                            style={{
                                backgroundImage:
                                    'repeating-linear-gradient(0deg, #00f0ff 0px, #00f0ff 1px, transparent 1px, transparent 4px)',
                            }}
                            aria-hidden="true"
                        />

                        {/* Neon Icon Badge */}
                        <div className={`relative z-10 p-1.5 rounded-lg border shrink-0 mt-0.5 ${colors.badge}`}>
                            <Icon className={`w-4 h-4 ${colors.icon}`} />
                        </div>

                        {/* Text Content */}
                        <div className="relative z-10 flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                                <span className={`text-[8px] font-bold tracking-[0.2em] uppercase opacity-75 ${colors.icon}`}>
                                    {colors.label}
                                </span>
                                <span className="h-[1px] flex-1 bg-white/10" />
                            </div>
                            <p className={`text-xs font-bold tracking-wider uppercase mt-0.5 ${colors.title}`}>
                                {item.title}
                            </p>
                            {item.message && (
                                <p className="text-[11px] text-cyan-100/65 mt-0.5 leading-snug break-words">
                                    {item.message}
                                </p>
                            )}
                        </div>

                        {/* Dismiss Button */}
                        <button
                            onClick={() => dismiss(item.id)}
                            aria-label="Dismiss notification"
                            className="relative z-10 shrink-0 p-1 rounded border border-transparent text-cyan-300/50 hover:text-red-400 hover:border-red-500/40 hover:bg-red-500/10 transition-all"
                        >
                            <X className="w-3.5 h-3.5" />
                        </button>
                    </div>
                );
            })}
        </div>
    );
};

export default ToastContainer;
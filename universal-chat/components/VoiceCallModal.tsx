'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Phone,
  PhoneOff,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  X,
  Loader2,
  MessageSquare,
  Activity,
  Zap,
  Cpu,
} from 'lucide-react';
import { realtimeVoice, RealtimeVoiceConfig, RealtimeCallbacks } from '../lib/openai-realtime-voice';

interface VoiceCallModalProps {
  isOpen: boolean;
  onClose: () => void;
  agentId?: string;
  agentName?: string;
  agentAvatar?: string;
  voice?: 'alloy' | 'echo' | 'shimmer' | 'ash' | 'ballad' | 'coral' | 'sage' | 'verse';
  onSaveTranscript?: (transcript: { role: 'user' | 'agent'; text: string }[]) => void;
}

// Agent voice mapping based on gender/personality/character
const AGENT_VOICE_MAP: Record<string, 'alloy' | 'echo' | 'shimmer' | 'ash' | 'ballad' | 'coral' | 'sage' | 'verse'> = {
  'julie-girlfriend': 'shimmer',
  'drama-queen': 'coral',
  'emma-emotional': 'shimmer',
  'mrs-boss': 'sage',
  'chef-biew': 'shimmer',
  'nid-gaming': 'coral',
  'professor-astrology': 'sage',
  'einstein': 'echo',
  'comedy-king': 'verse',
  'fitness-guru': 'ballad',
  'tech-wizard': 'echo',
  'lazy-pawn': 'ash',
  'knight-logic': 'echo',
  'bishop-burger': 'sage',
  'rook-jokey': 'verse',
  'travel-buddy': 'verse',
  'ben-sega': 'echo',
  'chess-player': 'echo',
};

export const VoiceCallModal: React.FC<VoiceCallModalProps> = ({
  isOpen,
  onClose,
  agentId,
  agentName = 'AI Assistant',
  agentAvatar,
  voice = 'alloy',
  onSaveTranscript
}) => {
  const agentVoice = agentId ? (AGENT_VOICE_MAP[agentId] || voice) : voice;

  const [callState, setCallState] = useState<'idle' | 'connecting' | 'active' | 'error'>('idle');
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(true);
  const [isUserSpeaking, setIsUserSpeaking] = useState(false);
  const [isAgentSpeaking, setIsAgentSpeaking] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const [transcript, setTranscript] = useState<{ role: 'user' | 'agent'; text: string }[]>([]);
  const [currentUserText, setCurrentUserText] = useState('');
  const [currentAgentText, setCurrentAgentText] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [showTranscript, setShowTranscript] = useState(false);

  const callTimerRef = useRef<NodeJS.Timeout | null>(null);
  const transcriptRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (transcriptRef.current) {
      transcriptRef.current.scrollTop = transcriptRef.current.scrollHeight;
    }
  }, [transcript, currentUserText, currentAgentText]);

  useEffect(() => {
    if (callState === 'active') {
      callTimerRef.current = setInterval(() => {
        setCallDuration(prev => prev + 1);
      }, 1000);
    } else {
      if (callTimerRef.current) {
        clearInterval(callTimerRef.current);
        callTimerRef.current = null;
      }
    }
    return () => {
      if (callTimerRef.current) clearInterval(callTimerRef.current);
    };
  }, [callState]);

  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const startCall = useCallback(async () => {
    setCallState('connecting');
    setErrorMessage('');
    setCallDuration(0);
    setTranscript([]);
    setCurrentUserText('');
    setCurrentAgentText('');

    const callbacks: RealtimeCallbacks = {
      onConnected: () => setCallState('active'),
      onDisconnected: () => setCallState('idle'),
      onSpeechStarted: () => {
        setIsUserSpeaking(true);
        if (currentAgentText) {
          setTranscript(prev => [...prev, { role: 'agent', text: currentAgentText }]);
          setCurrentAgentText('');
        }
      },
      onSpeechStopped: () => setIsUserSpeaking(false),
      onUserTranscript: (text, isFinal) => {
        if (isFinal) {
          setTranscript(prev => [...prev, { role: 'user', text }]);
          setCurrentUserText('');
        } else {
          setCurrentUserText(text);
        }
      },
      onAgentTranscript: (text, isFinal) => {
        if (isFinal) {
          setTranscript(prev => [...prev, { role: 'agent', text }]);
          setCurrentAgentText('');
        } else {
          setCurrentAgentText(prev => prev + text);
        }
      },
      onAgentStartSpeaking: () => setIsAgentSpeaking(true),
      onAgentStopSpeaking: () => setIsAgentSpeaking(false),
      onError: (error) => {
        console.error('Voice call error:', error);
        setErrorMessage(error);
        setCallState('error');
      }
    };

    realtimeVoice.setCallbacks(callbacks);

    const config: RealtimeVoiceConfig = {
      agentId: agentId || 'default',
      instructions: `You are ${agentName}, a friendly conversational assistant for My Mickey AI.`,
      voice: agentVoice,
      turnDetection: { type: 'server_vad', threshold: 0.5, prefix_padding_ms: 300, silence_duration_ms: 600 },
      inputAudioTranscription: { model: 'whisper-1' },
      temperature: 0.8
    };

    try {
      const { realtimeSessionService } = await import('../services/realtimeSessionService');
      const session = await realtimeSessionService.create(
        config.agentId || 'default',
        config as Record<string, unknown>,
      );

      if (!session?.token || !session?.wsUrl) {
        // Smooth preview voice call using browser speech synthesis
        const greeting = `Hey! I'm ${agentName}. Voice call UI is live in preview mode — feel free to test mute, speaker, transcript, and call controls.`;
        setCallState('active');
        setIsAgentSpeaking(true);
        setTranscript([{ role: 'agent', text: greeting }]);
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          try {
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(greeting);
            utterance.onend = () => setIsAgentSpeaking(false);
            utterance.onerror = () => setIsAgentSpeaking(false);
            window.speechSynthesis.speak(utterance);
          } catch {
            window.setTimeout(() => setIsAgentSpeaking(false), 1800);
          }
        } else {
          setTimeout(() => setIsAgentSpeaking(false), 1800);
        }
        return;
      }

      await realtimeVoice.connect(config);
    } catch {
      const greeting = `Hey! I'm ${agentName}. Voice call preview is active.`;
      setCallState('active');
      setIsAgentSpeaking(false);
      setTranscript([{ role: 'agent', text: greeting }]);
    }
  }, [agentId, agentVoice, agentName, currentAgentText]);

  const endCall = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    realtimeVoice.disconnect();
    setCallState('idle');
    setIsUserSpeaking(false);
    setIsAgentSpeaking(false);
  }, []);

  const handleClose = useCallback(() => {
    if (callState === 'active' || callState === 'connecting') endCall();
    // Save transcript to chat before closing
    if (onSaveTranscript && transcript.length > 0) {
      onSaveTranscript(transcript);
    }
    onClose();
  }, [callState, endCall, onClose, onSaveTranscript, transcript]);

  if (!isOpen) return null;

  // Audio Wave Animation Component
  const AudioWave = ({ active, color }: { active: boolean; color: string }) => (
    <div className="flex items-center justify-center gap-1.5 h-16 px-4 rounded-xl bg-[#070f18]/80 border border-cyan-500/25 shadow-[inset_0_0_20px_rgba(0,240,255,0.06)]">
      {[...Array(16)].map((_, i) => (
        <div
          key={i}
          className="w-1.5 rounded-full transition-all duration-150"
          style={{
            backgroundColor: color,
            height: active ? `${((i * 17) % 34) + 12}px` : '8px',
            opacity: active ? 1 : 0.35,
            boxShadow: active ? `0 0 10px ${color}` : 'none',
            animation: active ? `voiceEqPulse ${0.55 + (i % 4) * 0.16}s ease-in-out infinite` : 'none',
            animationDelay: `${i * 45}ms`,
          }}
        />
      ))}
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 bg-[#03060a] font-mono text-gray-100 overflow-hidden flex flex-col">
      {/* Inline Keyframes for Cyberpunk HUD Animations */}
      <style>{`
        @keyframes voiceScanline {
          0% { transform: translateY(-100%); }
          100% { transform: translateY(100vh); }
        }
        @keyframes voiceSpinSlow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes voiceSpinReverse {
          from { transform: rotate(360deg); }
          to { transform: rotate(0deg); }
        }
        @keyframes voiceEqPulse {
          0%, 100% { transform: scaleY(0.35); opacity: 0.65; }
          50% { transform: scaleY(1); opacity: 1; }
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
        className="absolute left-0 right-0 h-24 pointer-events-none opacity-[0.08] bg-gradient-to-b from-transparent via-cyan-400 to-transparent"
        style={{ animation: 'voiceScanline 8s linear infinite' }}
        aria-hidden="true"
      />

      {/* Ambient Neon Radial Glows */}
      <div className="pointer-events-none absolute -top-24 left-1/3 h-80 w-80 rounded-full bg-cyan-500/10 blur-[120px]" aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-24 right-1/3 h-80 w-80 rounded-full bg-violet-500/12 blur-[120px]" aria-hidden="true" />

      {/* Animated Background Pulse Rings */}
      {isAgentSpeaking && (
        <>
          <div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[420px] h-[420px] rounded-full border border-cyan-400/20 bg-cyan-500/5 animate-ping pointer-events-none"
            style={{ animationDuration: '2.2s' }}
          />
          <div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full border border-violet-400/25 bg-violet-500/5 animate-ping pointer-events-none"
            style={{ animationDuration: '1.6s' }}
          />
        </>
      )}

      {/* TOP HUD HEADER BAR */}
      <div className="relative z-10 flex items-center justify-between px-5 py-3.5 border-b border-cyan-500/25 bg-[#050b12]/90 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="relative p-2 rounded-lg bg-cyan-500/10 border border-cyan-400/50 shadow-[0_0_16px_rgba(0,240,255,0.28)]">
            <Cpu size={16} className="text-cyan-300 animate-pulse" />
            <span className="absolute -top-0.5 -left-0.5 w-1.5 h-1.5 border-t-2 border-l-2 border-cyan-300" />
            <span className="absolute -bottom-0.5 -right-0.5 w-1.5 h-1.5 border-b-2 border-r-2 border-emerald-300" />
          </div>
          <div>
            <div className="text-xs sm:text-sm font-bold text-cyan-300 tracking-[0.22em] uppercase drop-shadow-[0_0_8px_rgba(0,240,255,0.55)]">
              VOICE_NEURAL_LINK
            </div>
            <div className="text-[8px] text-cyan-200/55 uppercase tracking-[0.22em] mt-0.5">
              VOICE: <span className="text-violet-300">{agentVoice}</span> // PROTOCOL: REALTIME
            </div>
          </div>
        </div>

        <button
          onClick={handleClose}
          className="p-2 rounded-full bg-black/50 border border-cyan-500/30 text-cyan-300/75 hover:text-red-400 hover:border-red-500/60 hover:shadow-[0_0_14px_rgba(239,68,68,0.45)] transition-all"
          title="Back to Chat"
          aria-label="Close voice call modal"
        >
          <X size={20} />
        </button>
      </div>

      {/* MAIN CONTENT */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 py-4 overflow-y-auto">
        {/* Call Status Pill */}
        <div className="mb-5">
          {callState === 'idle' && (
            <p className="text-cyan-300/70 text-[10px] font-bold tracking-[0.24em] uppercase px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30">
              ● TAP TO INITIATE LINK
            </p>
          )}
          {callState === 'connecting' && (
            <p className="text-amber-300 text-[10px] font-bold tracking-[0.24em] uppercase px-3 py-1 rounded-full bg-amber-500/10 border border-amber-400/40 animate-pulse">
              ● CONNECTING...
            </p>
          )}
          {callState === 'active' && (
            <p className="text-emerald-300 text-[10px] font-bold tracking-[0.24em] uppercase px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-400/45 shadow-[0_0_12px_rgba(0,255,136,0.25)]">
              ● LINK ESTABLISHED
            </p>
          )}
          {callState === 'error' && (
            <p className="text-red-300 text-[10px] font-bold tracking-[0.24em] uppercase px-3 py-1 rounded-full bg-red-500/10 border border-red-400/45">
              ● CONNECTION FAILED
            </p>
          )}
        </div>

        {/* Agent Avatar with Rotating HUD Rings */}
        <div className="relative mb-5 flex items-center justify-center">
          {/* Outer Rotating Dashed Ring */}
          <div
            className={`w-44 h-44 rounded-full border border-dashed transition-all duration-500 flex items-center justify-center ${
              isAgentSpeaking
                ? 'border-cyan-400/70 shadow-[0_0_26px_rgba(0,240,255,0.28)]'
                : isUserSpeaking
                ? 'border-emerald-400/70 shadow-[0_0_26px_rgba(0,255,136,0.28)]'
                : 'border-cyan-500/30'
            }`}
            style={{ animation: 'voiceSpinSlow 16s linear infinite' }}
          />
          {/* Inner Counter-Rotating Ring */}
          <div
            className={`absolute w-36 h-36 rounded-full border border-dotted ${
              isAgentSpeaking ? 'border-violet-400/70' : 'border-violet-500/30'
            }`}
            style={{ animation: 'voiceSpinReverse 12s linear infinite' }}
          />

          {/* Avatar Core */}
          <div
            className={`absolute w-32 h-32 rounded-full bg-gradient-to-br from-cyan-500 via-violet-600 to-fuchsia-600 p-[2px] shadow-[0_0_32px_rgba(168,85,247,0.45)] transition-transform duration-300 ${
              isAgentSpeaking ? 'scale-105' : ''
            }`}
          >
            <div className="w-full h-full rounded-full bg-[#060d16] flex items-center justify-center overflow-hidden">
              {agentAvatar ? (
                <img src={agentAvatar} alt={agentName} className="w-full h-full rounded-full object-cover" />
              ) : (
                <img src="/logo.svg" alt="My Mickey AI" className="w-16 h-16 object-contain drop-shadow-[0_0_12px_rgba(0,240,255,0.65)]" />
              )}
            </div>
          </div>
        </div>

        {/* Agent Name & Duration */}
        <h2 className="text-2xl font-bold text-white tracking-[0.14em] uppercase drop-shadow-[0_0_10px_rgba(0,240,255,0.35)] mb-1">
          {agentName}
        </h2>
        {callState === 'active' ? (
          <p className="text-lg text-emerald-300 font-mono tracking-widest mb-5 drop-shadow-[0_0_8px_rgba(0,255,136,0.5)]">
            {formatDuration(callDuration)}
          </p>
        ) : (
          <div className="h-6 mb-2" />
        )}

        {/* Audio Visualization */}
        {callState === 'active' && (
          <div className="mb-6">
            <AudioWave
              active={isAgentSpeaking || isUserSpeaking}
              color={isUserSpeaking ? '#00ff88' : '#00f0ff'}
            />
            <p className="text-center text-cyan-200/60 text-[10px] uppercase tracking-[0.2em] mt-2">
              {isUserSpeaking
                ? 'You are speaking...'
                : isAgentSpeaking
                ? `${agentName} is speaking...`
                : 'Listening...'}
            </p>
          </div>
        )}

        {/* Live Transcript Toggle */}
        {callState === 'active' && (
          <button
            onClick={() => setShowTranscript(!showTranscript)}
            className={`mb-4 flex items-center gap-2 px-4 py-2 rounded-full text-[10px] font-bold uppercase tracking-[0.18em] border transition-all ${
              showTranscript
                ? 'bg-violet-500/20 border-violet-400/60 text-violet-200 shadow-[0_0_14px_rgba(168,85,247,0.3)]'
                : 'bg-[#070f18]/80 border-cyan-500/30 text-cyan-300/70 hover:text-cyan-200 hover:border-cyan-400/60'
            }`}
          >
            <MessageSquare size={14} />
            {showTranscript ? 'Hide Transcript' : 'Show Transcript'}
          </button>
        )}

        {/* Transcript HUD Panel */}
        {showTranscript && callState === 'active' && (
          <div className="relative w-full max-w-md mb-6 rounded-xl bg-[#070f18]/90 border border-cyan-500/35 shadow-[inset_0_0_24px_rgba(0,240,255,0.06)] overflow-hidden">
            <span className="absolute top-0 left-0 w-2.5 h-2.5 border-t-2 border-l-2 border-cyan-400 pointer-events-none" />
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 border-b-2 border-r-2 border-emerald-400 pointer-events-none" />
            <div
              ref={transcriptRef}
              className="w-full h-44 overflow-y-auto p-4 space-y-2.5"
            >
              {transcript.length === 0 && !currentUserText && !currentAgentText ? (
                <p className="text-cyan-200/40 text-center text-xs tracking-wider py-6">
                  Conversation will appear here...
                </p>
              ) : (
                <>
                  {transcript.map((t, i) => (
                    <div key={i} className={`flex ${t.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[82%] px-3 py-2 rounded-xl text-xs border ${
                          t.role === 'user'
                            ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200 rounded-br-sm'
                            : 'bg-violet-500/15 border-violet-400/40 text-violet-200 rounded-bl-sm'
                        }`}
                      >
                        {t.text}
                      </div>
                    </div>
                  ))}
                  {currentUserText && (
                    <div className="flex justify-end">
                      <div className="max-w-[82%] px-3 py-2 rounded-xl rounded-br-sm bg-emerald-500/10 border border-emerald-500/25 text-emerald-300/75 text-xs italic">
                        {currentUserText}...
                      </div>
                    </div>
                  )}
                  {currentAgentText && (
                    <div className="flex justify-start">
                      <div className="max-w-[82%] px-3 py-2 rounded-xl rounded-bl-sm bg-violet-500/10 border border-violet-500/25 text-violet-300/75 text-xs italic">
                        {currentAgentText}...
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {/* Error Message */}
        {callState === 'error' && errorMessage && (
          <p className="text-red-300 text-xs mb-6 px-4 py-2 rounded-lg bg-red-500/10 border border-red-400/35 tracking-wide">
            {errorMessage}
          </p>
        )}

        {/* Call Controls */}
        <div className="flex items-center justify-center gap-7">
          {/* Mute Button */}
          {callState === 'active' && (
            <button
              onClick={() => setIsMuted(!isMuted)}
              className={`p-4 rounded-full border transition-all ${
                isMuted
                  ? 'bg-red-500/20 border-red-400 text-red-300 shadow-[0_0_20px_rgba(239,68,68,0.4)]'
                  : 'bg-[#070f18]/85 border-cyan-500/35 text-cyan-200 hover:border-cyan-400 hover:shadow-[0_0_16px_rgba(0,240,255,0.28)]'
              }`}
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted ? <MicOff size={24} /> : <Mic size={24} />}
            </button>
          )}

          {/* Main Call Button */}
          {callState === 'idle' || callState === 'error' ? (
            <button
              onClick={startCall}
              className="p-7 rounded-full bg-emerald-500/20 hover:bg-emerald-500/30 border-2 border-emerald-400 text-emerald-300 shadow-[0_0_32px_rgba(0,255,136,0.45)] transition-all hover:scale-105 active:scale-95"
              title="Start Voice Call"
            >
              <Phone size={36} />
            </button>
          ) : callState === 'connecting' ? (
            <button
              disabled
              className="p-7 rounded-full bg-amber-500/20 border-2 border-amber-400 text-amber-300 shadow-[0_0_28px_rgba(255,170,0,0.4)]"
            >
              <Loader2 size={36} className="animate-spin" />
            </button>
          ) : (
            <button
              onClick={handleClose}
              className="p-7 rounded-full bg-red-500/20 hover:bg-red-500/30 border-2 border-red-400 text-red-300 shadow-[0_0_32px_rgba(239,68,68,0.45)] transition-all hover:scale-105 active:scale-95"
              title="End Call"
            >
              <PhoneOff size={36} />
            </button>
          )}

          {/* Speaker Button */}
          {callState === 'active' && (
            <button
              onClick={() => setIsSpeakerOn(!isSpeakerOn)}
              className={`p-4 rounded-full border transition-all ${
                !isSpeakerOn
                  ? 'bg-red-500/20 border-red-400 text-red-300 shadow-[0_0_20px_rgba(239,68,68,0.4)]'
                  : 'bg-[#070f18]/85 border-cyan-500/35 text-cyan-200 hover:border-cyan-400 hover:shadow-[0_0_16px_rgba(0,240,255,0.28)]'
              }`}
              title={isSpeakerOn ? 'Mute Speaker' : 'Unmute Speaker'}
            >
              {isSpeakerOn ? <Volume2 size={24} /> : <VolumeX size={24} />}
            </button>
          )}
        </div>

        {/* Instructions */}
        <p className="text-cyan-200/45 text-[10px] uppercase tracking-[0.18em] mt-7 text-center max-w-xs">
          {callState === 'idle' && 'Tap the green button to start your voice conversation'}
          {callState === 'active' && 'Speak naturally — AI will respond when you pause'}
        </p>

        {/* Back to Chat Button — visible on idle, error, and active states */}
        <button
          onClick={handleClose}
          className="mt-5 flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#070f18]/85 border border-cyan-500/35 text-cyan-200/80 hover:text-white hover:border-cyan-400 hover:shadow-[0_0_18px_rgba(0,240,255,0.28)] text-xs font-bold uppercase tracking-[0.18em] transition-all"
        >
          <MessageSquare size={15} />
          Back to Chat
        </button>
      </div>

      {/* BOTTOM STATUS FOOTER BAR */}
      <div className="relative z-10 px-5 py-2.5 bg-[#04080e]/95 border-t border-cyan-500/25 flex items-center justify-between text-[9px] text-cyan-200/65 uppercase tracking-[0.2em]">
        <div className="flex items-center gap-2">
          <Activity size={12} className="text-emerald-400 animate-pulse" />
          <span>MY_MICKEY_AI: VOICE_HUD // ENCRYPTED</span>
        </div>
        <div className="flex items-center gap-2">
          <span className={callState === 'active' ? 'text-emerald-300' : 'text-cyan-400/60'}>
            {callState.toUpperCase()}
          </span>
          <Zap size={12} className="text-cyan-400 drop-shadow-[0_0_6px_#00f0ff]" />
        </div>
      </div>
    </div>
  );
};

export default VoiceCallModal;
'use client';

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { PhoneXMarkIcon } from '@heroicons/react/24/outline';
import { readApiJson } from '@/lib/api-json';

// ─── Voice mapping ─────────────────────────────────────────────────────────
// Female: shimmer (soft/warm) · verse (expressive/dramatic) · coral (friendly) · marin (professional)
// Male:   alloy (neutral) · ash (confident) · ballad (storyteller) · echo (warm) · sage (wise) · cedar (deep)
type OpenAIVoice = 'alloy' | 'ash' | 'ballad' | 'coral' | 'echo' | 'sage' | 'shimmer' | 'verse' | 'marin' | 'cedar';

const AGENT_VOICE_MAP: Record<string, OpenAIVoice> = {
  // Female agents
  'julie-girlfriend':    'shimmer',
  'emma-emotional':      'shimmer',
  'drama-queen':         'verse',
  'mrs-boss':            'marin',
  'chef-biew':           'coral',
  'professor-astrology': 'shimmer',
  'nid-gaming':          'coral',
  // Male agents
  'einstein':            'sage',
  'chess-player':        'cedar',
  'knight-logic':        'sage',
  'comedy-king':         'echo',
  'rook-jokey':          'echo',
  'lazy-pawn':           'alloy',
  'tech-wizard':         'ash',
  'ben-sega':            'ballad',
  'bishop-burger':       'ballad',
  'fitness-guru':        'ash',
  'travel-buddy':        'echo',
};

// ─── Per-agent personality accent colors ────────────────────────────────────
const AGENT_ACCENT: Record<string, { color: string; glow: string; gradient: string }> = {
  'comedy-king':         { color: '#FCD34D', glow: 'rgba(252,211,77,0.35)',  gradient: 'from-yellow-400 to-amber-500'   },
  'drama-queen':         { color: '#E879F9', glow: 'rgba(232,121,249,0.35)', gradient: 'from-fuchsia-500 to-pink-500'   },
  'lazy-pawn':           { color: '#94A3B8', glow: 'rgba(148,163,184,0.25)', gradient: 'from-slate-500 to-slate-600'   },
  'rook-jokey':          { color: '#FB923C', glow: 'rgba(251,146,60,0.35)',  gradient: 'from-orange-400 to-red-500'    },
  'emma-emotional':      { color: '#F472B6', glow: 'rgba(244,114,182,0.35)', gradient: 'from-pink-400 to-rose-500'     },
  'julie-girlfriend':    { color: '#FB7185', glow: 'rgba(251,113,133,0.35)', gradient: 'from-rose-400 to-pink-500'     },
  'mrs-boss':            { color: '#818CF8', glow: 'rgba(129,140,248,0.35)', gradient: 'from-indigo-400 to-violet-600' },
  'knight-logic':        { color: '#38BDF8', glow: 'rgba(56,189,248,0.35)',  gradient: 'from-sky-400 to-blue-500'      },
  'tech-wizard':         { color: '#34D399', glow: 'rgba(52,211,153,0.35)',  gradient: 'from-emerald-400 to-teal-500'  },
  'chef-biew':           { color: '#FB923C', glow: 'rgba(251,146,60,0.35)',  gradient: 'from-orange-400 to-red-400'    },
  'bishop-burger':       { color: '#FCD34D', glow: 'rgba(252,211,77,0.35)',  gradient: 'from-amber-400 to-orange-500'  },
  'professor-astrology': { color: '#C084FC', glow: 'rgba(192,132,252,0.35)', gradient: 'from-violet-400 to-purple-600' },
  'fitness-guru':        { color: '#4ADE80', glow: 'rgba(74,222,128,0.35)',  gradient: 'from-green-400 to-emerald-500' },
  'travel-buddy':        { color: '#2DD4BF', glow: 'rgba(45,212,191,0.35)',  gradient: 'from-teal-400 to-cyan-500'    },
  'einstein':            { color: '#FDE68A', glow: 'rgba(253,230,138,0.35)', gradient: 'from-yellow-300 to-amber-400'  },
  'chess-player':        { color: '#CBD5E1', glow: 'rgba(203,213,225,0.25)', gradient: 'from-slate-300 to-slate-500'   },
  'ben-sega':            { color: '#F87171', glow: 'rgba(248,113,113,0.35)', gradient: 'from-red-400 to-orange-500'    },
  'nid-gaming':          { color: '#A78BFA', glow: 'rgba(167,139,250,0.35)', gradient: 'from-violet-400 to-indigo-500' },
  'random':              { color: '#60A5FA', glow: 'rgba(96,165,250,0.35)',  gradient: 'from-blue-400 to-indigo-500'   },
};

// Static heights for the pre-call idle bar visualization
const IDLE_BARS = [12, 20, 14, 28, 18, 32, 12, 24, 16, 36, 14, 26, 12, 20, 30, 14, 22, 18, 28, 16];

function getVoiceForAgent(id: string): OpenAIVoice {
  return AGENT_VOICE_MAP[id] || 'alloy';
}
function getAccentForAgent(id: string) {
  return AGENT_ACCENT[id] || { color: '#6366F1', glow: 'rgba(99,102,241,0.35)', gradient: 'from-indigo-500 to-purple-600' };
}

// Rounded rect helper (avoids ctx.roundRect() compatibility issues)
function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number, r: number,
) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  ctx.fill();
}

interface RealtimeVoiceChatProps {
  isOpen: boolean;
  onClose: () => void;
  agentName: string;
  agentId?: string;
  agentIcon?: string;
  systemPrompt?: string;
}

type ConnectionState = 'disconnected' | 'connecting' | 'connected' | 'error';
type SpeakingState   = 'idle' | 'user_speaking' | 'ai_speaking';

export default function RealtimeVoiceChat({
  isOpen,
  onClose,
  agentName,
  agentId,
  agentIcon,
  systemPrompt = 'You are a helpful AI assistant. Be conversational and friendly.',
}: RealtimeVoiceChatProps) {
  const selectedVoice = getVoiceForAgent(agentId || '');
  const accent = getAccentForAgent(agentId || '');

  const [connectionState, setConnectionState] = useState<ConnectionState>('disconnected');
  const [speakingState, setSpeakingState] = useState<SpeakingState>('idle');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [callDuration, setCallDuration] = useState<number>(0);
  const [usingBrowserSpeech, setUsingBrowserSpeech] = useState(false);

  // Audio / WS refs
  const wsRef = useRef<WebSocket | null>(null);
  const browserRecognitionRef = useRef<{
    start: () => void;
    stop: () => void;
    continuous: boolean;
    interimResults: boolean;
    lang: string;
    onstart: (() => void) | null;
    onresult: ((event: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
    onerror: ((event: { error?: string }) => void) | null;
    onend: (() => void) | null;
  } | null>(null);
  const browserConversationRef = useRef<Array<{ role: 'user' | 'assistant'; content: string }>>([]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const workletNodeRef = useRef<AudioWorkletNode | null>(null);
  const callTimerRef = useRef<NodeJS.Timeout | null>(null);
  const audioQueueRef = useRef<Int16Array[]>([]);
  const playbackContextRef = useRef<AudioContext | null>(null);
  const playbackAnalyserRef = useRef<AnalyserNode | null>(null);
  const nextPlayTimeRef = useRef<number>(0);
  const hasActiveResponseRef = useRef<boolean>(false);
  const userSpeakingRef = useRef<boolean>(false);
  const greetingSentRef = useRef<boolean>(false);
  const currentResponseIdRef = useRef<string | null>(null);
  // Visualization refs
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const vizFrameRef = useRef<number | null>(null);
  const speakingStateRef = useRef<SpeakingState>('idle');

  // Keep speakingStateRef in sync so rAF closure always reads current value
  useEffect(() => { speakingStateRef.current = speakingState; }, [speakingState]);

  // ── Canvas frequency visualization ─────────────────────────────────────
  const drawVisualization = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    const state = speakingStateRef.current;
    const BARS = 48;
    const barW = Math.floor((W - (BARS - 1) * 2) / BARS);
    const maxH = H - 4;

    let amplitudes: number[];
    if (state === 'user_speaking' && analyserRef.current) {
      const data = new Uint8Array(analyserRef.current.frequencyBinCount);
      analyserRef.current.getByteFrequencyData(data);
      const step = Math.floor(data.length / BARS);
      amplitudes = Array.from({ length: BARS }, (_, i) => data[i * step] / 255);
    } else if (state === 'ai_speaking' && playbackAnalyserRef.current) {
      const data = new Uint8Array(playbackAnalyserRef.current.frequencyBinCount);
      playbackAnalyserRef.current.getByteFrequencyData(data);
      const step = Math.floor(data.length / BARS);
      amplitudes = Array.from({ length: BARS }, (_, i) => data[i * step] / 255);
    } else {
      const t = Date.now() / 800;
      amplitudes = IDLE_BARS.map((v, i) => (v / 36) * (0.4 + 0.15 * Math.sin(t + i * 0.4)));
    }

    amplitudes.forEach((amp, i) => {
      const barH = Math.max(3, amp * maxH);
      const x = i * (barW + 2);
      const y = (H - barH) / 2;
      if (state === 'user_speaking') {
        ctx.fillStyle = `rgba(74,222,128,${0.45 + amp * 0.55})`;
      } else if (state === 'ai_speaking') {
        ctx.globalAlpha = 0.45 + amp * 0.55;
        ctx.fillStyle = accent.color;
      } else {
        ctx.fillStyle = 'rgba(99,102,241,0.3)';
      }
      drawRoundedRect(ctx, x, y, barW, barH, 3);
      ctx.globalAlpha = 1;
    });

    vizFrameRef.current = requestAnimationFrame(drawVisualization);
  }, [accent]);

  // Start / stop visualization loop with connection state
  useEffect(() => {
    if (connectionState === 'connected' || connectionState === 'connecting') {
      if (vizFrameRef.current) cancelAnimationFrame(vizFrameRef.current);
      vizFrameRef.current = requestAnimationFrame(drawVisualization);
    } else {
      if (vizFrameRef.current) { cancelAnimationFrame(vizFrameRef.current); vizFrameRef.current = null; }
      drawVisualization(); // draw idle static frame
    }
    return () => { if (vizFrameRef.current) { cancelAnimationFrame(vizFrameRef.current); vizFrameRef.current = null; } };
  }, [connectionState, drawVisualization]);

  // Format call duration as MM:SS
  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Start call timer
  useEffect(() => {
    if (isOpen && connectionState === 'connected') {
      callTimerRef.current = setInterval(() => {
        setCallDuration(prev => prev + 1);
      }, 1000);
    } else {
      if (callTimerRef.current) {
        clearInterval(callTimerRef.current);
        callTimerRef.current = null;
      }
      if (!isOpen) setCallDuration(0);
    }

    return () => {
      if (callTimerRef.current) clearInterval(callTimerRef.current);
    };
  }, [isOpen, connectionState]);

  // Only clean up when modal closes — do NOT auto-connect
  useEffect(() => {
    if (!isOpen) {
      disconnect();
    }
    return () => {
      disconnect();
    };
  }, [isOpen]);


  // Connect to OpenAI Realtime API via our backend proxy
  const respondToBrowserSpeech = async (message: string) => {
    const history = browserConversationRef.current;
    const userMessage: { role: 'user'; content: string } = { role: 'user', content: message };
    browserConversationRef.current = [...history, userMessage].slice(-40);
    setSpeakingState('ai_speaking');
    try {
      const response = await fetch('/api/studio/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message,
          conversationHistory: history,
          provider: 'workers-ai',
          systemPrompt,
        }),
      });
      const result = await readApiJson<{ response?: string; error?: string }>(response);
      if (!response.ok || !result.response) {
        throw new Error(result.error || 'The voice response could not be generated.');
      }

      const assistantMessage: { role: 'assistant'; content: string } = {
        role: 'assistant',
        content: result.response,
      };
      browserConversationRef.current = [...browserConversationRef.current, assistantMessage].slice(-40);
      const utterance = new SpeechSynthesisUtterance(result.response);
      utterance.onend = () => setSpeakingState('idle');
      utterance.onerror = () => setSpeakingState('idle');
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
    } catch (error) {
      setSpeakingState('idle');
      setErrorMessage(error instanceof Error ? error.message : 'The voice response could not be generated.');
    }
  };

  const startBrowserSpeech = () => {
    type Recognition = NonNullable<typeof browserRecognitionRef.current>;
    type RecognitionConstructor = new () => Recognition;
    const speechWindow = window as Window & {
      SpeechRecognition?: RecognitionConstructor;
      webkitSpeechRecognition?: RecognitionConstructor;
    };
    const Recognition = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    if (!Recognition || !window.speechSynthesis) {
      throw new Error('Realtime voice needs an OpenAI key, and browser speech is unavailable in this browser.');
    }

    const recognition = new Recognition();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = 'en-US';
    recognition.onstart = () => {
      setUsingBrowserSpeech(true);
      setConnectionState('connected');
    };
    recognition.onresult = (event) => {
      const result = event.results[event.resultIndex];
      const message = result?.[0]?.transcript?.trim();
      if (result?.isFinal && message) void respondToBrowserSpeech(message);
    };
    recognition.onerror = (event) => {
      if (event.error !== 'no-speech' && event.error !== 'aborted') {
        setErrorMessage(event.error === 'not-allowed'
          ? 'Microphone access was denied.'
          : 'Browser speech recognition stopped unexpectedly.');
      }
    };
    recognition.onend = () => {
      if (browserRecognitionRef.current === recognition) {
        browserRecognitionRef.current = null;
        setConnectionState('disconnected');
        setSpeakingState('idle');
      }
    };
    browserRecognitionRef.current = recognition;
    browserConversationRef.current = [];
    recognition.start();
  };

  const connectToRealtime = async () => {
    try {
      setConnectionState('connecting');
      setErrorMessage('');
      setUsingBrowserSpeech(false);
      greetingSentRef.current = false;
      currentResponseIdRef.current = null;

      // Get ephemeral token from our backend (per-agent endpoint)
      const tokenResponse = await fetch(`/api/agent/${agentId}/realtime/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agentId: agentId || '', systemPrompt }),
      });

      if (!tokenResponse.ok) {
        if (tokenResponse.status === 503) {
          startBrowserSpeech();
          return;
        }
        if (tokenResponse.status === 401) {
          throw new Error('Please log in to use voice chat. Authentication is required for realtime sessions.');
        }
        const error = await readApiJson<{ error?: string }>(tokenResponse);
        throw new Error(error.error || 'Failed to get session token');
      }

      const { token, wsUrl } = await readApiJson<{ token: string; wsUrl: string }>(tokenResponse);

      // Connect to OpenAI Realtime WebSocket
      const ws = new WebSocket(wsUrl, [
        'realtime',
        `openai-insecure-api-key.${token}`,
        'openai-beta.realtime-v1',
      ]);

      wsRef.current = ws;

      ws.onopen = async () => {
        
        // Configure the session with agent-specific voice
        // Note: The real personality prompt + English language enforcement
        // is set server-side in the /api/realtime/token endpoint.
        // The session.update here only overrides voice/VAD tuning.
        ws.send(JSON.stringify({
          type: 'session.update',
          session: {
            modalities: ['text', 'audio'],
            voice: selectedVoice,
            input_audio_format: 'pcm16',
            output_audio_format: 'pcm16',
            input_audio_transcription: {
              model: 'whisper-1',
            },
            turn_detection: {
              type: 'server_vad',
              threshold: 0.65,
              prefix_padding_ms: 600,
              silence_duration_ms: 800,
            },
          },
        }));

        // Start capturing audio
        await startAudioCapture();
        setConnectionState('connected');
      };

      ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        handleRealtimeEvent(data);
      };

      ws.onerror = (error) => {
        console.error('[RealtimeVoice] WebSocket error:', error);
        setErrorMessage('Connection error');
        setConnectionState('error');
      };

      ws.onclose = () => {
        setConnectionState('disconnected');
        stopAudioCapture();
      };

    } catch (error: any) {
      console.error('[RealtimeVoice] Connection failed:', error);
      setErrorMessage(error.message || 'Failed to connect');
      setConnectionState('error');
    }
  };

  // Handle events from OpenAI Realtime API
  const handleRealtimeEvent = (event: any) => {
    switch (event.type) {
      case 'session.created':
        break;

      case 'session.updated':
        // Agent greets the user ONCE with a short natural in-character line
        if (!greetingSentRef.current && wsRef.current?.readyState === WebSocket.OPEN) {
          greetingSentRef.current = true;
          wsRef.current.send(JSON.stringify({
            type: 'response.create',
            response: {
              modalities: ['text', 'audio'],
              instructions: 'Say one short natural greeting in character in English — one sentence only.',
            },
          }));
        }
        break;

      case 'input_audio_buffer.speech_started':
        // User started speaking
        setSpeakingState('user_speaking');
        userSpeakingRef.current = true;
        
        // Stop any audio playback immediately
        stopAudioPlayback();
        
        // Only send response.cancel if AI is actively responding
        if (hasActiveResponseRef.current && wsRef.current?.readyState === WebSocket.OPEN) {
          try {
            wsRef.current.send(JSON.stringify({
              type: 'response.cancel',
            }));
          } catch (e) {
            // WebSocket may have closed between check and send
          }
          hasActiveResponseRef.current = false;
        }
        break;

      case 'input_audio_buffer.speech_stopped':
        setSpeakingState('idle');
        userSpeakingRef.current = false;
        break;

      case 'conversation.item.input_audio_transcription.completed':
        // transcript available server-side but we don't display it
        break;

      case 'response.created':
        if (event.response?.id) {
          if (currentResponseIdRef.current && currentResponseIdRef.current !== event.response.id) {
            stopAudioPlayback();
          }
          currentResponseIdRef.current = event.response.id;
        }
        break;

      case 'response.audio_transcript.delta':
        // transcript delta — not displayed
        break;

      case 'response.audio_transcript.done':
        break;

      case 'response.audio.delta':
        // Receive audio chunk from AI - only play if user is not speaking
        hasActiveResponseRef.current = true;  // Mark that AI is responding
        if (event.delta && !userSpeakingRef.current) {
          const audioData = base64ToInt16Array(event.delta);
          audioQueueRef.current.push(audioData);
          playAudioQueue();  // Schedule chunk — gapless via AudioContext clock
          setSpeakingState('ai_speaking');
        }
        break;

      case 'response.audio.done':
        setSpeakingState('idle');
        break;

      case 'response.done':
        setSpeakingState('idle');
        hasActiveResponseRef.current = false;  // Response complete
        break;

      case 'response.cancelled':
        setSpeakingState('idle');
        hasActiveResponseRef.current = false;  // Response cancelled
        break;

      case 'error': {
        const errMsg = event.error?.message || (typeof event.error === 'string' ? event.error : JSON.stringify(event.error));
        const errCode = event.error?.code || event.error?.type || '';
        // Ignore benign interruption-related errors
        if (errCode === 'response_already_completed' || errCode === 'response_not_found' || errCode === 'response_cancel_not_active') {
          break;
        }
        console.error('[RealtimeVoice] API error:', errCode, errMsg);
        setErrorMessage(errMsg || 'API error');
        break;
      }

      default:
        // console.log('[RealtimeVoice] Event:', event.type);
        break;
    }
  };

  // Stop audio playback immediately (for interruption)
  const stopAudioPlayback = () => {
    audioQueueRef.current = [];
    nextPlayTimeRef.current = 0;
    if (playbackContextRef.current) {
      playbackContextRef.current.close().catch(() => {});
      playbackContextRef.current = null;
    }
    playbackAnalyserRef.current = null;
  };

  // Convert base64 to Int16Array for audio playback
  const base64ToInt16Array = (base64: string): Int16Array => {
    const binaryString = atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return new Int16Array(bytes.buffer);
  };

  // Play audio queue — gapless scheduled playback using AudioContext clock
  const playAudioQueue = () => {
    if (audioQueueRef.current.length === 0) return;

    if (!playbackContextRef.current) {
      playbackContextRef.current = new AudioContext({ sampleRate: 24000 });
      // Wire an analyser so drawVisualization can read the agent's audio
      const analyser = playbackContextRef.current.createAnalyser();
      analyser.fftSize = 256;
      analyser.connect(playbackContextRef.current.destination);
      playbackAnalyserRef.current = analyser;
      nextPlayTimeRef.current = 0;
    }

    const ctx = playbackContextRef.current;

    // Reset schedule if we've fallen behind or just started
    if (nextPlayTimeRef.current < ctx.currentTime) {
      nextPlayTimeRef.current = ctx.currentTime;
    }

    while (audioQueueRef.current.length > 0) {
      const audioData = audioQueueRef.current.shift()!;

      // Convert Int16 to Float32
      const float32Data = new Float32Array(audioData.length);
      for (let i = 0; i < audioData.length; i++) {
        float32Data[i] = audioData[i] / 32768.0;
      }

      try {
        const audioBuffer = ctx.createBuffer(1, float32Data.length, 24000);
        audioBuffer.copyToChannel(float32Data, 0);

        const source = ctx.createBufferSource();
        source.buffer = audioBuffer;
        // Route through analyser — gapless playback AND visualization
        if (playbackAnalyserRef.current) {
          source.connect(playbackAnalyserRef.current);
        } else {
          source.connect(ctx.destination);
        }

        // Schedule at precise time — gapless playback, no clicks/pops
        source.start(nextPlayTimeRef.current);
        nextPlayTimeRef.current += audioBuffer.duration;
      } catch (e) {
        // Context was closed (user interrupted)
        break;
      }
    }
  };

  // Start capturing audio from microphone
  const startAudioCapture = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          sampleRate: 24000,
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;

      audioContextRef.current = new AudioContext({ sampleRate: 24000 });
      const source = audioContextRef.current.createMediaStreamSource(stream);

      // Setup analyser for mic visualization
      analyserRef.current = audioContextRef.current.createAnalyser();
      analyserRef.current.fftSize = 256;
      source.connect(analyserRef.current);

      // Load audio worklet for processing
      await audioContextRef.current.audioWorklet.addModule('/audio-processor.js');
      
      const workletNode = new AudioWorkletNode(audioContextRef.current, 'audio-processor');
      workletNodeRef.current = workletNode;

      workletNode.port.onmessage = (event) => {
        if (wsRef.current?.readyState === WebSocket.OPEN && event.data) {
          // Convert Float32 to Int16 and send
          const float32Data = event.data;
          const int16Data = new Int16Array(float32Data.length);
          for (let i = 0; i < float32Data.length; i++) {
            int16Data[i] = Math.max(-32768, Math.min(32767, float32Data[i] * 32768));
          }
          
          // Convert to base64 and send
          const base64 = btoa(String.fromCharCode(...new Uint8Array(int16Data.buffer)));
          wsRef.current.send(JSON.stringify({
            type: 'input_audio_buffer.append',
            audio: base64,
          }));
        }
      };

      source.connect(workletNode);

    } catch (error: any) {
      console.error('[RealtimeVoice] Audio capture failed:', error);
      setErrorMessage('Microphone access denied');
      setConnectionState('error');
    }
  };

  // Stop audio capture
  const stopAudioCapture = () => {
    if (vizFrameRef.current) {
      cancelAnimationFrame(vizFrameRef.current);
      vizFrameRef.current = null;
    }

    if (workletNodeRef.current) {
      workletNodeRef.current.disconnect();
      workletNodeRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }

    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }

    if (playbackContextRef.current) {
      playbackContextRef.current.close();
      playbackContextRef.current = null;
    }
    playbackAnalyserRef.current = null;

    audioQueueRef.current = [];
  };

  // Disconnect from realtime API
  const disconnect = () => {
    if (browserRecognitionRef.current) {
      browserRecognitionRef.current.onend = null;
      browserRecognitionRef.current.stop();
      browserRecognitionRef.current = null;
    }
    if (typeof window !== 'undefined') window.speechSynthesis?.cancel();
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    stopAudioCapture();
    setConnectionState('disconnected');
    setSpeakingState('idle');
    setUsingBrowserSpeech(false);
    greetingSentRef.current = false;
    currentResponseIdRef.current = null;
  };

  const handleClose = () => {
    disconnect();
    onClose();
  };

  if (!isOpen) return null;

  const isCallActive = connectionState === 'connected' || connectionState === 'connecting';
  const agentSpeaking = speakingState === 'ai_speaking';
  const userSpeaking  = speakingState === 'user_speaking';

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm">
      <div className="relative w-full max-w-sm mx-4">
        <div className="bg-gradient-to-b from-gray-900 to-black rounded-3xl overflow-hidden shadow-2xl border border-gray-800/60">

          {/* Header: timer + close */}
          <div className="flex items-center justify-between px-5 pt-5 pb-2">
            <span className="font-mono text-sm text-gray-400">
              {connectionState === 'connected' ? formatDuration(callDuration) : '\u00A0'}
            </span>
            <button
              onClick={handleClose}
              className="p-1.5 text-gray-500 hover:text-white transition-colors rounded-full hover:bg-white/10"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="px-6 pb-7 flex flex-col items-center gap-4">

            {/* ── Agent side ── */}
            <div className="flex flex-col items-center gap-1.5">
              <div className="relative">
                {/* Ambient glow behind avatar */}
                {isCallActive && (
                  <div
                    className="absolute inset-[-12px] rounded-full transition-opacity duration-500"
                    style={{
                      background: `radial-gradient(circle, ${accent.glow} 0%, transparent 70%)`,
                      opacity: agentSpeaking ? 1 : 0.2,
                    }}
                  />
                )}
                {/* Ping ring when agent speaking */}
                {agentSpeaking && (
                  <div
                    className="absolute inset-[-4px] rounded-full animate-ping"
                    style={{ background: accent.glow, animationDuration: '1.2s' }}
                  />
                )}
                {/* Avatar */}
                <div
                  className="w-20 h-20 rounded-full flex items-center justify-center text-4xl relative z-10 shadow-lg transition-all duration-300"
                  style={{
                    background: `linear-gradient(135deg, ${accent.color}99, ${accent.color}44)`,
                    boxShadow: agentSpeaking
                      ? `0 0 28px 8px ${accent.glow}`
                      : `0 0 10px 2px ${accent.glow.replace('0.35', '0.12')}`,
                    border: `2px solid ${accent.color}55`,
                  }}
                >
                  {agentIcon || '🤖'}
                </div>
              </div>
              <span className="text-white font-medium text-sm">{agentName}</span>
              <span
                className="text-xs transition-colors duration-200"
                style={{ color: agentSpeaking ? accent.color : 'rgb(107,114,128)' }}
              >
                {agentSpeaking
                  ? 'Speaking'
                  : connectionState === 'connected'
                    ? usingBrowserSpeech ? 'Listening (browser)' : 'Listening'
                    : connectionState === 'connecting'
                      ? 'Calling…'
                      : 'Ready'}
              </span>
            </div>

            {/* ── Direction arrows ── */}
            {isCallActive && (
              <div className="flex flex-col items-center gap-0.5">
                {/* Agent → User (down arrow) — lit when agent speaking */}
                <svg
                  className="w-4 h-4 transition-all duration-200"
                  fill="none" viewBox="0 0 24 24" stroke="currentColor"
                  style={{
                    color: agentSpeaking ? accent.color : 'rgb(55,65,81)',
                    opacity: agentSpeaking ? 1 : 0.3,
                  }}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
                </svg>
                {/* User → Agent (up arrow) — lit when user speaking */}
                <svg
                  className="w-4 h-4 transition-all duration-200"
                  fill="none" viewBox="0 0 24 24" stroke="currentColor"
                  style={{
                    color: userSpeaking ? '#4ade80' : 'rgb(55,65,81)',
                    opacity: userSpeaking ? 1 : 0.3,
                  }}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 15l7-7 7 7" />
                </svg>
              </div>
            )}

            {/* ── Frequency waveform canvas ── */}
            <canvas
              ref={canvasRef}
              width={280}
              height={56}
              className="rounded-xl"
              style={{ background: 'rgba(255,255,255,0.03)' }}
            />

            {/* ── User side ── */}
            {isCallActive && (
              <div className="flex flex-col items-center gap-1.5">
                <div className="relative">
                  {userSpeaking && (
                    <div
                      className="absolute inset-[-4px] rounded-full bg-green-500/30 animate-ping"
                      style={{ animationDuration: '1s' }}
                    />
                  )}
                  <div
                    className="w-14 h-14 rounded-full flex items-center justify-center relative z-10 transition-all duration-300"
                    style={{
                      background: userSpeaking ? 'rgba(74,222,128,0.15)' : 'rgba(255,255,255,0.05)',
                      boxShadow: userSpeaking ? '0 0 20px 4px rgba(74,222,128,0.3)' : 'none',
                      border: `2px solid ${userSpeaking ? 'rgba(74,222,128,0.5)' : 'rgba(255,255,255,0.1)'}`,
                    }}
                  >
                    <svg
                      className="w-6 h-6 transition-colors duration-200"
                      fill="none" viewBox="0 0 24 24" stroke="currentColor"
                      style={{ color: userSpeaking ? '#4ade80' : 'rgb(156,163,175)' }}
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4M9 11V7a3 3 0 116 0v4a3 3 0 11-6 0z"
                      />
                    </svg>
                  </div>
                </div>
                <span
                  className="text-xs transition-colors duration-200"
                  style={{ color: userSpeaking ? '#4ade80' : 'rgb(107,114,128)' }}
                >
                  {userSpeaking ? 'Speaking' : 'You'}
                </span>
              </div>
            )}

            {/* Error */}
            {errorMessage && (
              <div className="w-full bg-red-500/10 border border-red-500/20 rounded-xl p-3 text-center">
                <p className="text-red-400 text-sm">{errorMessage}</p>
                <button
                  onClick={() => setErrorMessage('')}
                  className="text-red-300 text-xs mt-1 hover:underline"
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* ── Call controls ── */}
            {!isCallActive ? (
              <div className="flex flex-col items-center gap-2 mt-2">
                <button
                  onClick={connectToRealtime}
                  className="w-16 h-16 rounded-full flex items-center justify-center transition-all active:scale-95"
                  style={{ background: '#22c55e', boxShadow: '0 8px 24px rgba(34,197,94,0.4)' }}
                >
                  <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                    />
                  </svg>
                </button>
                <p className="text-gray-500 text-xs">Tap to call {agentName}</p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 mt-2">
                <button
                  onClick={handleClose}
                  className="w-16 h-16 rounded-full flex items-center justify-center transition-all active:scale-95"
                  style={{ background: '#ef4444', boxShadow: '0 8px 24px rgba(239,68,68,0.4)' }}
                >
                  <PhoneXMarkIcon className="w-8 h-8 text-white" />
                </button>
                <p className="text-gray-500 text-xs">End Call</p>
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import type { LanguageCode } from '../data/noaProfile';

export type ConnectionState = 'idle' | 'connecting' | 'connected' | 'error';

export interface TranscriptEntry {
  id: string;
  speaker: 'user' | 'nono';
  text: string;
  final: boolean;
}

export interface FocusTarget {
  section: string;
  experienceId?: string;
  timestamp: number;
}

function float32ToPcm16Base64(float32: Float32Array): string {
  const int16 = new Int16Array(float32.length);
  for (let i = 0; i < float32.length; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    int16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  const bytes = new Uint8Array(int16.buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64Pcm16ToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const int16 = new Int16Array(bytes.buffer);
  const float32 = new Float32Array(int16.length);
  for (let i = 0; i < int16.length; i++) {
    float32[i] = int16[i] / 32768;
  }
  return float32;
}

function computeRms(samples: Float32Array): number {
  let sum = 0;
  for (let i = 0; i < samples.length; i++) {
    sum += samples[i] * samples[i];
  }
  return Math.min(1, Math.sqrt(sum / Math.max(1, samples.length)) * 3.5);
}

interface UseNonoLiveOptions {
  language: LanguageCode;
  voiceName: string;
  greetingPrompt: string;
  onFocusSection?: (target: FocusTarget) => void;
}

export function useNonoLive({
  language,
  voiceName,
  greetingPrompt,
  onFocusSection,
}: UseNonoLiveOptions) {
  const [connectionState, setConnectionState] = useState<ConnectionState>('idle');
  const [isMuted, setIsMuted] = useState(false);
  const [isNonoSpeaking, setIsNonoSpeaking] = useState(false);
  const [isUserSpeaking, setIsUserSpeaking] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);

  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const nextStartTimeRef = useRef<number>(0);

  const isMutedRef = useRef(isMuted);
  isMutedRef.current = isMuted;

  const isNonoSpeakingRef = useRef(isNonoSpeaking);
  isNonoSpeakingRef.current = isNonoSpeaking;

  const languageRef = useRef(language);
  languageRef.current = language;

  const greetingPromptRef = useRef(greetingPrompt);
  greetingPromptRef.current = greetingPrompt;

  const onFocusSectionRef = useRef(onFocusSection);
  onFocusSectionRef.current = onFocusSection;

  const userSpeechTimeoutRef = useRef<number | null>(null);
  const pendingInitialTextRef = useRef<string | null>(null);

  const stopPlaybackQueue = useCallback(() => {
    activeSourcesRef.current.forEach((src) => {
      try {
        src.stop();
      } catch {
        // Ignore already stopped source
      }
    });
    activeSourcesRef.current.clear();
    if (outputCtxRef.current) {
      nextStartTimeRef.current = outputCtxRef.current.currentTime;
    } else {
      nextStartTimeRef.current = 0;
    }
    setIsNonoSpeaking(false);
  }, []);

  const cleanupAudioAndSocket = useCallback(() => {
    stopPlaybackQueue();

    if (userSpeechTimeoutRef.current !== null) {
      window.clearTimeout(userSpeechTimeoutRef.current);
      userSpeechTimeoutRef.current = null;
    }

    if (processorRef.current) {
      processorRef.current.onaudioprocess = null;
      try {
        processorRef.current.disconnect();
      } catch {
        // Ignore
      }
      processorRef.current = null;
    }

    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.disconnect();
      } catch {
        // Ignore
      }
      sourceNodeRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (inputCtxRef.current) {
      inputCtxRef.current.close().catch(() => {});
      inputCtxRef.current = null;
    }

    if (outputCtxRef.current) {
      outputCtxRef.current.close().catch(() => {});
      outputCtxRef.current = null;
    }

    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // Ignore
      }
      wsRef.current = null;
    }

    setIsUserSpeaking(false);
    setIsNonoSpeaking(false);
    setAudioLevel(0);
  }, [stopPlaybackQueue]);

  const appendTranscriptDelta = useCallback((speaker: 'user' | 'nono', deltaText: string) => {
    if (!deltaText) return;
    setTranscript((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.speaker === speaker && !last.final) {
        const updated = [...prev];
        updated[updated.length - 1] = {
          ...last,
          text: last.text + deltaText,
        };
        return updated;
      }
      const finalizedPrev = prev.map((entry) =>
        entry.final ? entry : { ...entry, final: true }
      );
      return [
        ...finalizedPrev,
        {
          id: `${speaker}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          speaker,
          text: deltaText,
          final: false,
        },
      ];
    });
  }, []);

  const finalizeCurrentTranscript = useCallback(() => {
    setTranscript((prev) =>
      prev.map((entry) => (entry.final ? entry : { ...entry, final: true }))
    );
  }, []);

  const playAudioChunk = useCallback((base64Data: string) => {
    const ctx = outputCtxRef.current;
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const float32 = base64Pcm16ToFloat32(base64Data);
    const buffer = ctx.createBuffer(1, float32.length, 24000);
    buffer.getChannelData(0).set(float32);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);

    const now = ctx.currentTime;
    const startAt = Math.max(now + 0.02, nextStartTimeRef.current);
    source.start(startAt);
    nextStartTimeRef.current = startAt + buffer.duration;

    activeSourcesRef.current.add(source);
    setIsNonoSpeaking(true);
    setAudioLevel(Math.max(0.25, computeRms(float32)));

    source.onended = () => {
      activeSourcesRef.current.delete(source);
      if (activeSourcesRef.current.size === 0) {
        setIsNonoSpeaking(false);
        setAudioLevel(0);
      }
    };
  }, []);

  const connect = useCallback(
    async (initialPromptOverride?: string) => {
      if (connectionState === 'connecting' || connectionState === 'connected') {
        return;
      }

      setErrorMessage(null);
      setConnectionState('connecting');
      pendingInitialTextRef.current = initialPromptOverride || null;

      try {
        const inputCtx = new AudioContext({ sampleRate: 16000 });
        const outputCtx = new AudioContext({ sampleRate: 24000 });
        await inputCtx.resume();
        await outputCtx.resume();

        inputCtxRef.current = inputCtx;
        outputCtxRef.current = outputCtx;
        nextStartTimeRef.current = outputCtx.currentTime;

        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            channelCount: 1,
            sampleRate: 16000,
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        streamRef.current = stream;

        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsUrl = `${protocol}//${window.location.host}/ws/live?lang=${encodeURIComponent(
          languageRef.current
        )}&voice=${encodeURIComponent(voiceName)}`;
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
          const source = inputCtx.createMediaStreamSource(stream);
          const processor = inputCtx.createScriptProcessor(4096, 1, 1);
          sourceNodeRef.current = source;
          processorRef.current = processor;

          // Keep processor alive without echoing user's mic back to speakers
          const silentGain = inputCtx.createGain();
          silentGain.gain.value = 0;

          source.connect(processor);
          processor.connect(silentGain);
          silentGain.connect(inputCtx.destination);

          processor.onaudioprocess = (event) => {
            if (isMutedRef.current || ws.readyState !== WebSocket.OPEN) {
              return;
            }
            const channelData = event.inputBuffer.getChannelData(0);
            const rms = computeRms(channelData);

            if (rms > 0.06) {
              setIsUserSpeaking(true);
              if (!isNonoSpeakingRef.current) {
                setAudioLevel(rms);
              }
              if (userSpeechTimeoutRef.current !== null) {
                window.clearTimeout(userSpeechTimeoutRef.current);
              }
              userSpeechTimeoutRef.current = window.setTimeout(() => {
                setIsUserSpeaking(false);
                if (!isNonoSpeakingRef.current) {
                  setAudioLevel(0);
                }
              }, 450);
            }

            const base64Audio = float32ToPcm16Base64(channelData);
            ws.send(JSON.stringify({ type: 'audio', audio: base64Audio }));
          };
        };

        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data) as {
              type?: string;
              data?: string;
              text?: string;
              message?: string;
              section?: string;
              experienceId?: string;
            };

            if (msg.type === 'ready') {
              setConnectionState('connected');
              const promptToSend =
                pendingInitialTextRef.current || greetingPromptRef.current;
              pendingInitialTextRef.current = null;
              if (promptToSend && ws.readyState === WebSocket.OPEN) {
                ws.send(JSON.stringify({ type: 'text', text: promptToSend }));
              }
            } else if (msg.type === 'audio' && msg.data) {
              playAudioChunk(msg.data);
            } else if (msg.type === 'input_transcript' && msg.text) {
              appendTranscriptDelta('user', msg.text);
            } else if (msg.type === 'output_transcript' && msg.text) {
              appendTranscriptDelta('nono', msg.text);
            } else if (msg.type === 'interrupted') {
              stopPlaybackQueue();
              finalizeCurrentTranscript();
            } else if (msg.type === 'turn_complete') {
              finalizeCurrentTranscript();
            } else if (msg.type === 'focus_section' && msg.section) {
              onFocusSectionRef.current?.({
                section: msg.section,
                experienceId: msg.experienceId,
                timestamp: Date.now(),
              });
            } else if (msg.type === 'error') {
              setErrorMessage(msg.message || 'Voice connection encountered an error.');
              setConnectionState('error');
              cleanupAudioAndSocket();
            } else if (msg.type === 'closed') {
              cleanupAudioAndSocket();
              setConnectionState('idle');
            }
          } catch {
            // Ignore unparseable messages
          }
        };

        ws.onerror = () => {
          setErrorMessage('Could not establish live audio connection.');
          setConnectionState('error');
          cleanupAudioAndSocket();
        };

        ws.onclose = () => {
          cleanupAudioAndSocket();
          setConnectionState((prev) => (prev === 'error' ? 'error' : 'idle'));
        };
      } catch (err) {
        const message =
          err instanceof Error
            ? err.name === 'NotAllowedError'
              ? 'Microphone access was denied. Allow microphone permissions in your browser to talk with Nono.'
              : err.message
            : 'Unable to initialize audio devices.';
        setErrorMessage(message);
        setConnectionState('error');
        cleanupAudioAndSocket();
      }
    },
    [
      appendTranscriptDelta,
      cleanupAudioAndSocket,
      connectionState,
      finalizeCurrentTranscript,
      playAudioChunk,
      stopPlaybackQueue,
      voiceName,
    ]
  );

  const disconnect = useCallback(() => {
    cleanupAudioAndSocket();
    setConnectionState('idle');
  }, [cleanupAudioAndSocket]);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
  }, []);

  const sendTextPrompt = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;

      setTranscript((prev) => [
        ...prev.map((e) => (e.final ? e : { ...e, final: true })),
        {
          id: `user-${Date.now()}`,
          speaker: 'user',
          text: trimmed,
          final: true,
        },
      ]);

      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'text', text: trimmed }));
      } else {
        await connect(trimmed);
      }
    },
    [connect]
  );

  const updateLanguageContext = useCallback((nextLang: LanguageCode) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({ type: 'context_language', lang: nextLang })
      );
    }
  }, []);

  useEffect(() => {
    return () => {
      cleanupAudioAndSocket();
    };
  }, [cleanupAudioAndSocket]);

  return {
    connectionState,
    isMuted,
    isNonoSpeaking,
    isUserSpeaking,
    audioLevel,
    errorMessage,
    transcript,
    connect,
    disconnect,
    toggleMute,
    sendTextPrompt,
    updateLanguageContext,
    clearTranscript: () => setTranscript([]),
  };
}

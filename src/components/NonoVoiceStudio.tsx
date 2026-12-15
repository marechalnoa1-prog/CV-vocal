import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Mic, MicOff, PhoneOff, Send, Volume2 } from 'lucide-react';
import {
  CURATED_MALE_VOICES,
  LANGUAGES,
  type LanguageCode,
  type VoiceToneOption,
} from '../data/noaProfile';
import type { ConnectionState, TranscriptEntry } from '../hooks/useNonoLive';

interface NonoVoiceStudioProps {
  language: LanguageCode;
  onSelectLanguage: (lang: LanguageCode) => void;
  voiceName: string;
  onSelectVoice: (voiceId: string) => void;
  voices: VoiceToneOption[];
  connectionState: ConnectionState;
  isMuted: boolean;
  isNonoSpeaking: boolean;
  isUserSpeaking: boolean;
  audioLevel: number;
  errorMessage: string | null;
  transcript: TranscriptEntry[];
  onConnect: () => void;
  onDisconnect: () => void;
  onToggleMute: () => void;
  onSendText: (text: string) => void;
}

const BAR_COUNT = 24;

export const NonoVoiceStudio: React.FC<NonoVoiceStudioProps> = ({
  language,
  onSelectLanguage,
  voiceName,
  onSelectVoice,
  voices,
  connectionState,
  isMuted,
  isNonoSpeaking,
  isUserSpeaking,
  audioLevel,
  errorMessage,
  transcript,
  onConnect,
  onDisconnect,
  onToggleMute,
  onSendText,
}) => {
  const [draft, setDraft] = useState('');
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);
  const [idleTick, setIdleTick] = useState(0);

  const currentLangObj = useMemo(
    () => LANGUAGES.find((l) => l.code === language) ?? LANGUAGES[0],
    [language]
  );

  const availableVoices = voices.length > 0 ? voices : CURATED_MALE_VOICES;

  useEffect(() => {
    if (connectionState !== 'connected' && connectionState !== 'connecting') {
      return;
    }
    const timer = window.setInterval(() => {
      setIdleTick((t) => (t + 1) % 360);
    }, 80);
    return () => window.clearInterval(timer);
  }, [connectionState]);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [transcript]);

  const statusText = useMemo(() => {
    if (connectionState === 'connecting') return 'Connecting to Nono…';
    if (connectionState === 'error') return 'Connection unavailable';
    if (connectionState === 'connected') {
      if (isNonoSpeaking) return 'Nono is speaking';
      if (isMuted) return 'Microphone muted';
      if (isUserSpeaking) return 'Listening to you';
      return 'Live · Ready for your voice';
    }
    return `Ready · ${currentLangObj.nativeName}`;
  }, [connectionState, currentLangObj.nativeName, isMuted, isNonoSpeaking, isUserSpeaking]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    onSendText(draft);
    setDraft('');
  };

  const bars = useMemo(() => {
    return Array.from({ length: BAR_COUNT }, (_, idx) => {
      const centerDist = Math.abs(idx - (BAR_COUNT - 1) / 2) / ((BAR_COUNT - 1) / 2);
      const envelope = Math.cos(centerDist * Math.PI * 0.48);

      if (connectionState === 'idle' || connectionState === 'error') {
        return 0.16 + envelope * 0.14;
      }

      if (connectionState === 'connecting') {
        const wave = 0.25 + 0.2 * Math.sin(idleTick * 0.35 + idx * 0.45);
        return Math.max(0.14, wave * envelope);
      }

      const activeEnergy = isNonoSpeaking
        ? Math.max(0.35, audioLevel * 1.15)
        : isUserSpeaking && !isMuted
        ? Math.max(0.25, audioLevel)
        : 0.08;

      const harmonic =
        Math.sin(idleTick * 0.55 + idx * 0.65) * 0.5 +
        Math.cos(idleTick * 0.32 - idx * 0.4) * 0.5;

      const scale = 0.14 + envelope * activeEnergy * (0.65 + 0.35 * Math.abs(harmonic));
      return Math.min(1, Math.max(0.12, scale));
    });
  }, [audioLevel, connectionState, idleTick, isMuted, isNonoSpeaking, isUserSpeaking]);

  return (
    <div className="flex h-full flex-col justify-between rounded-3xl border border-[#171614]/10 bg-[#FFFDF9] p-6 shadow-[0_1px_2px_rgba(23,22,20,0.03)] sm:p-8">
      {/* Studio Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#171614]/8 pb-5">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <h3 className="font-editorial text-2xl font-semibold tracking-tight text-[#171614]">
              Nono Voice Studio
            </h3>
            <span className="text-[#7C776E]" aria-hidden="true">
              ·
            </span>
            <span className="text-xs font-medium text-[#5C5850]">{statusText}</span>
          </div>
          <p className="mt-0.5 text-xs text-[#7C776E]">
            Gemini 4 Live · Multilingual Male Career Ambassador
          </p>
        </div>

        {/* Language Selector */}
        <div
          role="group"
          aria-label="Conversation language"
          className="flex items-center gap-0.5 rounded-lg bg-[#F3EFE6] p-1"
        >
          {LANGUAGES.map((lang) => {
            const active = lang.code === language;
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => onSelectLanguage(lang.code)}
                className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1C3D35] ${
                  active
                    ? 'bg-[#FFFDF9] text-[#171614] shadow-xs'
                    : 'text-[#5C5850] hover:text-[#171614]'
                }`}
              >
                {lang.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Harmonic Acoustic Strip & Controls */}
      <div className="my-5 flex flex-col items-center justify-between gap-5 rounded-2xl border border-[#171614]/6 bg-[#FAF7F2] px-5 py-5 sm:flex-row">
        <div
          className="flex h-12 w-full max-w-[200px] items-center justify-center gap-1"
          aria-hidden="true"
        >
          {bars.map((scale, i) => (
            <div
              key={i}
              className={`h-full w-1 origin-center rounded-full transition-transform duration-100 ease-out ${
                isNonoSpeaking
                  ? 'bg-[#1C3D35]'
                  : isUserSpeaking && !isMuted
                  ? 'bg-[#171614]'
                  : connectionState === 'connected'
                  ? 'bg-[#1C3D35]/45'
                  : 'bg-[#171614]/20'
              }`}
              style={{
                transform: `scaleY(${scale.toFixed(3)})`,
              }}
            />
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {connectionState === 'connected' || connectionState === 'connecting' ? (
            <>
              <button
                type="button"
                onClick={onToggleMute}
                disabled={connectionState === 'connecting'}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#171614]/15 bg-[#FFFDF9] px-3.5 py-2 text-xs font-medium text-[#171614] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#F3EFE6] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#1C3D35]"
              >
                {isMuted ? (
                  <>
                    <MicOff className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Unmute</span>
                  </>
                ) : (
                  <>
                    <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Mute</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onDisconnect}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#171614] px-4 py-2 text-xs font-medium text-[#FAF7F2] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#2E2C28] focus-visible:outline-2 focus-visible:outline-[#171614]"
              >
                <PhoneOff className="h-3.5 w-3.5" aria-hidden="true" />
                <span>End Call</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onConnect}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#1C3D35] px-5 py-2.5 text-xs font-medium text-[#FAF7F2] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#132C26] focus-visible:outline-2 focus-visible:outline-[#1C3D35]"
            >
              <Mic className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Start Voice Call</span>
            </button>
          )}
        </div>
      </div>

      {/* Male Voice Tone Selector */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C5850]">
        <div className="flex items-center gap-2">
          <Volume2 className="h-3.5 w-3.5 text-[#7C776E]" aria-hidden="true" />
          <label htmlFor="voice-tone-select" className="text-[#7C776E]">
            Male Voice Tone:
          </label>
          <select
            id="voice-tone-select"
            value={voiceName}
            disabled={connectionState === 'connected' || connectionState === 'connecting'}
            onChange={(e) => onSelectVoice(e.target.value)}
            className="cursor-pointer rounded-md border border-[#171614]/12 bg-[#FAF7F2] px-2.5 py-1 text-xs font-medium text-[#171614] focus-visible:outline-2 focus-visible:outline-[#1C3D35] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {availableVoices.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name} — {v.character}
              </option>
            ))}
          </select>
        </div>
        <span className="text-[11px] text-[#7C776E]">
          Adaptive tone · Natural pause window
        </span>
      </div>

      {/* Error Banner */}
      {errorMessage && (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-[#8B2626]/20 bg-[#FDF3F2] px-4 py-3 text-xs text-[#731C1C]"
        >
          {errorMessage}
        </div>
      )}

      {/* Transcript or Suggested Prompts */}
      <div className="flex flex-col gap-3">
        {transcript.length > 0 ? (
          <div className="transcript-scroll max-h-40 space-y-2.5 overflow-y-auto rounded-xl border border-[#171614]/8 bg-[#FAF7F2]/80 p-4">
            {transcript.map((entry) => (
              <div key={entry.id} className="text-xs leading-relaxed">
                <span className="font-semibold text-[#171614]">
                  {entry.speaker === 'nono' ? 'Nono' : 'You'}
                </span>
                <span className="mx-1.5 text-[#7C776E]" aria-hidden="true">
                  ·
                </span>
                <span className="text-[#5C5850]">{entry.text}</span>
              </div>
            ))}
            <div ref={transcriptEndRef} />
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#7C776E]">
              Quick topics ({currentLangObj.nativeName})
            </p>
            <div className="flex flex-wrap gap-2">
              {currentLangObj.starters.map((starter) => (
                <button
                  key={starter.label}
                  type="button"
                  onClick={() => onSendText(starter.prompt)}
                  className="cursor-pointer rounded-lg border border-[#171614]/12 bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#171614] whitespace-nowrap shrink-0 transition-colors duration-150 hover:border-[#1C3D35]/40 hover:bg-[#F3EFE6] focus-visible:outline-2 focus-visible:outline-[#1C3D35]"
                >
                  {starter.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Text Prompt Input */}
        <form onSubmit={handleSubmit} className="flex items-center gap-2 pt-1">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Speak directly to the robot or type in FR, EN, ES, PT, 中文…"
            aria-label="Ask Nono a question"
            className="min-w-0 flex-1 rounded-lg border border-[#171614]/12 bg-[#FAF7F2] px-3.5 py-2.5 text-xs text-[#171614] placeholder:text-[#7C776E] focus:border-[#1C3D35] focus:bg-[#FFFDF9] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!draft.trim()}
            aria-label="Send message to Nono"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg bg-[#171614] text-[#FAF7F2] shrink-0 transition-colors duration-150 hover:bg-[#1C3D35] disabled:cursor-not-allowed disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-[#1C3D35]"
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </form>
      </div>
    </div>
  );
};

import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Mic, MicOff } from 'lucide-react';
import type { ConnectionState } from '../hooks/useNonoLive';

interface RobotAvatarProps {
  connectionState: ConnectionState;
  isNonoSpeaking: boolean;
  isUserSpeaking: boolean;
  isMuted: boolean;
  audioLevel: number;
  onRobotClick: () => void;
}

const ROBOT_IMAGE_SRC = '/src/assets/images/nono_robot_portrait_1797342249077.jpg';

export const RobotAvatar: React.FC<RobotAvatarProps> = ({
  connectionState,
  isNonoSpeaking,
  isUserSpeaking,
  isMuted,
  audioLevel,
  onRobotClick,
}) => {
  const [imageError, setImageError] = useState(false);
  const [speechPhase, setSpeechPhase] = useState(0);
  const [isBlinking, setIsBlinking] = useState(false);

  // Smooth syllable cadence oscillation while Nono speaks
  useEffect(() => {
    if (!isNonoSpeaking) {
      setSpeechPhase(0);
      return;
    }
    const interval = window.setInterval(() => {
      setSpeechPhase((p) => (p + 1) % 1000);
    }, 55);
    return () => window.clearInterval(interval);
  }, [isNonoSpeaking]);

  // Occasional subtle robotic eye blink for lifelike presence
  useEffect(() => {
    const blinkLoop = window.setInterval(() => {
      setIsBlinking(true);
      window.setTimeout(() => setIsBlinking(false), 140);
    }, 4400);
    return () => window.clearInterval(blinkLoop);
  }, []);

  // Mouth aperture calculation driven by real-time 24kHz audio RMS + syllable modulation
  const mouthMetrics = useMemo(() => {
    if (!isNonoSpeaking) {
      return {
        openness: 0,
        widthScale: 1,
        jawOffsetPx: 0,
      };
    }
    const cadence =
      0.55 +
      0.45 *
        Math.abs(
          Math.sin(speechPhase * 0.65) * 0.7 + Math.cos(speechPhase * 1.15) * 0.3
        );
    const energy = Math.min(1, Math.max(0.22, audioLevel * 1.35)) * cadence;
    return {
      openness: energy, // 0..1
      widthScale: 0.92 + energy * 0.14,
      jawOffsetPx: energy * 3.5,
    };
  }, [audioLevel, isNonoSpeaking, speechPhase]);

  const headTilt = useMemo(() => {
    if (isNonoSpeaking) {
      return Math.sin(speechPhase * 0.14) * 1.1;
    }
    if (isUserSpeaking && !isMuted) {
      return -1.2;
    }
    return 0;
  }, [isMuted, isNonoSpeaking, isUserSpeaking, speechPhase]);

  const actionLabel =
    connectionState === 'connected'
      ? isNonoSpeaking
        ? 'Nono is speaking · Click to mute or pause'
        : isMuted
        ? 'Microphone muted · Click to unmute'
        : 'Listening · Click to mute mic'
      : connectionState === 'connecting'
      ? 'Waking up Nono…'
      : 'Click Nono to start voice conversation';

  return (
    <div className="relative flex flex-col items-center">
      <motion.button
        type="button"
        onClick={onRobotClick}
        aria-label={actionLabel}
        whileHover={{ scale: 1.012 }}
        whileTap={{ scale: 0.988 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="group relative aspect-square w-full max-w-[420px] cursor-pointer overflow-hidden rounded-3xl border border-[#171614]/12 bg-[#FAF7F2] shadow-[0_12px_40px_rgba(23,22,20,0.06)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1C3D35]"
      >
        {/* Animated Head & Bust Layer */}
        <motion.div
          animate={{
            rotate: headTilt,
            y: isNonoSpeaking ? -mouthMetrics.jawOffsetPx * 0.25 : 0,
          }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
          className="relative h-full w-full"
        >
          {!imageError ? (
            <img
              src={ROBOT_IMAGE_SRC}
              alt="Nono — Robotic avatar modeled after Noa Maréchal"
              referrerPolicy="no-referrer"
              onError={() => setImageError(true)}
              className="h-full w-full object-cover object-center select-none"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-[#F3EFE6] p-8 text-center">
              <span className="font-editorial text-3xl font-medium text-[#171614]">
                Nono
              </span>
              <span className="mt-2 text-xs text-[#5C5850]">
                Robotic Avatar · Noa Maréchal
              </span>
            </div>
          )}

          {/* Subtle Eye Blink Overlay aligned to eye height (~35.3% top) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-[34.6%] flex justify-center gap-[9.5%] transition-opacity duration-75"
            style={{ opacity: isBlinking ? 0.92 : 0 }}
          >
            <div className="h-[1.8%] w-[5.4%] rounded-full bg-[#ECE7DC]" />
            <div className="h-[1.8%] w-[5.4%] rounded-full bg-[#ECE7DC]" />
          </div>

          {/* Precision Articulated Mouth Overlay aligned to robotic lip seam (~55.6% top) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-[55.5%] -translate-x-1/2 -translate-y-1/2"
            style={{ width: '9.4%' }}
          >
            {/* Outer subtle chin shadow */}
            <div
              className="mx-auto flex items-center justify-center overflow-hidden rounded-full bg-[#24221F] transition-all duration-75 ease-out"
              style={{
                width: '100%',
                height: isNonoSpeaking
                  ? `${Math.max(2, Math.round(mouthMetrics.openness * 11))}px`
                  : '1.5px',
                opacity: isNonoSpeaking ? 0.92 : 0.2,
                transform: `scaleX(${mouthMetrics.widthScale.toFixed(3)})`,
                boxShadow: isNonoSpeaking
                  ? '0 2px 6px rgba(23, 22, 20, 0.22), inset 0 1px 2px rgba(0, 0, 0, 0.6)'
                  : 'none',
              }}
            >
              {/* Soft inner vocal filament that glows faintly in architectural forest-sage */}
              <div
                className="h-[2px] w-[72%] rounded-full bg-[#7BA899] transition-opacity duration-75"
                style={{
                  opacity: isNonoSpeaking ? 0.55 + mouthMetrics.openness * 0.45 : 0,
                }}
              />
            </div>

            {/* Subtle ceramic lower-lip micro-plate shift */}
            <div
              className="mx-auto mt-[1px] h-[3px] w-[78%] rounded-b-full bg-[#EAE5DA]/85 transition-transform duration-75"
              style={{
                opacity: isNonoSpeaking ? 0.85 : 0,
                transform: `translateY(${mouthMetrics.jawOffsetPx.toFixed(2)}px)`,
              }}
            />
          </div>
        </motion.div>

        {/* Subtle Speaking Frame Border */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 rounded-3xl transition-all duration-300 ${
            isNonoSpeaking
              ? 'ring-2 ring-inset ring-[#1C3D35]/45'
              : connectionState === 'connected'
              ? 'ring-1 ring-inset ring-[#1C3D35]/25'
              : 'ring-1 ring-inset ring-transparent group-hover:ring-[#1C3D35]/30'
          }`}
        />

        {/* Bottom Floating Prompt Pill-Free Glass Caption */}
        <div className="pointer-events-none absolute inset-x-4 bottom-4 flex items-center justify-between gap-3 rounded-xl border border-[#171614]/10 bg-[#FFFDF9]/90 px-4 py-2.5 backdrop-blur-md transition-transform duration-200 group-hover:translate-y-[-2px]">
          <div className="flex min-w-0 items-center gap-2.5">
            {isMuted && connectionState === 'connected' ? (
              <MicOff className="h-3.5 w-3.5 shrink-0 text-[#5C5850]" aria-hidden="true" />
            ) : (
              <Mic
                className={`h-3.5 w-3.5 shrink-0 ${
                  connectionState === 'connected' ? 'text-[#1C3D35]' : 'text-[#171614]'
                }`}
                aria-hidden="true"
              />
            )}
            <span className="truncate text-xs font-medium text-[#171614]">
              {actionLabel}
            </span>
          </div>
          <span className="font-mono-tabular text-[11px] text-[#7C776E] shrink-0">
            {connectionState === 'connected' ? 'LIVE' : 'VOICE AI'}
          </span>
        </div>
      </motion.button>
    </div>
  );
};

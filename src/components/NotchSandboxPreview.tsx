'use client';

/*
 * Scroll-Morphing Living Desktop Simulator for Section 05 / PRODUCT SURFACES (Stage 02: NOTCH SITE).
 * Automatically scrubs through Idle Dot -> NOW PLAYING -> FOCUS TIMER / QUICK DROP -> EMBER GLASS skin glow
 * via ScrollTrigger, and hands immediate manual control to the visitor upon clicking any tab or skin swatch.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Music2,
  Palette,
  Pause,
  Play,
  RotateCcw,
  Timer,
  Upload,
} from 'lucide-react';
import { ensureGsapRegistered, gsap, ScrollTrigger } from '@/lib/gsap';

export type NotchMode = 'idle' | 'music' | 'timer' | 'drop' | 'skins';
export type PlayableNotchMode = Exclude<NotchMode, 'idle'>;
export type NotchSkin = 'obsidian' | 'ember-glass' | 'alabaster';

interface ModeSpec {
  id: NotchMode;
  label: string;
  shortLabel: string;
  width: number;
  height: number;
  radius: number;
}

const ALL_MODES: Record<NotchMode, ModeSpec> = {
  idle: {
    id: 'idle',
    label: 'IDLE',
    shortLabel: 'IDLE',
    width: 138,
    height: 34,
    radius: 17,
  },
  music: {
    id: 'music',
    label: 'NOW PLAYING',
    shortLabel: 'PLAYING',
    width: 324,
    height: 58,
    radius: 29,
  },
  timer: {
    id: 'timer',
    label: 'FOCUS TIMER',
    shortLabel: 'TIMER',
    width: 292,
    height: 58,
    radius: 29,
  },
  drop: {
    id: 'drop',
    label: 'QUICK DROP',
    shortLabel: 'DROP',
    width: 336,
    height: 98,
    radius: 24,
  },
  skins: {
    id: 'skins',
    label: 'SKINS',
    shortLabel: 'SKINS',
    width: 340,
    height: 74,
    radius: 26,
  },
};

const PLAYABLE_MODES: ModeSpec[] = [
  ALL_MODES.music,
  ALL_MODES.timer,
  ALL_MODES.drop,
  ALL_MODES.skins,
];

interface SkinVisual {
  id: NotchSkin;
  label: string;
  swatch: string;
  pillClasses: string;
  textPrimary: string;
  textMuted: string;
  controlBg: string;
  glowGradient: string;
}

const SKINS: Record<NotchSkin, SkinVisual> = {
  obsidian: {
    id: 'obsidian',
    label: 'Obsidian',
    swatch: '#141822',
    pillClasses:
      'bg-[#0D1017]/96 border-[#F4F2EC]/16 shadow-[0_18px_42px_-12px_rgba(0,0,0,0.88),inset_0_1px_0_rgba(244,242,236,0.08)]',
    textPrimary: 'text-[#F4F2EC]',
    textMuted: 'text-[#8C94A8]',
    controlBg: 'bg-[#F4F2EC]/10 hover:bg-[#F4F2EC]/18 text-[#F4F2EC]',
    glowGradient:
      'radial-gradient(ellipse 68% 60% at 50% 18%, rgba(255, 77, 28, 0.24) 0%, rgba(255, 77, 28, 0.06) 52%, transparent 78%)',
  },
  'ember-glass': {
    id: 'ember-glass',
    label: 'Ember Glass',
    swatch: '#FF4D1C',
    pillClasses:
      'bg-[linear-gradient(135deg,rgba(255,77,28,0.34),rgba(20,13,16,0.88))] border-[#FF4D1C]/65 backdrop-blur-xl shadow-[0_20px_46px_-10px_rgba(255,77,28,0.58),inset_0_1px_0_rgba(255,175,145,0.32)]',
    textPrimary: 'text-[#FFF7F4]',
    textMuted: 'text-[#FFC2AE]',
    controlBg: 'bg-[#FF4D1C]/28 hover:bg-[#FF4D1C]/44 text-[#FFF7F4]',
    glowGradient:
      'radial-gradient(ellipse 76% 68% at 50% 20%, rgba(255, 77, 28, 0.46) 0%, rgba(255, 110, 58, 0.16) 50%, transparent 80%)',
  },
  alabaster: {
    id: 'alabaster',
    label: 'Alabaster',
    swatch: '#F4F2EC',
    pillClasses:
      'bg-[#F4F2EC]/96 border-[#0E1015]/18 shadow-[0_18px_40px_-12px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.9)]',
    textPrimary: 'text-[#0E1015]',
    textMuted: 'text-[#596071]',
    controlBg: 'bg-[#0E1015]/10 hover:bg-[#0E1015]/18 text-[#0E1015]',
    glowGradient:
      'radial-gradient(ellipse 70% 62% at 50% 18%, rgba(244, 242, 236, 0.25) 0%, rgba(255, 77, 28, 0.11) 48%, transparent 78%)',
  },
};

const SKIN_LIST: SkinVisual[] = [
  SKINS.obsidian,
  SKINS['ember-glass'],
  SKINS.alabaster,
];

const INITIAL_FOCUS_SECONDS = 25 * 60;

function formatTimer(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

interface NotchSandboxPreviewProps {
  theme: 'light' | 'dark';
  className?: string;
}

export default function NotchSandboxPreview({
  className = '',
}: NotchSandboxPreviewProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const pillShellRef = useRef<HTMLDivElement>(null);
  const pillContentRef = useRef<HTMLDivElement>(null);
  const ambientGlowRef = useRef<HTMLDivElement>(null);
  const eqBarsRef = useRef<Array<HTMLSpanElement | null>>([]);
  const manualControlRef = useRef(false);

  const [mode, setMode] = useState<NotchMode>('music');
  const [skin, setSkin] = useState<NotchSkin>('obsidian');
  const [isManual, setIsManual] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [timerRunning, setTimerRunning] = useState(true);
  const [secondsLeft, setSecondsLeft] = useState(INITIAL_FOCUS_SECONDS - 142);
  const [dropHovered, setDropHovered] = useState(false);
  const [dropConfirmed, setDropConfirmed] = useState(false);
  const [clockLabel, setClockLabel] = useState('09:41');

  const claimManualControl = useCallback(() => {
    if (!manualControlRef.current) {
      manualControlRef.current = true;
      setIsManual(true);
    }
  }, []);

  // Live desktop status bar clock
  useEffect(() => {
    const syncClock = () => {
      const now = new Date();
      setClockLabel(
        now.toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        })
      );
    };
    syncClock();
    const id = window.setInterval(syncClock, 30_000);
    return () => window.clearInterval(id);
  }, []);

  // Live ticking countdown when Focus Timer is active & running
  useEffect(() => {
    if (mode !== 'timer' || !timerRunning) return undefined;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : INITIAL_FOCUS_SECONDS));
    }, 1000);
    return () => window.clearInterval(id);
  }, [mode, timerRunning]);

  // Reset Quick Drop confirmation flash
  useEffect(() => {
    if (!dropConfirmed) return undefined;
    const id = window.setTimeout(() => setDropConfirmed(false), 2100);
    return () => window.clearTimeout(id);
  }, [dropConfirmed]);

  // Scroll-Driven 4-Stage Pill Choreography (Idle Dot -> Now Playing -> Focus/Drop -> Ember Glass)
  useEffect(() => {
    const root = rootRef.current;
    const pill = pillShellRef.current;
    if (!root || !pill) return undefined;

    ensureGsapRegistered();
    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    if (reduced) {
      gsap.set(pill, { y: 0, opacity: 1 });
      return undefined;
    }

    let lastStep = '';

    const applyScrollProgress = (p: number) => {
      if (manualControlRef.current) return;

      let nextMode: NotchMode = 'idle';
      let nextSkin: NotchSkin = 'obsidian';

      if (p < 0.25) {
        nextMode = 'idle';
        nextSkin = 'obsidian';
      } else if (p < 0.55) {
        nextMode = 'music';
        nextSkin = 'obsidian';
      } else if (p < 0.68) {
        nextMode = 'timer';
        nextSkin = 'obsidian';
      } else if (p < 0.8) {
        nextMode = 'drop';
        nextSkin = 'obsidian';
      } else {
        nextMode = 'skins';
        nextSkin = 'ember-glass';
      }

      const key = `${nextMode}:${nextSkin}`;
      if (key !== lastStep) {
        lastStep = key;
        setMode(nextMode);
        setSkin(nextSkin);
      }
    };

    const st = ScrollTrigger.create({
      trigger: root,
      start: 'top 82%',
      end: 'bottom 28%',
      onUpdate: (self) => {
        applyScrollProgress(self.progress);
      },
    });

    applyScrollProgress(st.progress);

    return () => {
      st.kill();
    };
  }, []);

  // Springy GSAP Pill Morphing on every mode or skin change
  useEffect(() => {
    const pill = pillShellRef.current;
    const content = pillContentRef.current;
    const glow = ambientGlowRef.current;
    if (!pill) return;

    const spec = ALL_MODES[mode];
    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const maxWidth =
      typeof window !== 'undefined' && window.innerWidth < 440
        ? Math.min(spec.width, window.innerWidth - 72)
        : spec.width;

    if (reduced) {
      gsap.set(pill, {
        width: maxWidth,
        height: spec.height,
        borderRadius: spec.radius,
        y: 0,
      });
      if (content) gsap.set(content, { opacity: 1, y: 0 });
      return;
    }

    gsap.to(pill, {
      width: maxWidth,
      height: spec.height,
      borderRadius: spec.radius,
      y: mode === 'idle' ? -4 : 0,
      duration: 0.5,
      ease: 'back.out(1.32)',
      overwrite: 'auto',
    });

    if (content) {
      gsap.fromTo(
        content,
        { opacity: 0, y: 5 },
        {
          opacity: 1,
          y: 0,
          duration: 0.28,
          delay: 0.06,
          ease: 'power2.out',
          overwrite: 'auto',
        }
      );
    }

    if (glow) {
      gsap.fromTo(
        glow,
        { scale: 0.88, opacity: 0.6 },
        {
          scale: mode === 'idle' ? 0.72 : mode === 'drop' ? 1.18 : 1.04,
          opacity: mode === 'idle' ? 0.45 : 1,
          duration: 0.5,
          ease: 'power3.out',
          overwrite: 'auto',
        }
      );
    }
  }, [mode, skin]);

  // Animated Equalizer Bars for NOW PLAYING mode
  useEffect(() => {
    const bars = eqBarsRef.current.filter(
      (el): el is HTMLSpanElement => Boolean(el)
    );
    if (mode !== 'music' || !bars.length) return undefined;

    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    if (reduced || !isPlaying) {
      gsap.killTweensOf(bars);
      gsap.to(bars, { scaleY: 0.28, duration: 0.25, ease: 'power2.out' });
      return undefined;
    }

    const targets = [0.95, 0.52, 1.0, 0.68, 0.88];
    const durations = [0.34, 0.48, 0.3, 0.42, 0.38];
    const tweens = bars.map((bar, idx) =>
      gsap.fromTo(
        bar,
        { scaleY: 0.22 },
        {
          scaleY: targets[idx % targets.length],
          duration: durations[idx % durations.length],
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
          delay: idx * 0.065,
        }
      )
    );

    return () => {
      tweens.forEach((tw) => tw.kill());
    };
  }, [mode, isPlaying, skin]);

  const activeSkin = SKINS[skin];
  const activeModeSpec = ALL_MODES[mode];
  const timerProgress = 1 - secondsLeft / INITIAL_FOCUS_SECONDS;

  return (
    <div
      ref={rootRef}
      onClick={(e) => e.stopPropagation()}
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#0A0C12] select-none ${className}`}
    >
      {/* Subtle architectural Swiss grid + atmospheric wallpaper mesh glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-38"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(244,242,236,0.055) 1px, transparent 1px), linear-gradient(to bottom, rgba(244,242,236,0.055) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{
          background:
            'radial-gradient(ellipse 64% 48% at 22% 84%, rgba(56, 189, 248, 0.09) 0%, transparent 65%), radial-gradient(ellipse 60% 45% at 80% 78%, rgba(255, 77, 28, 0.1) 0%, transparent 65%)',
        }}
      />

      {/* Dynamic Ambient Radial Glow behind the Living Top-Edge Pill */}
      <div
        ref={ambientGlowRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-[background] duration-500"
        style={{ background: activeSkin.glowGradient }}
      />

      {/* Wide Desktop OS Top Status Bar */}
      <div className="relative z-10 flex items-center justify-between border-b border-[#F4F2EC]/8 bg-[#0E1118]/80 px-4 py-2 backdrop-blur-md">
        <div className="flex items-center gap-2 font-mono-tabular text-[9.5px] tracking-[0.14em] uppercase text-[#9AA2B5]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D1C]" />
          <span>START-UP OS</span>
          <span className="hidden sm:inline opacity-35">·</span>
          <span className="hidden sm:inline text-[#CFD5E2]">
            SKIN: {activeSkin.label}
          </span>
        </div>

        <div className="flex items-center gap-2.5 font-mono-tabular text-[9.5px] tracking-[0.14em] text-[#9AA2B5]">
          <span className="hidden sm:inline uppercase text-[#FF4D1C]">
            {isManual ? 'INTERACTIVE' : 'SCROLL PREVIEW'} · {activeModeSpec.shortLabel}
          </span>
          <span>{clockLabel}</span>
        </div>
      </div>

      {/* Main Panoramic Desktop Canvas + Living Top-Edge Pill */}
      <div className="relative z-[5] flex flex-1 flex-col items-center justify-between px-5 pt-4 pb-5">
        {/* Top-Edge Bezel Anchor + Morphing Living Pill */}
        <div className="flex flex-col items-center">
          <div
            aria-hidden="true"
            className="h-1.5 w-14 rounded-b-full bg-[#F4F2EC]/14 -mt-4 mb-3"
          />

          <div
            ref={pillShellRef}
            style={{ width: 324, height: 58, borderRadius: 29 }}
            className={`relative flex items-center justify-center overflow-hidden border transition-colors duration-300 ${activeSkin.pillClasses}`}
          >
            <div
              ref={pillContentRef}
              className="flex h-full w-full items-center justify-between px-4"
            >
              {/* MODE 0: COMPACT IDLE DOT */}
              {mode === 'idle' && (
                <div className="flex w-full items-center justify-center gap-2.5">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#FF4D1C] opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-[#FF4D1C]" />
                  </span>
                  <span
                    className={`font-mono-tabular text-[9.5px] font-semibold tracking-[0.16em] uppercase ${activeSkin.textPrimary}`}
                  >
                    IDLE · READY
                  </span>
                </div>
              )}

              {/* MODE 1: NOW PLAYING */}
              {mode === 'music' && (
                <div className="flex w-full items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FF4D1C] text-[#F4F2EC] shadow-[0_0_16px_rgba(255,77,28,0.6)]">
                      <Music2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 leading-tight">
                      <p
                        className={`truncate font-mono-tabular text-[10.5px] font-semibold tracking-[0.1em] uppercase ${activeSkin.textPrimary}`}
                      >
                        LOCAL-FIRST ENGINE
                      </p>
                      <p
                        className={`truncate font-mono-tabular text-[9px] tracking-[0.08em] ${activeSkin.textMuted}`}
                      >
                        {isPlaying ? 'Lossless · 48kHz' : 'Playback Paused'}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2.5">
                    <div
                      aria-hidden="true"
                      className="flex h-4 items-end gap-[2.5px] px-0.5"
                    >
                      {[0, 1, 2, 3, 4].map((i) => (
                        <span
                          key={i}
                          ref={(el) => {
                            eqBarsRef.current[i] = el;
                          }}
                          className="h-full w-[2.5px] origin-bottom rounded-full bg-[#FF4D1C]"
                        />
                      ))}
                    </div>

                    <button
                      type="button"
                      aria-label={isPlaying ? 'Pause playback' : 'Resume playback'}
                      onClick={() => {
                        claimManualControl();
                        setIsPlaying((v) => !v);
                      }}
                      className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors cursor-pointer ${activeSkin.controlBg}`}
                    >
                      {isPlaying ? (
                        <Pause className="h-3 w-3" aria-hidden="true" />
                      ) : (
                        <Play
                          className="h-3 w-3 translate-x-[0.5px]"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  </div>
                </div>
              )}

              {/* MODE 2: FOCUS TIMER */}
              {mode === 'timer' && (
                <div className="relative flex w-full items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FF4D1C]/18 text-[#FF4D1C] border border-[#FF4D1C]/40">
                      <Timer className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <div className="leading-tight">
                      <p
                        className={`font-mono-tabular text-[16px] font-semibold leading-none tracking-[0.06em] ${activeSkin.textPrimary}`}
                      >
                        {formatTimer(secondsLeft)}
                      </p>
                      <p
                        className={`mt-1 font-mono-tabular text-[8.5px] tracking-[0.14em] uppercase ${activeSkin.textMuted}`}
                      >
                        {timerRunning ? 'DEEP FOCUS · LIVE' : 'SESSION PAUSED'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label={
                        timerRunning ? 'Pause focus timer' : 'Start focus timer'
                      }
                      onClick={() => {
                        claimManualControl();
                        setTimerRunning((v) => !v);
                      }}
                      className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors cursor-pointer ${activeSkin.controlBg}`}
                    >
                      {timerRunning ? (
                        <Pause className="h-3 w-3" aria-hidden="true" />
                      ) : (
                        <Play
                          className="h-3 w-3 translate-x-[0.5px]"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                    <button
                      type="button"
                      aria-label="Reset focus timer"
                      onClick={() => {
                        claimManualControl();
                        setSecondsLeft(INITIAL_FOCUS_SECONDS);
                      }}
                      className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors cursor-pointer ${activeSkin.controlBg}`}
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>

                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-3 inset-x-0 h-[2px] overflow-hidden rounded-full bg-[#FF4D1C]/15"
                  >
                    <span
                      className="block h-full bg-[#FF4D1C] transition-all duration-700"
                      style={{
                        width: `${Math.max(8, Math.round(timerProgress * 100))}%`,
                      }}
                    />
                  </span>
                </div>
              )}

              {/* MODE 3: QUICK DROP */}
              {mode === 'drop' && (
                <button
                  type="button"
                  onMouseEnter={() => setDropHovered(true)}
                  onMouseLeave={() => setDropHovered(false)}
                  onClick={() => {
                    claimManualControl();
                    setDropConfirmed(true);
                  }}
                  className={`flex h-[74px] w-full items-center justify-between gap-3 rounded-2xl border border-dashed px-4 text-left transition-all duration-200 cursor-pointer ${
                    dropConfirmed
                      ? 'border-[#FF4D1C] bg-[#FF4D1C]/16'
                      : dropHovered
                        ? 'border-[#FF4D1C]/85 bg-[#FF4D1C]/10'
                        : skin === 'alabaster'
                          ? 'border-[#0E1015]/22 bg-[#0E1015]/5'
                          : 'border-[#F4F2EC]/20 bg-[#F4F2EC]/4'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 ${
                        dropConfirmed
                          ? 'bg-[#FF4D1C] text-[#F4F2EC] scale-105'
                          : dropHovered
                            ? 'bg-[#FF4D1C]/22 text-[#FF4D1C] -translate-y-0.5'
                            : 'bg-[#FF4D1C]/15 text-[#FF4D1C]'
                      }`}
                    >
                      {dropConfirmed ? (
                        <Check className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Upload className="h-4 w-4" aria-hidden="true" />
                      )}
                    </span>

                    <div className="min-w-0 leading-tight">
                      <p
                        className={`truncate font-mono-tabular text-[10.5px] font-semibold tracking-[0.12em] uppercase ${activeSkin.textPrimary}`}
                      >
                        {dropConfirmed
                          ? 'PAYLOAD STAGED · AES-256'
                          : dropHovered
                            ? 'RELEASE TO SEND TO ANDROID'
                            : 'QUICK DROP SHELF'}
                      </p>
                      <p
                        className={`mt-1 truncate font-mono-tabular text-[9px] tracking-[0.08em] ${activeSkin.textMuted}`}
                      >
                        {dropConfirmed
                          ? 'clipboard_sync.md · Ready'
                          : 'Hover or click to test encrypted drop'}
                      </p>
                    </div>
                  </div>

                  <span className="shrink-0 rounded-full bg-[#FF4D1C] px-2.5 py-0.5 font-mono-tabular text-[8.5px] font-semibold tracking-[0.12em] uppercase text-[#F4F2EC]">
                    {dropConfirmed ? 'SYNCED' : 'LAN'}
                  </span>
                </button>
              )}

              {/* MODE 4: LIVE SKINS SWITCHER */}
              {mode === 'skins' && (
                <div className="flex w-full items-center justify-between gap-2.5">
                  <Palette
                    className="hidden sm:block h-4 w-4 shrink-0 text-[#FF4D1C]"
                    aria-hidden="true"
                  />
                  <div className="flex flex-1 items-center justify-between gap-1.5">
                    {SKIN_LIST.map((item) => {
                      const isCurrent = item.id === skin;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          aria-pressed={isCurrent}
                          onClick={() => {
                            claimManualControl();
                            setSkin(item.id);
                          }}
                          className={`flex flex-1 items-center justify-center gap-1.5 rounded-full border px-2.5 py-1.5 font-mono-tabular text-[9.5px] font-semibold tracking-[0.08em] uppercase transition-all duration-200 cursor-pointer ${
                            isCurrent
                              ? 'border-[#FF4D1C] bg-[#FF4D1C] text-[#F4F2EC] shadow-[0_4px_14px_-2px_rgba(255,77,28,0.7)]'
                              : skin === 'alabaster'
                                ? 'border-[#0E1015]/14 bg-[#0E1015]/6 text-[#0E1015] hover:border-[#FF4D1C]/50'
                                : 'border-[#F4F2EC]/16 bg-[#F4F2EC]/8 text-[#D8DDE8] hover:border-[#F4F2EC]/38'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className="h-2 w-2 shrink-0 rounded-full border border-white/30"
                            style={{ backgroundColor: item.swatch }}
                          />
                          <span className="truncate">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Wide Architectural Desktop Workspace Surface + Floating Dock */}
        <div
          aria-hidden="true"
          className="mt-6 flex w-full max-w-[540px] flex-col items-center gap-4"
        >
          <div className="grid w-full grid-cols-3 gap-3 opacity-80">
            <div className="rounded-xl border border-[#F4F2EC]/9 bg-[#111520]/75 p-3 backdrop-blur-sm">
              <div className="flex items-center justify-between">
                <span className="h-1.5 w-10 rounded-full bg-[#F4F2EC]/28" />
                <span className="font-mono-tabular text-[8px] text-[#7E869B]">
                  ISLAND 01
                </span>
              </div>
              <div className="mt-3 h-1 w-full rounded-full bg-[#F4F2EC]/12" />
              <div className="mt-1.5 h-1 w-3/4 rounded-full bg-[#F4F2EC]/8" />
            </div>

            <div className="rounded-xl border border-[#FF4D1C]/32 bg-[#141824]/85 p-3 backdrop-blur-sm">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D1C]" />
                  <span className="h-1.5 w-12 rounded-full bg-[#F4F2EC]/40" />
                </span>
                <span className="font-mono-tabular text-[8px] text-[#FF4D1C]">
                  {activeSkin.label.toUpperCase()}
                </span>
              </div>
              <div className="mt-3 h-1 w-full rounded-full bg-[#FF4D1C]/30" />
              <div className="mt-1.5 h-1 w-2/3 rounded-full bg-[#F4F2EC]/12" />
            </div>

            <div className="rounded-xl border border-[#F4F2EC]/9 bg-[#111520]/75 p-3 backdrop-blur-sm">
              <div className="flex items-center justify-between">
                <span className="h-1.5 w-11 rounded-full bg-[#F4F2EC]/28" />
                <span className="font-mono-tabular text-[8px] text-[#7E869B]">
                  ASTRO SSG
                </span>
              </div>
              <div className="mt-3 h-1 w-5/6 rounded-full bg-[#F4F2EC]/12" />
              <div className="mt-1.5 h-1 w-1/2 rounded-full bg-[#F4F2EC]/8" />
            </div>
          </div>

          {/* Minimalist Floating Desktop Dock */}
          <div className="flex items-center gap-2 rounded-full border border-[#F4F2EC]/12 bg-[#0D1018]/85 px-4 py-2 backdrop-blur-md">
            {[0, 1, 2, 3, 4].map((dot) => (
              <span
                key={dot}
                className={`h-2.5 rounded-full transition-all duration-300 ${
                  dot === 2
                    ? 'w-7 bg-[#FF4D1C]'
                    : 'w-2.5 bg-[#F4F2EC]/22'
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Interactive Mode & Skin Selector Bezel */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-t border-[#F4F2EC]/10 bg-[#0E1118]/92 px-3.5 py-2.5 backdrop-blur-md">
        <div
          role="tablist"
          aria-label="Notch sandbox interactive modes"
          className="flex flex-wrap items-center gap-1.5"
        >
          {PLAYABLE_MODES.map((item) => {
            const selected = item.id === mode;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => {
                  claimManualControl();
                  setMode(item.id);
                }}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono-tabular text-[10px] tracking-[0.11em] uppercase transition-all duration-200 cursor-pointer ${
                  selected
                    ? 'border-[#FF4D1C]/85 bg-[#FF4D1C]/20 text-[#F4F2EC] shadow-[0_0_16px_-4px_rgba(255,77,28,0.68)]'
                    : 'border-[#F4F2EC]/12 bg-[#141822]/85 text-[#9AA0B0] hover:border-[#F4F2EC]/28 hover:text-[#F4F2EC]'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full transition-colors ${
                    selected ? 'bg-[#FF4D1C]' : 'bg-[#F4F2EC]/25'
                  }`}
                />
                <span className="hidden sm:inline">{item.label}</span>
                <span className="sm:hidden">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Quick Live Skin Swatches */}
        <div className="flex items-center gap-1.5">
          {SKIN_LIST.map((s) => {
            const active = s.id === skin;
            return (
              <button
                key={s.id}
                type="button"
                title={`Switch pill skin to ${s.label}`}
                aria-label={`Switch pill skin to ${s.label}`}
                aria-pressed={active}
                onClick={() => {
                  claimManualControl();
                  setSkin(s.id);
                }}
                className={`h-5 w-5 rounded-full border transition-transform duration-200 cursor-pointer ${
                  active
                    ? 'scale-110 border-[#FF4D1C] ring-2 ring-[#FF4D1C]/40'
                    : 'border-[#F4F2EC]/25 opacity-75 hover:opacity-100'
                }`}
                style={{ backgroundColor: s.swatch }}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}

'use client';

/*
 * Interactive Desktop Top-Edge Pill Sandbox for Section 05 / PRODUCT SURFACES (Card 02: NOTCH SITE).
 * Features a ScrollTrigger rim-drop entrance, 4 playable modes (NOW PLAYING, FOCUS TIMER,
 * QUICK DROP, SKINS), live Obsidian / Ember Glass / Alabaster skin switching, and springy GSAP morphing.
 */

import { useEffect, useRef, useState } from 'react';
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
import { ensureGsapRegistered, gsap } from '@/lib/gsap';

export type NotchMode = 'music' | 'timer' | 'drop' | 'skins';
export type NotchSkin = 'obsidian' | 'ember-glass' | 'alabaster';

interface ModeSpec {
  id: NotchMode;
  label: string;
  shortLabel: string;
  width: number;
  height: number;
  radius: number;
}

const MODES: ModeSpec[] = [
  {
    id: 'music',
    label: 'NOW PLAYING',
    shortLabel: 'PLAYING',
    width: 288,
    height: 54,
    radius: 27,
  },
  {
    id: 'timer',
    label: 'FOCUS TIMER',
    shortLabel: 'TIMER',
    width: 266,
    height: 54,
    radius: 27,
  },
  {
    id: 'drop',
    label: 'QUICK DROP',
    shortLabel: 'DROP',
    width: 294,
    height: 92,
    radius: 22,
  },
  {
    id: 'skins',
    label: 'SKINS',
    shortLabel: 'SKINS',
    width: 304,
    height: 70,
    radius: 24,
  },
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
      'bg-[#0D1017]/96 border-[#F4F2EC]/16 shadow-[0_14px_34px_-10px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(244,242,236,0.08)]',
    textPrimary: 'text-[#F4F2EC]',
    textMuted: 'text-[#8C94A8]',
    controlBg: 'bg-[#F4F2EC]/10 hover:bg-[#F4F2EC]/18 text-[#F4F2EC]',
    glowGradient:
      'radial-gradient(ellipse 68% 60% at 50% 18%, rgba(255, 77, 28, 0.26) 0%, rgba(255, 77, 28, 0.06) 52%, transparent 78%)',
  },
  'ember-glass': {
    id: 'ember-glass',
    label: 'Ember Glass',
    swatch: '#FF4D1C',
    pillClasses:
      'bg-[linear-gradient(135deg,rgba(255,77,28,0.28),rgba(20,14,16,0.86))] border-[#FF4D1C]/60 backdrop-blur-xl shadow-[0_16px_38px_-10px_rgba(255,77,28,0.52),inset_0_1px_0_rgba(255,165,135,0.28)]',
    textPrimary: 'text-[#FFF7F4]',
    textMuted: 'text-[#FFC2AE]',
    controlBg: 'bg-[#FF4D1C]/26 hover:bg-[#FF4D1C]/42 text-[#FFF7F4]',
    glowGradient:
      'radial-gradient(ellipse 74% 66% at 50% 20%, rgba(255, 77, 28, 0.44) 0%, rgba(255, 110, 58, 0.14) 50%, transparent 80%)',
  },
  alabaster: {
    id: 'alabaster',
    label: 'Alabaster',
    swatch: '#F4F2EC',
    pillClasses:
      'bg-[#F4F2EC]/96 border-[#0E1015]/18 shadow-[0_16px_34px_-12px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.9)]',
    textPrimary: 'text-[#0E1015]',
    textMuted: 'text-[#596071]',
    controlBg: 'bg-[#0E1015]/10 hover:bg-[#0E1015]/18 text-[#0E1015]',
    glowGradient:
      'radial-gradient(ellipse 70% 62% at 50% 18%, rgba(244, 242, 236, 0.24) 0%, rgba(255, 77, 28, 0.11) 48%, transparent 78%)',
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
  const hasEnteredRef = useRef(false);

  const [mode, setMode] = useState<NotchMode>('music');
  const [skin, setSkin] = useState<NotchSkin>('obsidian');
  const [isPlaying, setIsPlaying] = useState(true);
  const [timerRunning, setTimerRunning] = useState(true);
  const [secondsLeft, setSecondsLeft] = useState(INITIAL_FOCUS_SECONDS - 142);
  const [dropHovered, setDropHovered] = useState(false);
  const [dropConfirmed, setDropConfirmed] = useState(false);
  const [clockLabel, setClockLabel] = useState('09:41');

  // Lightweight live desktop status bar clock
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

  // Reset Quick Drop staged confirmation after a crisp tactile flash
  useEffect(() => {
    if (!dropConfirmed) return undefined;
    const id = window.setTimeout(() => setDropConfirmed(false), 2100);
    return () => window.clearTimeout(id);
  }, [dropConfirmed]);

  // ScrollTrigger Rim-Drop Entrance (y: -24 -> 0, breathing open cleanly)
  useEffect(() => {
    const root = rootRef.current;
    const pill = pillShellRef.current;
    const glow = ambientGlowRef.current;
    if (!root || !pill) return undefined;

    ensureGsapRegistered();
    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    if (reduced) {
      hasEnteredRef.current = true;
      gsap.set(pill, { y: 0, opacity: 1, scale: 1 });
      if (glow) gsap.set(glow, { opacity: 1, scale: 1 });
      return undefined;
    }

    gsap.set(pill, { y: -24, opacity: 0, scale: 0.92 });
    if (glow) gsap.set(glow, { opacity: 0, scale: 0.8 });

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: root,
        start: 'top 82%',
        once: true,
        onEnter: () => {
          hasEnteredRef.current = true;
        },
      },
    });

    tl.to(pill, {
      y: 0,
      opacity: 1,
      scale: 1,
      duration: 0.62,
      ease: 'back.out(1.45)',
    });

    if (glow) {
      tl.to(
        glow,
        {
          opacity: 1,
          scale: 1,
          duration: 0.55,
          ease: 'power2.out',
        },
        0.1
      );
    }

    return () => {
      tl.scrollTrigger?.kill();
      tl.kill();
    };
  }, []);

  // Springy GSAP Pill Morphing on Mode or Skin Transition
  useEffect(() => {
    const pill = pillShellRef.current;
    const content = pillContentRef.current;
    const glow = ambientGlowRef.current;
    if (!pill) return;

    const spec = MODES.find((m) => m.id === mode) ?? MODES[0];
    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    // Fit pill cleanly on narrow mobile viewports without clipping
    const maxWidth =
      typeof window !== 'undefined' && window.innerWidth < 420
        ? Math.min(spec.width, window.innerWidth - 78)
        : spec.width;

    if (reduced) {
      gsap.set(pill, {
        width: maxWidth,
        height: spec.height,
        borderRadius: spec.radius,
      });
      if (content) gsap.set(content, { opacity: 1, y: 0 });
      return;
    }

    gsap.to(pill, {
      width: maxWidth,
      height: spec.height,
      borderRadius: spec.radius,
      duration: 0.48,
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

    if (glow && hasEnteredRef.current) {
      gsap.fromTo(
        glow,
        { scale: 0.88, opacity: 0.65 },
        {
          scale: mode === 'drop' ? 1.18 : 1.02,
          opacity: 1,
          duration: 0.48,
          ease: 'power3.out',
          overwrite: 'auto',
        }
      );
    }
  }, [mode, skin]);

  // Animated Equalizer Bars for NOW PLAYING mode (GSAP-driven, pauses cleanly)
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
      gsap.to(bars, {
        scaleY: 0.28,
        duration: 0.25,
        ease: 'power2.out',
      });
      return undefined;
    }

    const targets = [0.95, 0.52, 1.0, 0.68];
    const durations = [0.36, 0.48, 0.31, 0.42];
    const tweens = bars.map((bar, idx) =>
      gsap.fromTo(
        bar,
        { scaleY: 0.24 },
        {
          scaleY: targets[idx % targets.length],
          duration: durations[idx % durations.length],
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
          delay: idx * 0.07,
        }
      )
    );

    return () => {
      tweens.forEach((tw) => tw.kill());
    };
  }, [mode, isPlaying, skin]);

  const activeSkin = SKINS[skin];
  const activeModeSpec = MODES.find((m) => m.id === mode) ?? MODES[0];
  const timerProgress =
    1 - secondsLeft / INITIAL_FOCUS_SECONDS;

  return (
    <div
      ref={rootRef}
      onClick={(e) => e.stopPropagation()}
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#0B0D13] select-none ${className}`}
    >
      {/* Subtle architectural Swiss grid backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(244,242,236,0.055) 1px, transparent 1px), linear-gradient(to bottom, rgba(244,242,236,0.055) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
      />

      {/* Dynamic Ambient Radial Glow behind the Living Top-Edge Pill */}
      <div
        ref={ambientGlowRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-[background] duration-500"
        style={{ background: activeSkin.glowGradient }}
      />

      {/* Live Desktop OS Top Status Bar */}
      <div className="relative z-10 flex items-center justify-between border-b border-[#F4F2EC]/8 bg-[#0E1118]/78 px-3.5 py-1.5 backdrop-blur-md">
        <div className="flex items-center gap-2 font-mono-tabular text-[9px] tracking-[0.14em] uppercase text-[#9AA2B5]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D1C]" />
          <span>START-UP OS</span>
          <span className="hidden sm:inline opacity-35">·</span>
          <span className="hidden sm:inline text-[#C9D0DF]">
            {activeSkin.label}
          </span>
        </div>

        <div className="flex items-center gap-2.5 font-mono-tabular text-[9px] tracking-[0.14em] text-[#9AA2B5]">
          <span className="hidden sm:inline uppercase text-[#FF4D1C]">
            {activeModeSpec.shortLabel}
          </span>
          <span>{clockLabel}</span>
        </div>
      </div>

      {/* Main Framed Desktop Canvas + Living Top-Edge Pill */}
      <div className="relative z-[5] flex flex-1 flex-col items-center justify-start px-4 pt-4 pb-3">
        {/* Top-edge anchor stem visually attaching pill to the top bezel */}
        <div
          aria-hidden="true"
          className="h-1.5 w-12 rounded-b-full bg-[#F4F2EC]/12 -mt-4 mb-2.5"
        />

        {/* Living Morphing Top-Edge Pill */}
        <div
          ref={pillShellRef}
          style={{ width: 288, height: 54, borderRadius: 27 }}
          className={`relative flex items-center justify-center overflow-hidden border transition-colors duration-300 ${activeSkin.pillClasses}`}
        >
          <div
            ref={pillContentRef}
            className="flex h-full w-full items-center justify-between px-3.5"
          >
            {/* MODE 1: NOW PLAYING */}
            {mode === 'music' && (
              <div className="flex w-full items-center justify-between gap-2.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#FF4D1C] text-[#F4F2EC] shadow-[0_0_14px_rgba(255,77,28,0.55)]">
                    <Music2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 leading-tight">
                    <p
                      className={`truncate font-mono-tabular text-[10px] font-semibold tracking-[0.1em] uppercase ${activeSkin.textPrimary}`}
                    >
                      LOCAL-FIRST ENGINE
                    </p>
                    <p
                      className={`truncate font-mono-tabular text-[9px] tracking-[0.08em] ${activeSkin.textMuted}`}
                    >
                      {isPlaying ? 'Streaming · 48kHz' : 'Paused'}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {/* Live Animated Equalizer Bars */}
                  <div
                    aria-hidden="true"
                    className="flex h-4 items-end gap-[2.5px] px-0.5"
                  >
                    {[0, 1, 2, 3].map((i) => (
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
                    onClick={() => setIsPlaying((v) => !v)}
                    className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors cursor-pointer ${activeSkin.controlBg}`}
                  >
                    {isPlaying ? (
                      <Pause className="h-3 w-3" aria-hidden="true" />
                    ) : (
                      <Play className="h-3 w-3 translate-x-[0.5px]" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* MODE 2: FOCUS TIMER */}
            {mode === 'timer' && (
              <div className="relative flex w-full items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#FF4D1C]/18 text-[#FF4D1C] border border-[#FF4D1C]/40">
                    <Timer className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <div className="leading-tight">
                    <p
                      className={`font-mono-tabular text-[15px] font-semibold leading-none tracking-[0.06em] ${activeSkin.textPrimary}`}
                    >
                      {formatTimer(secondsLeft)}
                    </p>
                    <p
                      className={`mt-0.5 font-mono-tabular text-[8.5px] tracking-[0.14em] uppercase ${activeSkin.textMuted}`}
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
                    onClick={() => setTimerRunning((v) => !v)}
                    className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors cursor-pointer ${activeSkin.controlBg}`}
                  >
                    {timerRunning ? (
                      <Pause className="h-3 w-3" aria-hidden="true" />
                    ) : (
                      <Play className="h-3 w-3 translate-x-[0.5px]" aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="button"
                    aria-label="Reset focus timer"
                    onClick={() => setSecondsLeft(INITIAL_FOCUS_SECONDS)}
                    className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors cursor-pointer ${activeSkin.controlBg}`}
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>

                {/* Subtle Ember Progress Hairline along Pill Bottom */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-2.5 inset-x-0 h-[2px] overflow-hidden rounded-full bg-[#FF4D1C]/15"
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
                onClick={() => setDropConfirmed(true)}
                className={`group/drop flex h-[70px] w-full items-center justify-between gap-3 rounded-2xl border border-dashed px-3.5 text-left transition-all duration-200 cursor-pointer ${
                  dropConfirmed
                    ? 'border-[#FF4D1C] bg-[#FF4D1C]/16'
                    : dropHovered
                      ? 'border-[#FF4D1C]/85 bg-[#FF4D1C]/10'
                      : skin === 'alabaster'
                        ? 'border-[#0E1015]/22 bg-[#0E1015]/5'
                        : 'border-[#F4F2EC]/20 bg-[#F4F2EC]/4'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 ${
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
                      className={`truncate font-mono-tabular text-[10px] font-semibold tracking-[0.12em] uppercase ${activeSkin.textPrimary}`}
                    >
                      {dropConfirmed
                        ? 'PAYLOAD STAGED · AES-256'
                        : dropHovered
                          ? 'RELEASE TO SEND TO ANDROID'
                          : 'QUICK DROP SHELF'}
                    </p>
                    <p
                      className={`mt-0.5 truncate font-mono-tabular text-[9px] tracking-[0.08em] ${activeSkin.textMuted}`}
                    >
                      {dropConfirmed
                        ? 'clipboard_sync.md · Ready'
                        : 'Hover or click to test local transfer'}
                    </p>
                  </div>
                </div>

                <span className="shrink-0 rounded-full bg-[#FF4D1C] px-2 py-0.5 font-mono-tabular text-[8.5px] font-semibold tracking-[0.12em] uppercase text-[#F4F2EC]">
                  {dropConfirmed ? 'SYNCED' : 'LAN'}
                </span>
              </button>
            )}

            {/* MODE 4: SKINS SWITCHER */}
            {mode === 'skins' && (
              <div className="flex w-full items-center justify-between gap-2">
                <div className="hidden sm:flex items-center gap-1.5 shrink-0">
                  <Palette
                    className="h-3.5 w-3.5 text-[#FF4D1C]"
                    aria-hidden="true"
                  />
                </div>
                <div className="flex flex-1 items-center justify-between gap-1.5">
                  {SKIN_LIST.map((item) => {
                    const isCurrent = item.id === skin;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={isCurrent}
                        onClick={() => setSkin(item.id)}
                        className={`flex flex-1 items-center justify-center gap-1.5 rounded-full border px-2 py-1.5 font-mono-tabular text-[9px] font-semibold tracking-[0.08em] uppercase transition-all duration-200 cursor-pointer ${
                          isCurrent
                            ? 'border-[#FF4D1C] bg-[#FF4D1C] text-[#F4F2EC] shadow-[0_4px_14px_-2px_rgba(255,77,28,0.65)]'
                            : skin === 'alabaster'
                              ? 'border-[#0E1015]/14 bg-[#0E1015]/6 text-[#0E1015] hover:border-[#FF4D1C]/50'
                              : 'border-[#F4F2EC]/14 bg-[#F4F2EC]/8 text-[#D8DDE8] hover:border-[#F4F2EC]/35'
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

        {/* Subtle Architectural Desktop Workspace Surface Below the Pill */}
        <div
          aria-hidden="true"
          className="mt-auto grid w-full max-w-[360px] grid-cols-3 gap-2 pt-5 opacity-75"
        >
          <div className="rounded-lg border border-[#F4F2EC]/8 bg-[#121621]/75 p-2.5">
            <div className="h-1.5 w-8 rounded-full bg-[#F4F2EC]/25" />
            <div className="mt-2 h-1 w-full rounded-full bg-[#F4F2EC]/10" />
            <div className="mt-1.5 h-1 w-3/4 rounded-full bg-[#F4F2EC]/8" />
          </div>
          <div className="rounded-lg border border-[#FF4D1C]/28 bg-[#141824]/85 p-2.5">
            <div className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D1C]" />
              <span className="h-1.5 w-10 rounded-full bg-[#F4F2EC]/35" />
            </div>
            <div className="mt-2 h-1 w-full rounded-full bg-[#FF4D1C]/25" />
            <div className="mt-1.5 h-1 w-2/3 rounded-full bg-[#F4F2EC]/10" />
          </div>
          <div className="rounded-lg border border-[#F4F2EC]/8 bg-[#121621]/75 p-2.5">
            <div className="h-1.5 w-9 rounded-full bg-[#F4F2EC]/25" />
            <div className="mt-2 h-1 w-5/6 rounded-full bg-[#F4F2EC]/10" />
            <div className="mt-1.5 h-1 w-1/2 rounded-full bg-[#F4F2EC]/8" />
          </div>
        </div>
      </div>

      {/* Bottom Interactive Mode Selector Bezel (Matches Card 01 Height & Visual Language) */}
      <div className="relative z-10 flex items-center justify-between gap-2 border-t border-[#F4F2EC]/10 bg-[#0E1118]/92 px-3 py-2 backdrop-blur-md">
        <div
          role="tablist"
          aria-label="Notch sandbox interactive modes"
          className="flex flex-1 flex-wrap items-center gap-1.5"
        >
          {MODES.map((item) => {
            const selected = item.id === mode;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setMode(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono-tabular text-[10px] tracking-[0.11em] uppercase transition-all duration-200 cursor-pointer ${
                  selected
                    ? 'border-[#FF4D1C]/80 bg-[#FF4D1C]/18 text-[#F4F2EC] shadow-[0_0_16px_-4px_rgba(255,77,28,0.65)]'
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
      </div>
    </div>
  );
}

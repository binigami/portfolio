'use client';

/*
 * Interactive Top-Edge Pill Sandbox for Section 05 / PRODUCT SURFACES (Stage 02: JUGAAD OS WEB).
 * Mirrors the real Jugaad OS HUD modules (SHELF, CLIPBOARD, OCR / SNIP, FOCUS, SKINS) plus a
 * miniature preview of the segmented floating glass taskbar along the bottom rim.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Clipboard,
  Pause,
  Play,
  RotateCcw,
  ScanText,
  Upload,
} from 'lucide-react';
import { ensureGsapRegistered, gsap, ScrollTrigger } from '@/lib/gsap';

export type NotchMode = 'shelf' | 'clipboard' | 'ocr' | 'focus' | 'skins';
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
  shelf: {
    id: 'shelf',
    label: 'SHELF',
    shortLabel: 'SHELF',
    width: 344,
    height: 92,
    radius: 24,
  },
  clipboard: {
    id: 'clipboard',
    label: 'CLIPBOARD',
    shortLabel: 'CLIP',
    width: 354,
    height: 108,
    radius: 24,
  },
  ocr: {
    id: 'ocr',
    label: 'OCR / SNIP',
    shortLabel: 'OCR',
    width: 352,
    height: 96,
    radius: 24,
  },
  focus: {
    id: 'focus',
    label: 'FOCUS',
    shortLabel: 'FOCUS',
    width: 300,
    height: 60,
    radius: 30,
  },
  skins: {
    id: 'skins',
    label: 'SKINS',
    shortLabel: 'SKINS',
    width: 344,
    height: 70,
    radius: 26,
  },
};

const PLAYABLE_MODES: ModeSpec[] = [
  ALL_MODES.shelf,
  ALL_MODES.clipboard,
  ALL_MODES.ocr,
  ALL_MODES.focus,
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
      'radial-gradient(ellipse 68% 58% at 50% 16%, rgba(255, 77, 28, 0.22) 0%, rgba(255, 77, 28, 0.05) 52%, transparent 78%)',
  },
  'ember-glass': {
    id: 'ember-glass',
    label: 'Ember',
    swatch: '#FF4D1C',
    pillClasses:
      'bg-[linear-gradient(135deg,rgba(255,77,28,0.34),rgba(20,13,16,0.9))] border-[#FF4D1C]/65 backdrop-blur-xl shadow-[0_20px_46px_-10px_rgba(255,77,28,0.55),inset_0_1px_0_rgba(255,175,145,0.3)]',
    textPrimary: 'text-[#FFF7F4]',
    textMuted: 'text-[#FFC2AE]',
    controlBg: 'bg-[#FF4D1C]/28 hover:bg-[#FF4D1C]/44 text-[#FFF7F4]',
    glowGradient:
      'radial-gradient(ellipse 76% 64% at 50% 18%, rgba(255, 77, 28, 0.42) 0%, rgba(255, 110, 58, 0.14) 50%, transparent 80%)',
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
      'radial-gradient(ellipse 70% 60% at 50% 16%, rgba(244, 242, 236, 0.22) 0%, rgba(255, 77, 28, 0.1) 48%, transparent 78%)',
  },
};

const SKIN_LIST: SkinVisual[] = [
  SKINS.obsidian,
  SKINS['ember-glass'],
  SKINS.alabaster,
];

const CLIPBOARD_ITEMS = [
  { id: 'clip-1', label: 'aes_gcm_seal(&key, &nonce)', meta: 'RUST · 4s ago' },
  { id: 'clip-2', label: '192.168.1.14:47110 / LAN', meta: 'SOCKET · 2m ago' },
] as const;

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
  const manualControlRef = useRef(false);

  const [mode, setMode] = useState<NotchMode>('shelf');
  const [skin, setSkin] = useState<NotchSkin>('obsidian');
  const [shelfStaged, setShelfStaged] = useState(false);
  const [copiedClipId, setCopiedClipId] = useState<string | null>(null);
  const [ocrPinned, setOcrPinned] = useState(false);
  const [timerRunning, setTimerRunning] = useState(true);
  const [secondsLeft, setSecondsLeft] = useState(INITIAL_FOCUS_SECONDS - 142);
  const [clockLabel, setClockLabel] = useState('09:41');

  const claimManualControl = useCallback(() => {
    manualControlRef.current = true;
  }, []);

  // Live taskbar clock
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

  // Live countdown when Focus mode is active
  useEffect(() => {
    if (mode !== 'focus' || !timerRunning) return undefined;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : INITIAL_FOCUS_SECONDS));
    }, 1000);
    return () => window.clearInterval(id);
  }, [mode, timerRunning]);

  // Auto-reset shelf confirmation
  useEffect(() => {
    if (!shelfStaged) return undefined;
    const id = window.setTimeout(() => setShelfStaged(false), 2100);
    return () => window.clearTimeout(id);
  }, [shelfStaged]);

  // Auto-reset clipboard confirmation
  useEffect(() => {
    if (!copiedClipId) return undefined;
    const id = window.setTimeout(() => setCopiedClipId(null), 1600);
    return () => window.clearTimeout(id);
  }, [copiedClipId]);

  // Subtle scroll-driven tour until visitor clicks any module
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

      let nextMode: NotchMode = 'shelf';
      let nextSkin: NotchSkin = 'obsidian';

      if (p < 0.25) {
        nextMode = 'shelf';
      } else if (p < 0.48) {
        nextMode = 'clipboard';
      } else if (p < 0.7) {
        nextMode = 'ocr';
      } else if (p < 0.85) {
        nextMode = 'focus';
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
      onUpdate: (self) => applyScrollProgress(self.progress),
    });

    applyScrollProgress(st.progress);

    return () => {
      st.kill();
    };
  }, []);

  // Springy GSAP Pill Morphing
  useEffect(() => {
    const pill = pillShellRef.current;
    const content = pillContentRef.current;
    const glow = ambientGlowRef.current;
    if (!pill) return;

    const spec = ALL_MODES[mode];
    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const hostWidth = rootRef.current?.clientWidth || window.innerWidth;
    const maxWidth = Math.min(spec.width, Math.max(240, hostWidth - 32));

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
      duration: 0.46,
      ease: 'back.out(1.25)',
      overwrite: 'auto',
    });

    if (content) {
      gsap.fromTo(
        content,
        { opacity: 0, y: 4 },
        {
          opacity: 1,
          y: 0,
          duration: 0.25,
          delay: 0.05,
          ease: 'power2.out',
          overwrite: 'auto',
        }
      );
    }

    if (glow) {
      gsap.fromTo(
        glow,
        { scale: 0.9, opacity: 0.65 },
        {
          scale: 1.05,
          opacity: 1,
          duration: 0.45,
          ease: 'power3.out',
          overwrite: 'auto',
        }
      );
    }
  }, [mode, skin]);

  const activeSkin = SKINS[skin];
  const timerProgress = 1 - secondsLeft / INITIAL_FOCUS_SECONDS;

  return (
    <div
      ref={rootRef}
      onClick={(e) => e.stopPropagation()}
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#090B10] select-none ${className}`}
    >
      {/* Subtle wallpaper depth wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 64% 52% at 22% 84%, rgba(56, 189, 248, 0.07) 0%, transparent 65%), radial-gradient(ellipse 58% 48% at 78% 76%, rgba(255, 77, 28, 0.09) 0%, transparent 68%)',
        }}
      />

      {/* Dynamic Ambient Radial Glow behind the Living Top-Edge Pill */}
      <div
        ref={ambientGlowRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-[background] duration-500"
        style={{ background: activeSkin.glowGradient }}
      />

      {/* Main Desktop Stage: Top-Edge Pill HUD + Quiet Desktop Space */}
      <div className="relative z-[5] flex flex-1 flex-col items-center justify-between px-5 pt-4 pb-16">
        {/* Living Top-Edge Pill */}
        <div className="flex flex-col items-center">
          <div
            ref={pillShellRef}
            style={{ width: 344, height: 92, borderRadius: 24 }}
            className={`relative flex items-center justify-center overflow-hidden border transition-colors duration-300 ${activeSkin.pillClasses}`}
          >
            <div
              ref={pillContentRef}
              className="flex h-full w-full items-center justify-between px-3.5"
            >
              {/* MODULE 1: SHELF */}
              {mode === 'shelf' && (
                <button
                  type="button"
                  onClick={() => {
                    claimManualControl();
                    setShelfStaged(true);
                  }}
                  className={`flex h-[70px] w-full items-center justify-between gap-3 rounded-2xl border border-dashed px-3.5 text-left transition-all duration-200 cursor-pointer ${
                    shelfStaged
                      ? 'border-[#FF4D1C] bg-[#FF4D1C]/16'
                      : skin === 'alabaster'
                        ? 'border-[#0E1015]/22 bg-[#0E1015]/5 hover:border-[#FF4D1C]/70'
                        : 'border-[#F4F2EC]/20 bg-[#F4F2EC]/4 hover:border-[#FF4D1C]/75'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#FF4D1C]/18 text-[#FF4D1C]">
                      {shelfStaged ? (
                        <Check className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Upload className="h-4 w-4" aria-hidden="true" />
                      )}
                    </span>
                    <div className="min-w-0 leading-tight">
                      <p
                        className={`truncate font-mono-tabular text-[10px] font-semibold tracking-[0.12em] uppercase ${activeSkin.textPrimary}`}
                      >
                        {shelfStaged ? 'STAGED · AES-256-GCM' : 'FILE SHELF'}
                      </p>
                      <p
                        className={`mt-1 truncate font-mono-tabular text-[9px] ${activeSkin.textMuted}`}
                      >
                        {shelfStaged
                          ? 'release_notes.pdf → Android LAN'
                          : 'Click to stage encrypted PC ↔ phone drop'}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#FF4D1C] px-2 py-0.5 font-mono-tabular text-[8.5px] font-semibold uppercase tracking-[0.1em] text-[#F4F2EC]">
                    {shelfStaged ? 'SENT' : 'DROP'}
                  </span>
                </button>
              )}

              {/* MODULE 2: CLIPBOARD */}
              {mode === 'clipboard' && (
                <div className="flex w-full flex-col gap-1.5 py-2">
                  {CLIPBOARD_ITEMS.map((entry) => {
                    const isCopied = copiedClipId === entry.id;
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => {
                          claimManualControl();
                          setCopiedClipId(entry.id);
                        }}
                        className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-1.5 text-left transition-colors cursor-pointer ${
                          isCopied
                            ? 'border-[#FF4D1C] bg-[#FF4D1C]/16'
                            : skin === 'alabaster'
                              ? 'border-[#0E1015]/12 bg-[#0E1015]/5 hover:border-[#FF4D1C]/50'
                              : 'border-[#F4F2EC]/12 bg-[#F4F2EC]/5 hover:border-[#FF4D1C]/55'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {isCopied ? (
                            <Check
                              className="h-3.5 w-3.5 shrink-0 text-[#FF4D1C]"
                              aria-hidden="true"
                            />
                          ) : (
                            <Clipboard
                              className="h-3.5 w-3.5 shrink-0 text-[#FF4D1C]"
                              aria-hidden="true"
                            />
                          )}
                          <span
                            className={`truncate font-mono-tabular text-[9.5px] ${activeSkin.textPrimary}`}
                          >
                            {entry.label}
                          </span>
                        </div>
                        <span
                          className={`shrink-0 font-mono-tabular text-[8px] uppercase ${activeSkin.textMuted}`}
                        >
                          {isCopied ? 'COPIED' : entry.meta}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* MODULE 3: OCR / SNIP */}
              {mode === 'ocr' && (
                <div className="flex w-full items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#FF4D1C]/45 bg-[#FF4D1C]/16 text-[#FF4D1C]">
                      <ScanText className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 leading-tight">
                      <p
                        className={`truncate font-mono-tabular text-[10px] font-semibold tracking-[0.11em] uppercase ${activeSkin.textPrimary}`}
                      >
                        {ocrPinned ? 'PIN SNIP · TEXT COPIED' : 'LOCAL OCR · PIN SNIP'}
                      </p>
                      <p
                        className={`mt-1 truncate font-mono-tabular text-[9px] ${activeSkin.textMuted}`}
                      >
                        {ocrPinned
                          ? 'Extracted 142 chars · 0 network calls'
                          : 'Win32 region capture + Dropper + Ruler'}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      claimManualControl();
                      setOcrPinned((v) => !v);
                    }}
                    className={`shrink-0 rounded-full px-3 py-1.5 font-mono-tabular text-[9px] font-semibold uppercase tracking-[0.12em] transition-colors cursor-pointer ${
                      ocrPinned
                        ? 'bg-[#FF4D1C] text-[#F4F2EC]'
                        : activeSkin.controlBg
                    }`}
                  >
                    {ocrPinned ? 'PINNED' : 'SNIP'}
                  </button>
                </div>
              )}

              {/* MODULE 4: FOCUS */}
              {mode === 'focus' && (
                <div className="relative flex w-full items-center justify-between gap-3">
                  <div className="leading-tight">
                    <p
                      className={`font-mono-tabular text-[16px] font-semibold leading-none tracking-[0.06em] ${activeSkin.textPrimary}`}
                    >
                      {formatTimer(secondsLeft)}
                    </p>
                    <p
                      className={`mt-1 font-mono-tabular text-[8.5px] tracking-[0.14em] uppercase ${activeSkin.textMuted}`}
                    >
                      {timerRunning ? 'FOCUS SESSION' : 'PAUSED'}
                    </p>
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

              {/* MODULE 5: SKINS */}
              {mode === 'skins' && (
                <div className="flex w-full items-center justify-between gap-1.5">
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
                            ? 'border-[#FF4D1C] bg-[#FF4D1C] text-[#F4F2EC]'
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
              )}
            </div>
          </div>
        </div>

        {/* Quiet Desktop Center Preview: Radial Dock + Subtle Miniature Segmented Glass Taskbar */}
        <div
          aria-hidden="true"
          className="flex w-full max-w-[480px] flex-col items-center gap-6"
        >
          {/* Minimal Desktop Radial Utility Ring */}
          <div className="flex items-center justify-center gap-6 opacity-75">
            <div className="rounded-xl border border-white/8 bg-[#10141E]/75 px-3.5 py-2.5 font-mono-tabular text-[9px] text-[#94A3B8]">
              <div className="text-[#F4F2EC] font-medium">DROPPER</div>
              <div className="mt-1 text-[#FF4D1C]">#FF4D1C</div>
            </div>
            <div className="rounded-xl border border-white/8 bg-[#10141E]/75 px-3.5 py-2.5 font-mono-tabular text-[9px] text-[#94A3B8]">
              <div className="text-[#F4F2EC] font-medium">RULER</div>
              <div className="mt-1">344 × 92 px</div>
            </div>
          </div>

          {/* Miniature Preview of the Segmented Floating Glass Taskbar */}
          <div className="flex w-full items-center justify-center gap-2">
            <div className="flex items-center gap-1.5 rounded-full border border-white/12 bg-[#0E121B]/80 px-2.5 py-1.5 backdrop-blur-md">
              <span className="h-2 w-2 rounded-full bg-[#FF4D1C]" />
              <span className="h-1.5 w-6 rounded-full bg-white/25" />
            </div>

            <div className="flex items-center gap-2 rounded-full border border-white/14 bg-[#0E121B]/86 px-4 py-1.5 backdrop-blur-md">
              {[0, 1, 2, 3, 4].map((slot) => (
                <span
                  key={slot}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    slot === 2 ? 'w-6 bg-[#FF4D1C]' : 'w-2 bg-white/26'
                  }`}
                />
              ))}
            </div>

            <div className="hidden sm:flex items-center gap-2 rounded-full border border-white/12 bg-[#0E121B]/80 px-3 py-1.5 font-mono-tabular text-[9px] text-[#9AA2B5] backdrop-blur-md">
              <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
              <span>{clockLabel}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Single Minimal Bottom-Left Segmented Module Switch (Matching Stage 01) */}
      <div
        role="tablist"
        aria-label="Jugaad OS top-edge pill modules"
        className="absolute bottom-4 left-4 right-4 sm:right-auto z-10 inline-flex flex-wrap items-center gap-0.5 rounded-full border border-white/12 bg-[#0B0E15]/84 p-1 backdrop-blur-md"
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
              className={`rounded-full px-2.5 py-1 font-mono-tabular text-[9.5px] sm:text-[10px] tracking-[0.11em] uppercase transition-colors duration-200 cursor-pointer ${
                selected
                  ? 'bg-[#FF4D1C] text-[#F4F2EC]'
                  : 'text-[#8E96AA] hover:text-[#F4F2EC]'
              }`}
            >
              <span className="hidden sm:inline">{item.label}</span>
              <span className="sm:hidden">{item.shortLabel}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import dynamic from 'next/dynamic';
import { ARCH_LAYERS } from '@/components/ArchitectureStackCanvas';
import { useSmoothScroll } from '@/components/SmoothScrollProvider';
import { useTheme } from '@/components/ThemeProvider';
import { site } from '@/data/portfolio';
import { ensureGsapRegistered, gsap, ScrollTrigger, useGSAP } from '@/lib/gsap';

const ArchitectureStackCanvas = dynamic(
  () => import('@/components/ArchitectureStackCanvas'),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center">
        <span className="font-mono-tabular text-[10px] tracking-[0.18em] uppercase text-[var(--ink-muted)]">
          INITIALIZING 3D STACK…
        </span>
      </div>
    ),
  }
);

type ActPhase = 'monolith' | 'inspect' | 'dive';

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

function getLayerIndexForProgress(p: number): number | null {
  if (p < 0.16 || p >= 0.82) return null;
  const local = (p - 0.16) / (0.82 - 0.16);
  return Math.min(3, Math.max(0, Math.floor(local * 4)));
}

function getActForProgress(p: number): ActPhase {
  if (p < 0.16) return 'monolith';
  if (p < 0.82) return 'inspect';
  return 'dive';
}

function subscribeReducedMotion(callback: () => void) {
  if (typeof window === 'undefined') return () => {};
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  mq.addEventListener('change', callback);
  return () => mq.removeEventListener('change', callback);
}

function getReducedMotionSnapshot(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export default function ArchitectureCanvasSection() {
  const { theme } = useTheme();
  const { scrollTo } = useSmoothScroll();

  const sectionRef = useRef<HTMLElement>(null);
  const progressRef = useRef(0);
  const scrollTriggerRef = useRef<ScrollTrigger | null>(null);

  // Direct DOM refs for 60fps Act III #020305 cinema crossfade without React re-renders
  const voidBackdropRef = useRef<HTMLDivElement>(null);
  const hudLayerRef = useRef<HTMLDivElement>(null);
  const diveCaptionRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLSpanElement>(null);

  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    () => false
  );

  const [activeLayerIndex, setActiveLayerIndex] = useState<number | null>(0);
  const [hoveredLayerIndex, setHoveredLayerIndex] = useState<number | null>(
    null
  );
  const [actPhase, setActPhase] = useState<ActPhase>('monolith');
  const [displayPct, setDisplayPct] = useState(0);

  // Reset direct DOM transition styles when reduced-motion is enabled
  useEffect(() => {
    if (reducedMotion) {
      progressRef.current = 0.5;
      if (voidBackdropRef.current) voidBackdropRef.current.style.opacity = '0';
      if (hudLayerRef.current) {
        hudLayerRef.current.style.opacity = '1';
        hudLayerRef.current.style.transform = 'translate3d(0,0,0)';
      }
      if (diveCaptionRef.current) diveCaptionRef.current.style.opacity = '0';
    }
  }, [reducedMotion]);

  // Pinned 3-Act ScrollTrigger Choreography on BOTH Desktop (>=768px) and Mobile (<768px)
  useGSAP(
    () => {
      ensureGsapRegistered();
      const section = sectionRef.current;
      if (!section) return;

      const mm = gsap.matchMedia();

      const bindPinnedChoreography = (endDistance: string, scrubVal: number) => {
        let lastPct = -1;
        let lastLayer: number | null | undefined = undefined;
        let lastAct: ActPhase | undefined = undefined;

        const applyDiveVisuals = (p: number) => {
          const voidOpacity = smoothstep(0.82, 0.97, p);
          if (voidBackdropRef.current) {
            voidBackdropRef.current.style.opacity = voidOpacity.toFixed(3);
          }

          const hudFade = 1 - smoothstep(0.81, 0.9, p);
          if (hudLayerRef.current) {
            hudLayerRef.current.style.opacity = hudFade.toFixed(3);
            const shiftY = (1 - hudFade) * -18;
            hudLayerRef.current.style.transform = `translate3d(0, ${shiftY.toFixed(1)}px, 0)`;
          }

          const capIn = smoothstep(0.84, 0.9, p);
          const capOut = 1 - smoothstep(0.95, 1.0, p);
          if (diveCaptionRef.current) {
            diveCaptionRef.current.style.opacity = (capIn * capOut).toFixed(3);
          }

          if (progressBarRef.current) {
            progressBarRef.current.style.transform = `scaleX(${clamp01(p).toFixed(4)})`;
          }
        };

        const st = ScrollTrigger.create({
          trigger: section,
          start: 'top top',
          end: endDistance,
          pin: true,
          scrub: scrubVal,
          anticipatePin: 1,
          refreshPriority: 5,
          onUpdate: (self) => {
            const p = self.progress;
            progressRef.current = p;
            applyDiveVisuals(p);

            const pct = Math.round(p * 100);
            if (pct !== lastPct) {
              lastPct = pct;
              setDisplayPct(pct);
            }

            const nextAct = getActForProgress(p);
            if (nextAct !== lastAct) {
              lastAct = nextAct;
              setActPhase(nextAct);
            }

            const nextLayer = getLayerIndexForProgress(p);
            if (nextLayer !== lastLayer) {
              lastLayer = nextLayer;
              setActiveLayerIndex(nextLayer);
            }
          },
        });

        scrollTriggerRef.current = st;
        applyDiveVisuals(st.progress);

        return () => {
          scrollTriggerRef.current = null;
          st.kill();
        };
      };

      // Desktop (>=768px): Exact original timings (end: +=300%, scrub: 0.7)
      mm.add(
        '(min-width: 768px) and (prefers-reduced-motion: no-preference)',
        () => bindPinnedChoreography('+=300%', 0.7)
      );

      // Mobile (<768px): Full parity pinned 3-Act stack (end: +=200%, snappier scrub: 0.45)
      mm.add(
        '(max-width: 767px) and (prefers-reduced-motion: no-preference)',
        () => bindPinnedChoreography('+=200%', 0.45)
      );

      return () => {
        mm.revert();
      };
    },
    { scope: sectionRef }
  );

  const handleSelectLayer = useCallback(
    (idx: number) => {
      const targetLayer = ARCH_LAYERS[idx];
      if (!targetLayer) return;

      const st = scrollTriggerRef.current;
      if (!reducedMotion && st) {
        const targetY = st.start + (st.end - st.start) * targetLayer.scrollTarget;
        scrollTo(targetY, 0);
        return;
      }

      setActiveLayerIndex(idx);
    },
    [reducedMotion, scrollTo]
  );

  const resolvedActiveLayer = reducedMotion
    ? (activeLayerIndex ?? 0)
    : activeLayerIndex;
  const resolvedActPhase: ActPhase = reducedMotion ? 'inspect' : actPhase;

  const effectiveHighlightIdx =
    hoveredLayerIndex !== null ? hoveredLayerIndex : resolvedActiveLayer;

  const mobileDisplayLayer = ARCH_LAYERS[effectiveHighlightIdx ?? 0] ?? ARCH_LAYERS[0];

  const actLabel =
    resolvedActPhase === 'monolith'
      ? 'ACT I · UNIFIED MONOLITH'
      : resolvedActPhase === 'inspect'
        ? `ACT II · LAYER ${String((effectiveHighlightIdx ?? 0) + 1).padStart(2, '0')} / 04`
        : 'ACT III · CORE DIVE';

  return (
    <section
      id="architecture"
      ref={sectionRef}
      data-theme-surface={theme}
      className={`relative w-full overflow-x-clip border-t border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink)] ${
        reducedMotion
          ? 'py-20 sm:py-24'
          : 'h-[100svh] min-h-[600px] md:min-h-[680px]'
      }`}
    >
      {/* Architectural Grid Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-arch-grid opacity-55"
      />

      {/* Subtle Ambient Radial Stage Wash (Theme-Aware) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            theme === 'dark'
              ? 'radial-gradient(ellipse 62% 58% at 68% 50%, rgba(255, 77, 28, 0.08) 0%, rgba(16, 20, 30, 0.35) 48%, rgba(10, 11, 14, 0.92) 100%)'
              : 'radial-gradient(ellipse 62% 58% at 68% 50%, rgba(255, 77, 28, 0.06) 0%, rgba(244, 242, 236, 0.15) 50%, rgba(236, 233, 224, 0.72) 100%)',
        }}
      />

      {/* Act III Cinema Crossfade Scrim into #020305 (Starry Void of Section 04 / WORK) */}
      <div
        ref={voidBackdropRef}
        aria-hidden="true"
        style={{ opacity: 0 }}
        className="pointer-events-none absolute inset-0 z-[2] bg-[#020305] will-change-[opacity]"
      />

      {/* Full-Stage 3D Exploded Stack Canvas (Pinned on BOTH Desktop & Mobile; static container on reduced motion) */}
      {!reducedMotion && (
        <div
          data-cursor="SCRUB"
          className="absolute inset-0 z-[5] h-full w-full pointer-events-none md:pointer-events-auto"
        >
          <ArchitectureStackCanvas
            progressRef={progressRef}
            activeLayerIndex={resolvedActiveLayer}
            hoveredLayerIndex={hoveredLayerIndex}
            sectionRef={sectionRef}
            theme={theme}
            compactMode={false}
          />
        </div>
      )}

      {/* Act III Centered Cinema Transition Caption */}
      {!reducedMotion && (
        <div
          ref={diveCaptionRef}
          aria-hidden="true"
          style={{ opacity: 0 }}
          className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-end pb-16 text-center will-change-[opacity]"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-[#F4F2EC]/18 bg-[#020305]/82 px-4 py-1.5 font-mono-tabular text-[10px] tracking-[0.2em] uppercase text-[#F4F2EC] backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D1C] animate-pulse" />
            <span>ENTERING 04 / ENGINEERED SYSTEMS</span>
          </span>
        </div>
      )}

      {/* Editorial HUD & Synced Layer Specification Overlay */}
      <div
        ref={hudLayerRef}
        className={`relative z-10 mx-auto flex w-full max-w-[1440px] flex-col justify-between px-4 sm:px-10 will-change-[opacity,transform] ${
          reducedMotion
            ? 'gap-7'
            : 'h-full pt-18 pb-4 md:pt-24 md:pb-9 pointer-events-none'
        }`}
      >
        {/* Top Row: Section Header + Live Telemetry Pill */}
        <div className="flex flex-wrap items-start justify-between gap-2 md:gap-4">
          <div className="max-w-xl space-y-1 md:space-y-2">
            <div className="flex items-center gap-2 font-mono-tabular text-[10px] md:text-[11px] tracking-[0.18em] uppercase text-[var(--ink-muted)]">
              <span className="font-semibold text-[#FF4D1C]">03</span>
              <span>/</span>
              <span>ARCHITECTURE</span>
              <span className="hidden sm:inline opacity-35">·</span>
              <span className="hidden sm:inline text-[var(--ink-secondary)]">
                4-TIER SYSTEM STACK
              </span>
            </div>
            <h2 className="font-display text-[clamp(1.85rem,4.6vw,4.15rem)] uppercase leading-[0.92] text-[var(--ink)]">
              Exploded Stack
            </h2>
            <p className="hidden md:block max-w-md text-xs sm:text-sm leading-relaxed text-[var(--ink-secondary)]">
              {site.bio}
            </p>
          </div>

          {!reducedMotion && (
            <div className="flex items-center gap-2 rounded-full border border-[var(--hairline)] bg-[var(--surface-glass)] px-3 py-1 md:px-3.5 md:py-1.5 font-mono-tabular text-[9.5px] md:text-[10px] tracking-[0.14em] uppercase backdrop-blur-md">
              <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D1C]" />
              <span className="text-[var(--ink-secondary)]">{actLabel}</span>
              <span className="opacity-25">|</span>
              <span className="w-7 text-right font-semibold text-[#FF4D1C]">
                {String(displayPct).padStart(2, '0')}%
              </span>
            </div>
          )}
        </div>

        {/* Reduced-Motion Fallback Canvas */}
        {reducedMotion && (
          <div className="relative h-[340px] sm:h-[390px] w-full overflow-hidden rounded-2xl border border-[var(--hairline-strong)] bg-[#0A0C12]">
            <ArchitectureStackCanvas
              progressRef={progressRef}
              activeLayerIndex={resolvedActiveLayer}
              hoveredLayerIndex={hoveredLayerIndex}
              sectionRef={sectionRef}
              theme={theme}
              compactMode={true}
            />
          </div>
        )}

        {/* MOBILE (<768px) BOTTOM ACTIVE-LAYER READOUT CARD (Framed cleanly below top 52% 3D stack) */}
        {!reducedMotion && (
          <div className="pointer-events-auto mt-auto md:hidden space-y-2.5">
            <div className="relative overflow-hidden rounded-2xl border border-[var(--hairline-strong)] bg-[var(--surface-glass)] p-4 backdrop-blur-xl shadow-[0_18px_42px_-18px_rgba(0,0,0,0.45)]">
              <span
                aria-hidden="true"
                className="absolute inset-y-0 left-0 w-[3px]"
                style={{ backgroundColor: mobileDisplayLayer.rimHex }}
              />
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-mono-tabular text-[11px] font-semibold tracking-[0.14em] uppercase">
                  <span style={{ color: mobileDisplayLayer.rimHex }}>
                    {mobileDisplayLayer.index}
                  </span>
                  <span className="opacity-35">/</span>
                  <span className="text-[var(--ink)]">
                    {mobileDisplayLayer.name}
                  </span>
                </div>
                <span className="font-mono-tabular text-[10px] tracking-[0.14em] text-[var(--ink-muted)]">
                  {mobileDisplayLayer.code}
                </span>
              </div>

              <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                {mobileDisplayLayer.description}
              </p>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {mobileDisplayLayer.techs.map((tech) => (
                  <span
                    key={tech}
                    className="rounded-md border border-[var(--hairline)] bg-[var(--chip-elevated-bg)] px-2 py-0.5 font-mono-tabular text-[10px] text-[var(--ink)]"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>

            {/* Compact 4-Layer Quick Jump Bar */}
            <div className="grid grid-cols-4 gap-1.5">
              {ARCH_LAYERS.map((layer, idx) => {
                const isSelected = (effectiveHighlightIdx ?? 0) === idx;
                return (
                  <button
                    key={layer.id}
                    type="button"
                    onClick={() => handleSelectLayer(idx)}
                    className={`rounded-lg border px-2 py-1.5 text-center font-mono-tabular text-[9.5px] font-semibold tracking-[0.12em] uppercase transition-colors backdrop-blur-md cursor-pointer ${
                      isSelected
                        ? 'border-[#FF4D1C]/80 bg-[#FF4D1C]/18 text-[var(--ink)]'
                        : 'border-[var(--hairline)] bg-[var(--surface-glass)] text-[var(--ink-muted)]'
                    }`}
                  >
                    {layer.code}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* DESKTOP (>=768px) & REDUCED-MOTION LEFT EDITORIAL 4-ROW LEDGER */}
        <div
          className={`flex-col gap-3 ${
            reducedMotion
              ? 'flex w-full'
              : 'hidden md:flex pointer-events-auto my-auto w-full max-w-[470px] lg:max-w-[500px]'
          }`}
        >
          <div
            role="list"
            aria-label="Four-tier local-first architecture stack"
            className="flex flex-col gap-2"
          >
            {ARCH_LAYERS.map((layer, idx) => {
              const isSelected = effectiveHighlightIdx === idx;
              const indicatorColor = layer.rimHex;

              return (
                <button
                  key={layer.id}
                  type="button"
                  onClick={() => handleSelectLayer(idx)}
                  onMouseEnter={() => {
                    if (!reducedMotion) setHoveredLayerIndex(idx);
                  }}
                  onMouseLeave={() => {
                    if (!reducedMotion) setHoveredLayerIndex(null);
                  }}
                  onFocus={() => {
                    if (!reducedMotion) setHoveredLayerIndex(idx);
                  }}
                  onBlur={() => {
                    if (!reducedMotion) setHoveredLayerIndex(null);
                  }}
                  aria-expanded={isSelected}
                  data-cursor="INSPECT"
                  className={`group relative w-full overflow-hidden rounded-xl border text-left transition-all duration-300 backdrop-blur-md cursor-pointer ${
                    isSelected
                      ? 'border-[var(--hairline-strong)] bg-[var(--surface-glass)] shadow-[0_18px_38px_-22px_rgba(0,0,0,0.45)]'
                      : 'border-[var(--hairline)] bg-[var(--surface-glass)]/65 hover:border-[var(--hairline-strong)] hover:bg-[var(--surface-glass)]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-0 left-0 w-[3px] transition-opacity duration-300"
                    style={{
                      backgroundColor: indicatorColor,
                      opacity: isSelected ? 1 : 0.16,
                    }}
                  />

                  <div className="px-4 py-3 sm:px-5 sm:py-3.5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="font-mono-tabular text-[11px] font-semibold tracking-[0.14em]"
                          style={{
                            color: isSelected
                              ? indicatorColor
                              : 'var(--ink-muted)',
                          }}
                        >
                          {layer.index}
                        </span>
                        <span className="font-mono-tabular text-[10px] opacity-35">
                          /
                        </span>
                        <span className="truncate font-mono-tabular text-xs sm:text-[13px] font-semibold tracking-[0.12em] uppercase text-[var(--ink)]">
                          {layer.name}
                        </span>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <span
                          aria-hidden="true"
                          className="h-2 w-2 rounded-full transition-transform duration-300"
                          style={{
                            backgroundColor: indicatorColor,
                            transform: isSelected ? 'scale(1.15)' : 'scale(0.75)',
                            opacity: isSelected ? 1 : 0.35,
                          }}
                        />
                        <span className="font-mono-tabular text-[10px] tracking-[0.14em] text-[var(--ink-muted)]">
                          {layer.code}
                        </span>
                      </div>
                    </div>

                    <div
                      className={`grid transition-[grid-template-rows,opacity,margin] duration-300 ease-out ${
                        isSelected
                          ? 'mt-2.5 grid-rows-[1fr] opacity-100'
                          : 'mt-0 grid-rows-[0fr] opacity-0'
                      }`}
                    >
                      <div className="overflow-hidden">
                        <p className="text-[11px] font-medium text-[var(--ink-muted)]">
                          {layer.subtitle}
                        </p>
                        <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                          {layer.description}
                        </p>
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {layer.techs.map((tech) => (
                            <span
                              key={tech}
                              className="rounded-md border border-[var(--hairline)] bg-[var(--chip-elevated-bg)] px-2 py-0.5 font-mono-tabular text-[10px] text-[var(--ink)]"
                            >
                              {tech}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom Scrub Progress Hairline (Desktop Pinned) */}
        {!reducedMotion && (
          <div className="hidden md:flex items-center justify-between gap-6">
            <div className="flex items-center gap-3 font-mono-tabular text-[10px] tracking-[0.16em] uppercase text-[var(--ink-muted)]">
              <span
                className={
                  resolvedActPhase === 'monolith'
                    ? 'text-[#FF4D1C] font-semibold'
                    : ''
                }
              >
                01 MONOLITH
              </span>
              <span className="opacity-30">→</span>
              <span
                className={
                  resolvedActPhase === 'inspect'
                    ? 'text-[#FF4D1C] font-semibold'
                    : ''
                }
              >
                02 EXPLODE &amp; INSPECT
              </span>
              <span className="opacity-30">→</span>
              <span
                className={
                  resolvedActPhase === 'dive'
                    ? 'text-[#FF4D1C] font-semibold'
                    : ''
                }
              >
                03 CORE DIVE
              </span>
            </div>

            <div className="relative h-[2px] w-48 overflow-hidden rounded-full bg-[var(--hairline)]">
              <span
                ref={progressBarRef}
                style={{ transform: 'scaleX(0)' }}
                className="block h-full w-full origin-left bg-[#FF4D1C] will-change-transform"
              />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

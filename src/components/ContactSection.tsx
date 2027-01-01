'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUp, ArrowUpRight, Check, Copy, Mail } from 'lucide-react';
import ContactBackgroundCanvas, {
  type ContactCanvasHandle,
} from '@/components/ContactBackgroundCanvas';
import Magnet from '@/components/Magnet';
import OrigamiEmblemCanvas, {
  type OrigamiEmblemHandle,
} from '@/components/OrigamiEmblemCanvas';
import { useSmoothScroll } from '@/components/SmoothScrollProvider';
import { useTheme } from '@/components/ThemeProvider';
import { site } from '@/data/portfolio';
import { ensureGsapRegistered, gsap, ScrollTrigger } from '@/lib/gsap';

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};
const easeInCubic = (t: number) => t * t * t;
const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;

/** Actual ASCII binary for "binigami" + "RESILIENT SYSTEMS" */
const BINIGAMI_BYTES = [
  '01100010', // b
  '01101001', // i
  '01101110', // n
  '01101001', // i
  '01100111', // g
  '01100001', // a
  '01101101', // m
  '01101001', // i
  '00101110', // .
  '01010010', // R
  '01000101', // E
  '01010011', // S
  '01001001', // I
  '01001100', // L
  '01001001', // I
  '01000101', // E
  '01001110', // N
  '01010100', // T
  '01010011', // S
  '01011001', // Y
  '01010011', // S
  '01010100', // T
  '01000101', // E
  '01001101', // M
  '01010011', // S
] as const;

const BINARY_STRIPE_STREAM = [...BINIGAMI_BYTES, ...BINIGAMI_BYTES];

const IMPACT_BEAM_BYTES =
  '01100010 01101001 01101110 01101001 01100111 01100001 01101101 01101001 01010010 01000101 01010011';

interface HeadlineWordDef {
  id: string;
  text: string;
  line: 1 | 2;
  ember?: boolean;
  startIndex: number;
}

const HEADLINE_WORDS: HeadlineWordDef[] = [
  { id: 'lets', text: "LET'S", line: 1, ember: true, startIndex: 0 },
  { id: 'build', text: 'BUILD', line: 1, startIndex: 5 },
  { id: 'resilient', text: 'RESILIENT', line: 2, startIndex: 10 },
  { id: 'systems', text: 'SYSTEMS.', line: 2, startIndex: 19 },
];

const TOTAL_HEADLINE_CHARS = HEADLINE_WORDS.reduce(
  (sum, w) => sum + w.text.length,
  0
);

const IMPACT_SPARKS = [
  { bit: '1', top: '8%', left: '2px', delay: 0 },
  { bit: '0', top: '28%', left: '14px', delay: 0.02 },
  { bit: '1', top: '52%', left: '4px', delay: 0.01 },
  { bit: '0', top: '74%', left: '18px', delay: 0.03 },
  { bit: '1', top: '88%', left: '6px', delay: 0.015 },
] as const;

export default function ContactSection() {
  const { scrollTo } = useSmoothScroll();
  const { theme } = useTheme();
  const sectionRef = useRef<HTMLElement>(null);
  const eyebrowRef = useRef<HTMLDivElement>(null);
  const headlineWrapRef = useRef<HTMLDivElement>(null);
  const bioRef = useRef<HTMLParagraphElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);
  const footerRef = useRef<HTMLElement>(null);
  const pedestalAnchorRef = useRef<HTMLDivElement>(null);
  const pedestalChromeRef = useRef<HTMLDivElement>(null);
  const dragZoneRef = useRef<HTMLDivElement>(null);

  // Binary + Origami choreography DOM refs (60fps zero-re-render ScrollTrigger control)
  const binaryStageRef = useRef<HTMLDivElement>(null);
  const binaryTrackRef = useRef<HTMLDivElement>(null);
  const binaryWhisperRef = useRef<HTMLDivElement>(null);
  const centerTagRef = useRef<HTMLDivElement>(null);
  const centerPctRef = useRef<HTMLSpanElement>(null);
  const impactBeamRef = useRef<HTMLDivElement>(null);
  const impactFlashRef = useRef<HTMLDivElement>(null);
  const impactSparksRef = useRef<HTMLDivElement>(null);

  // Per-character headline refs for deterministic crash-decode & zero-jitter hover-to-binary
  const glyphRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const bitRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const hoveredWordIdRef = useRef<string | null>(null);
  const hoverIntervalRef = useRef<number | null>(null);
  const decodeTimersRef = useRef<number[]>([]);
  const impactFiredRef = useRef<boolean>(false);
  const landedRef = useRef<boolean>(false);

  const canvasRef = useRef<ContactCanvasHandle>(null);
  const origamiRef = useRef<OrigamiEmblemHandle>(null);
  const progressRef = useRef<number>(0);

  const [copied, setCopied] = useState(false);
  const [isLanded, setIsLanded] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const handleCopy = useCallback(
    async (e: React.MouseEvent<HTMLButtonElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      canvasRef.current?.triggerEmberRipple(
        rect.left + rect.width / 2,
        rect.top + rect.height / 2
      );
      origamiRef.current?.triggerCopyPulse();

      try {
        await navigator.clipboard.writeText(site.email);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2200);
      } catch {
        window.location.href = `mailto:${site.email}`;
      }
    },
    []
  );

  const clearHoverEffects = useCallback(() => {
    if (hoverIntervalRef.current !== null) {
      window.clearInterval(hoverIntervalRef.current);
      hoverIntervalRef.current = null;
    }
    decodeTimersRef.current.forEach((id) => window.clearTimeout(id));
    decodeTimersRef.current = [];
    hoveredWordIdRef.current = null;
  }, []);

  /** Lock all headline characters cleanly back to their exact final text */
  const lockAllHeadlineChars = useCallback(() => {
    for (let i = 0; i < TOTAL_HEADLINE_CHARS; i++) {
      const glyph = glyphRefs.current[i];
      const bit = bitRefs.current[i];
      if (glyph) glyph.style.opacity = '1';
      if (bit) bit.style.opacity = '0';
    }
  }, []);

  /** Act 4: Smoothly scramble a hovered word into crisp 0s/1s with ZERO layout shift */
  const startWordBinaryScramble = useCallback(
    (word: HeadlineWordDef) => {
      if (!landedRef.current) return;
      if (
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        return;
      }

      clearHoverEffects();
      lockAllHeadlineChars();
      hoveredWordIdRef.current = word.id;

      let tick = 0;
      const paintBits = () => {
        tick += 1;
        for (let offset = 0; offset < word.text.length; offset++) {
          const idx = word.startIndex + offset;
          const glyph = glyphRefs.current[idx];
          const bit = bitRefs.current[idx];
          if (glyph) glyph.style.opacity = '0';
          if (bit) {
            bit.style.opacity = '1';
            bit.textContent =
              (tick + offset * 3 + word.startIndex) % 2 === 0 ? '0' : '1';
          }
        }
      };

      paintBits();
      hoverIntervalRef.current = window.setInterval(paintBits, 62);
    },
    [clearHoverEffects, lockAllHeadlineChars]
  );

  /** Act 4: Deterministically decode hovered word left-to-right back into crisp typography */
  const stopWordBinaryScramble = useCallback(
    (word: HeadlineWordDef) => {
      if (hoverIntervalRef.current !== null) {
        window.clearInterval(hoverIntervalRef.current);
        hoverIntervalRef.current = null;
      }
      hoveredWordIdRef.current = null;
      decodeTimersRef.current.forEach((id) => window.clearTimeout(id));
      decodeTimersRef.current = [];

      if (!landedRef.current) return;

      for (let offset = 0; offset < word.text.length; offset++) {
        const idx = word.startIndex + offset;
        const timerId = window.setTimeout(() => {
          if (hoveredWordIdRef.current === word.id) return;
          const glyph = glyphRefs.current[idx];
          const bit = bitRefs.current[idx];
          if (glyph) glyph.style.opacity = '1';
          if (bit) bit.style.opacity = '0';
        }, offset * 24);
        decodeTimersRef.current.push(timerId);
      }
    },
    []
  );

  /** Touch-friendly word tap pulse in Act 4 */
  const handleWordClick = useCallback(
    (word: HeadlineWordDef) => {
      if (!landedRef.current) return;
      startWordBinaryScramble(word);
      const timerId = window.setTimeout(() => {
        stopWordBinaryScramble(word);
      }, 280);
      decodeTimersRef.current.push(timerId);
    },
    [startWordBinaryScramble, stopWordBinaryScramble]
  );

  // Deterministic 4-Act Binary + Origami DOM choreography synced 1:1 with progressRef (0 -> 1)
  const applyDesktopDOM = useCallback(
    (p: number) => {
      const binaryStage = binaryStageRef.current;
      const binaryTrack = binaryTrackRef.current;
      const binaryWhisper = binaryWhisperRef.current;
      const centerTag = centerTagRef.current;
      const centerPct = centerPctRef.current;
      const impactBeam = impactBeamRef.current;
      const impactFlash = impactFlashRef.current;
      const impactSparks = impactSparksRef.current;
      const eyebrow = eyebrowRef.current;
      const headlineWrap = headlineWrapRef.current;
      const bio = bioRef.current;
      const cta = ctaRef.current;
      const footer = footerRef.current;
      const pedChrome = pedestalChromeRef.current;

      // Cancel any Act 4 hover scramble cleanly if user scrubs back below 0.86
      if (p < 0.86 && hoveredWordIdRef.current !== null) {
        clearHoverEffects();
      }

      // -----------------------------------------------------------------------
      // ACT 1 (0.00 -> 0.36) & ACT 2 (0.36 -> 0.56): UPPER BINARY STRIPE
      // Scrolls gently left during center assembly, then rockets off-screen LEFT
      // as the origami crane banks and flies off-screen RIGHT.
      // -----------------------------------------------------------------------
      if (binaryStage && binaryTrack) {
        const enterAlpha = smoothstep(0.0, 0.05, p);
        const exitT = easeInCubic(clamp01((p - 0.36) / 0.2));
        const exitFade = 1 - smoothstep(0.49, 0.56, p);
        const stageAlpha = enterAlpha * exitFade;

        gsap.set(binaryStage, {
          opacity: stageAlpha,
          xPercent: -exitT * 118,
          scaleX: 1 + exitT * 0.2,
          force3D: true,
        });
        binaryStage.style.filter =
          exitT > 0.08 ? `blur(${(exitT * 3.5).toFixed(1)}px)` : '';

        // Continuous leftward binary bit scroll during Act 1 + boost in Act 2
        const streamShiftPx = -(p * 520 + exitT * 260);
        gsap.set(binaryTrack, { x: streamShiftPx, force3D: true });
      }

      if (binaryWhisper) {
        const whisperAlpha =
          smoothstep(0.01, 0.06, p) * (1 - smoothstep(0.32, 0.37, p));
        gsap.set(binaryWhisper, {
          opacity: whisperAlpha,
          y: (1 - smoothstep(0.01, 0.06, p)) * 8,
        });
      }

      // Act 1 bottom-center brand whisper: 02 // ORIGAMI · BINARY + ORIGAMI = BINIGAMI.
      if (centerTag) {
        const tagAlpha =
          smoothstep(0.0, 0.04, p) * (1 - smoothstep(0.33, 0.38, p));
        gsap.set(centerTag, {
          opacity: tagAlpha,
          y: (1 - smoothstep(0.0, 0.06, p)) * 14,
        });
      }
      if (centerPct) {
        const pct = Math.round(clamp01((p - 0.04) / (0.33 - 0.04)) * 100);
        centerPct.textContent = `${String(pct).padStart(2, '0')}%`;
      }

      // -----------------------------------------------------------------------
      // ACT 3 (0.56 -> 0.88): BINARY RE-ENTRY BEAM & CRASH-INTO-HEADLINE
      // -----------------------------------------------------------------------
      if (p < 0.56) {
        impactFiredRef.current = false;
      } else if (p >= 0.645 && p < 0.8 && !impactFiredRef.current) {
        impactFiredRef.current = true;
        const rect = headlineWrap?.getBoundingClientRect();
        if (rect && rect.width > 0) {
          canvasRef.current?.triggerEmberRipple(
            rect.left + 16,
            rect.top + rect.height * 0.45
          );
        }
      }

      // Condensed high-velocity binary beam rocketing in from left edge (0.56 -> 0.74)
      if (impactBeam) {
        const beamIn = easeOutCubic(clamp01((p - 0.56) / 0.1));
        const beamCompress = smoothstep(0.65, 0.75, p);
        const beamAlpha =
          smoothstep(0.56, 0.59, p) * (1 - smoothstep(0.68, 0.76, p));
        gsap.set(impactBeam, {
          opacity: beamAlpha,
          xPercent: -108 + beamIn * 108 + beamCompress * 12,
          scaleX: 1.24 - beamIn * 0.24 - beamCompress * 0.25,
          force3D: true,
        });
      }

      // Kinetic Ember impact flash line + bit sparks along left edge of headline (0.64 -> 0.78)
      const flashEnvelope =
        smoothstep(0.635, 0.665, p) * (1 - smoothstep(0.7, 0.78, p));
      if (impactFlash) {
        gsap.set(impactFlash, {
          opacity: flashEnvelope * 0.95,
          scaleY: 0.45 + flashEnvelope * 0.7,
        });
      }
      if (impactSparks) {
        const sparkSpread = smoothstep(0.64, 0.76, p);
        gsap.set(impactSparks, {
          opacity: flashEnvelope,
          x: sparkSpread * 24,
        });
      }

      // Eyebrow fades in as impact begins (0.60 -> 0.70)
      if (eyebrow) {
        const eyeT = smoothstep(0.6, 0.7, p);
        gsap.set(eyebrow, {
          opacity: eyeT,
          y: (1 - eyeT) * 14,
        });
      }

      // Deterministic character-by-character crash decode: 0.64 -> 0.78
      // Guaranteed 100% locked to exact final text for p >= 0.78!
      if (headlineWrap) {
        const headlineVisible = p >= 0.635 ? 1 : 0;
        headlineWrap.style.opacity = String(headlineVisible);
        headlineWrap.style.pointerEvents = p >= 0.86 ? 'auto' : 'none';
      }

      if (p < 0.635) {
        for (let i = 0; i < TOTAL_HEADLINE_CHARS; i++) {
          const glyph = glyphRefs.current[i];
          const bit = bitRefs.current[i];
          if (glyph) glyph.style.opacity = '0';
          if (bit) bit.style.opacity = '0';
        }
      } else if (p < 0.78) {
        const decodeP = clamp01((p - 0.64) / (0.78 - 0.64));
        const waveFront = decodeP * 1.22; // sweeps past 1.0 so final chars lock before 0.78
        const frameSeed = Math.floor(p * 180);

        for (let i = 0; i < TOTAL_HEADLINE_CHARS; i++) {
          const glyph = glyphRefs.current[i];
          const bit = bitRefs.current[i];
          const charPos = i / Math.max(1, TOTAL_HEADLINE_CHARS - 1);

          if (charPos <= waveFront - 0.16) {
            if (glyph) glyph.style.opacity = '1';
            if (bit) bit.style.opacity = '0';
          } else if (charPos <= waveFront + 0.04) {
            if (glyph) glyph.style.opacity = '0';
            if (bit) {
              bit.style.opacity = '1';
              bit.textContent = (frameSeed + i * 5) % 2 === 0 ? '0' : '1';
            }
          } else {
            if (glyph) glyph.style.opacity = '0';
            if (bit) bit.style.opacity = '0';
          }
        }
      } else if (hoveredWordIdRef.current === null) {
        // p >= 0.78: 100% deterministic clean text lock
        lockAllHeadlineChars();
      }

      // Stagger Bio (0.74 -> 0.82) & CTA pills (0.78 -> 0.86) right after headline locks in
      const bioT = smoothstep(0.74, 0.82, p);
      if (bio) {
        gsap.set(bio, {
          opacity: bioT,
          y: (1 - bioT) * 18,
        });
      }

      const ctaT = smoothstep(0.78, 0.86, p);
      if (cta) {
        gsap.set(cta, {
          opacity: ctaT,
          y: (1 - ctaT) * 16,
        });
        cta.style.pointerEvents = ctaT > 0.35 ? 'auto' : 'none';
      }

      // Footer & Right CAD Pedestal Chrome (0.76 -> 0.86)
      const chromeT = smoothstep(0.76, 0.86, p);
      if (footer) {
        gsap.set(footer, {
          opacity: chromeT,
          y: (1 - chromeT) * 18,
        });
        footer.style.pointerEvents = chromeT > 0.35 ? 'auto' : 'none';
      }

      if (pedChrome) {
        gsap.set(pedChrome, { opacity: chromeT });
      }
    },
    [clearHoverEffects, lockAllHeadlineChars]
  );

  // Clean up hover timers on unmount
  useEffect(() => {
    return () => {
      clearHoverEffects();
    };
  }, [clearHoverEffects]);

  // Pinned 4-Act Flight + Binary Choreography on BOTH Desktop (>=768px) and Mobile (<768px)
  // Exact same ScrollTrigger distances & scrub timings so the 3D Origami Crane stays 100% intact.
  useEffect(() => {
    ensureGsapRegistered();
    const section = sectionRef.current;
    if (!section) return undefined;

    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    if (reduced) {
      progressRef.current = 1;
      landedRef.current = true;
      applyDesktopDOM(1);
      const id = window.requestAnimationFrame(() => setIsLanded(true));
      return () => window.cancelAnimationFrame(id);
    }

    const mm = gsap.matchMedia();

    const bindPinnedFlight = (endDistance: string, scrubVal: number) => {
      const proxy = { p: 0 };
      progressRef.current = 0;
      landedRef.current = false;
      applyDesktopDOM(0);
      const resetId = window.requestAnimationFrame(() => setIsLanded(false));

      const tween = gsap.to(proxy, {
        p: 1,
        ease: 'none',
        onUpdate: () => {
          progressRef.current = proxy.p;
          applyDesktopDOM(proxy.p);
          const landedNow = proxy.p >= 0.88;
          landedRef.current = landedNow;
          setIsLanded((prev) => (prev === landedNow ? prev : landedNow));
        },
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: endDistance,
          pin: true,
          scrub: scrubVal,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          refreshPriority: 1,
        },
      });

      const refreshId = window.requestAnimationFrame(() => {
        ScrollTrigger.refresh();
      });

      return () => {
        window.cancelAnimationFrame(resetId);
        window.cancelAnimationFrame(refreshId);
        tween.scrollTrigger?.kill();
        tween.kill();
      };
    };

    // DESKTOP (>=768px): Exact original timings (scrub: 0.7, +=340%)
    mm.add('(min-width: 768px)', () => bindPinnedFlight('+=340%', 0.7));

    // MOBILE (<768px): Full parity pinned 4-Act flight (snappier scrub: 0.45, +=220%)
    mm.add('(max-width: 767px)', () => bindPinnedFlight('+=220%', 0.45));

    return () => {
      mm.revert();
    };
  }, [applyDesktopDOM]);

  const renderWord = (word: HeadlineWordDef) => (
    <span
      key={word.id}
      onMouseEnter={() => startWordBinaryScramble(word)}
      onMouseLeave={() => stopWordBinaryScramble(word)}
      onClick={() => handleWordClick(word)}
      data-cursor={isLanded ? '01' : undefined}
      className={`inline-flex select-none transition-colors ${
        word.ember ? 'text-[#FF4D1C]' : 'text-[var(--ink)]'
      } ${isLanded ? 'cursor-pointer' : ''}`}
    >
      {word.text.split('').map((ch, offset) => {
        const globalIdx = word.startIndex + offset;
        return (
          <span key={globalIdx} className="relative inline-block">
            <span
              ref={(el) => {
                glyphRefs.current[globalIdx] = el;
              }}
              className="inline-block opacity-0"
            >
              {ch}
            </span>
            <span
              ref={(el) => {
                bitRefs.current[globalIdx] = el;
              }}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center font-mono-tabular text-[0.68em] font-semibold leading-none text-[#FF4D1C] opacity-0 drop-shadow-[0_0_10px_rgba(255,77,28,0.65)]"
            >
              {globalIdx % 2 === 0 ? '0' : '1'}
            </span>
          </span>
        );
      })}
    </span>
  );

  return (
    <section
      id="contact"
      ref={sectionRef}
      data-theme-surface={theme}
      className="relative flex h-[100svh] min-h-[600px] md:min-h-[680px] w-full flex-col justify-between scroll-mt-24 border-t border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink)] overflow-x-clip"
    >
      {/* Interactive slow-breathing gravitational dot & Ember ripple canvas */}
      <ContactBackgroundCanvas ref={canvasRef} />

      {/* ACT 1 & ACT 2 UPPER STAGE: GLOWING HORIZONTAL BINARY STRIPE (Mirrors Origami Crane Split) */}
      <div
        ref={binaryStageRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-[11%] sm:top-[13%] z-[15] flex flex-col items-center opacity-0 will-change-[transform,opacity]"
      >
        {/* Brand Whisper: 01 // BINARY */}
        <div
          ref={binaryWhisperRef}
          className="mb-2 flex items-center gap-2 font-mono-tabular text-[9.5px] sm:text-[10px] tracking-[0.2em] uppercase text-[var(--ink-muted)] opacity-0"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D1C]" />
          <span>01 {'//'} BINARY</span>
          <span className="opacity-35">·</span>
          <span className="text-[var(--ink-secondary)]">ASCII STREAM</span>
        </div>

        {/* Razor-Sharp Kinetic Binary Ribbon */}
        <div
          className="relative w-full overflow-hidden border-y border-[var(--hairline)] bg-[var(--surface-card)]/55 py-2.5 sm:py-3 backdrop-blur-[2px]"
          style={{
            maskImage:
              'linear-gradient(to right, transparent 0%, black 12%, black 88%, transparent 100%)',
            WebkitMaskImage:
              'linear-gradient(to right, transparent 0%, black 12%, black 88%, transparent 100%)',
          }}
        >
          <div
            ref={binaryTrackRef}
            className="flex w-max items-center gap-4 sm:gap-5 px-6 font-mono-tabular text-xs sm:text-sm md:text-[15px] tracking-[0.22em] will-change-transform"
          >
            {BINARY_STRIPE_STREAM.map((byte, idx) => {
              const isEmberByte = idx % 5 === 0 || idx === 7 || idx === 16;
              return (
                <span
                  key={`${byte}-${idx}`}
                  className={
                    isEmberByte
                      ? 'font-semibold text-[#FF4D1C] drop-shadow-[0_0_12px_rgba(255,77,28,0.55)]'
                      : 'text-[var(--ink)]/75'
                  }
                >
                  {byte}
                </span>
              );
            })}
          </div>
          {/* Subtle Ember bottom scan hairline */}
          <span className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#FF4D1C]/65 to-transparent" />
        </div>
      </div>

      {/* FULL-VIEWPORT 3D ORIGAMI STAGE (100% Untouched Crane Mechanics) */}
      <OrigamiEmblemCanvas
        ref={origamiRef}
        progressRef={progressRef}
        sectionRef={sectionRef}
        pedestalAnchorRef={pedestalAnchorRef}
        dragZoneRef={dragZoneRef}
        theme={theme}
        interactiveUnlocked={isLanded}
        onDragStateChange={setIsDragging}
        className="absolute inset-0 z-10 h-full w-full"
      />

      {/* ACT 1 BOTTOM-CENTER BRAND WHISPER: 02 // ORIGAMI · BINARY + ORIGAMI = BINIGAMI. */}
      <div
        ref={centerTagRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-[13%] sm:bottom-[15%] z-20 flex flex-col items-center gap-2 opacity-0 will-change-[opacity,transform]"
      >
        <span className="font-mono-tabular text-[9.5px] sm:text-[10px] tracking-[0.2em] uppercase text-[var(--ink-muted)]">
          02 {'//'} ORIGAMI
        </span>
        <div className="inline-flex items-center gap-2.5 rounded-full border border-[var(--hairline-strong)] bg-[var(--surface-card)]/86 px-4 py-1.5 font-mono-tabular text-[10px] sm:text-[11px] tracking-[0.16em] uppercase text-[var(--ink-muted)] backdrop-blur-md">
          <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D1C]" />
          <span>
            BINARY + ORIGAMI ={' '}
            <strong className="font-semibold text-[var(--ink)]">
              BINIGAMI.
            </strong>
          </span>
          <span
            ref={centerPctRef}
            className="font-semibold text-[#FF4D1C] min-w-[3ch] text-right"
          >
            00%
          </span>
        </div>
      </div>

      {/* FOREGROUND EDITORIAL LAYER (z-20 so Contact buttons, hover-headline & drag hit zone stay cleanly interactive) */}
      <div className="relative z-20 mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-between px-4 pt-18 pb-4 sm:px-10 md:pt-28 md:pb-12 pointer-events-none">
        {/* Balanced 2-Column Editorial + Dedicated CAD Pedestal Anchor */}
        <div className="my-auto grid grid-cols-1 gap-4 md:gap-10 lg:grid-cols-12 lg:items-center lg:gap-8">
          {/* Left Column (7 cols): Binary Re-Entry Beam + Crash-Decoded Headline + Bio & CTA Pills */}
          <div className="relative lg:col-span-7">
            {/* Eyebrow */}
            <div
              ref={eyebrowRef}
              className="flex flex-wrap items-center gap-2 font-mono-tabular text-[10px] sm:text-[11px] tracking-[0.18em] uppercase text-[var(--ink-muted)] opacity-0 will-change-[opacity,transform]"
            >
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#FF4D1C]" />
              <span className="font-semibold text-[#FF4D1C]">06</span>
              <span>/</span>
              <span>CONTACT</span>
              <span className="opacity-40">·</span>
              <span>{site.location}</span>
            </div>

            {/* Headline Impact Stage */}
            <div className="relative mt-3 md:mt-6 max-w-3xl space-y-2.5 md:space-y-6">
              <div className="relative overflow-visible">
                {/* Act 3 Condensed High-Velocity Binary Re-Entry Beam from Left Edge */}
                <div
                  ref={impactBeamRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 -left-8 right-0 z-10 flex items-center opacity-0 will-change-[transform,opacity]"
                >
                  <div className="relative flex w-full items-center overflow-hidden rounded-r-full border-y border-[#FF4D1C]/50 bg-gradient-to-r from-[#FF4D1C]/5 via-[#FF4D1C]/18 to-[#FF4D1C]/35 px-4 py-2 backdrop-blur-[2px]">
                    <span className="whitespace-nowrap font-mono-tabular text-xs sm:text-sm md:text-base font-semibold tracking-[0.22em] text-[#FF4D1C]">
                      {IMPACT_BEAM_BYTES}
                    </span>
                    <span className="ml-auto h-5 w-1.5 shrink-0 rounded-full bg-[#FF4D1C] shadow-[0_0_20px_4px_rgba(255,77,28,0.9)]" />
                  </div>
                </div>

                {/* Kinetic Ember Impact Flash Line along Left Rim */}
                <div
                  ref={impactFlashRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute -left-2.5 inset-y-1 z-20 w-[3px] origin-center rounded-full bg-[#FF4D1C] shadow-[0_0_24px_4px_rgba(255,77,28,0.85)] opacity-0 will-change-[transform,opacity]"
                />

                {/* Micro Ember Bit Sparks on Impact */}
                <div
                  ref={impactSparksRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 z-20 w-16 opacity-0 will-change-[transform,opacity]"
                >
                  {IMPACT_SPARKS.map((spark, idx) => (
                    <span
                      key={idx}
                      style={{ top: spark.top, left: spark.left }}
                      className="absolute font-mono-tabular text-[10px] font-bold text-[#FF4D1C] drop-shadow-[0_0_8px_rgba(255,77,28,0.8)]"
                    >
                      {spark.bit}
                    </span>
                  ))}
                </div>

                {/* Crash-Decoded & Hover-to-Binary Headline (Zero Line-Wrap Jitter) */}
                <div ref={headlineWrapRef} className="opacity-0">
                  <h2
                    aria-label="Let's build resilient systems."
                    className="font-display split-display text-[clamp(2.15rem,7.2vw,6.4rem)] uppercase leading-[0.89] tracking-[-0.02em]"
                  >
                    <span className="flex flex-wrap items-baseline gap-x-[0.22em]">
                      {renderWord(HEADLINE_WORDS[0])}
                      {renderWord(HEADLINE_WORDS[1])}
                    </span>
                    <span className="flex flex-wrap items-baseline gap-x-[0.22em]">
                      {renderWord(HEADLINE_WORDS[2])}
                      {renderWord(HEADLINE_WORDS[3])}
                    </span>
                  </h2>
                </div>
              </div>

              <p
                ref={bioRef}
                className="max-w-xl text-xs sm:text-base md:text-lg leading-relaxed text-[var(--ink-secondary)] opacity-0 will-change-[opacity,transform]"
              >
                Open to engineering internships, local-first product
                collaborations, and challenging systems work. Reach out directly
                by email or explore the repositories on GitHub.
              </p>
            </div>

            {/* Direct Email Copy (emits Ember canvas ripple + 500ms facet burst) + Magnetic Social Channels */}
            <div
              ref={ctaRef}
              className="mt-4 md:mt-10 flex flex-wrap items-center gap-2 sm:gap-3.5 opacity-0 pointer-events-none will-change-[opacity,transform]"
            >
              <Magnet padding={28} magnetStrength={3.5} maxOffset={9}>
                <button
                  type="button"
                  onClick={handleCopy}
                  data-cursor={copied ? 'COPIED ✓' : 'COPY'}
                  className={`inline-flex items-center gap-2.5 sm:gap-3 rounded-full px-4 py-2.5 sm:px-6 sm:py-3.5 text-xs sm:text-sm font-semibold transition-all duration-300 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4D1C] ${
                    copied
                      ? 'bg-[#FF4D1C] text-[#F4F2EC] shadow-[0_14px_34px_-12px_rgba(255,77,28,0.65)]'
                      : 'bg-[var(--surface-invert)] text-[var(--ink-invert)] hover:bg-[#FF4D1C] hover:text-[#F4F2EC]'
                  }`}
                >
                  {copied ? (
                    <Check
                      className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0"
                      aria-hidden="true"
                    />
                  ) : (
                    <Copy
                      className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  <span className="font-mono-tabular text-[11px] sm:text-sm">
                    {copied ? 'Copied to clipboard' : site.email}
                  </span>
                </button>
              </Magnet>

              <Magnet padding={24} magnetStrength={4} maxOffset={8}>
                <a
                  href={`mailto:${site.email}`}
                  data-cursor="MAIL ↗"
                  className="inline-flex items-center gap-1.5 sm:gap-2 rounded-full border border-[var(--hairline-strong)] bg-[var(--surface-card)]/90 px-3.5 py-2.5 sm:px-5 sm:py-3.5 font-mono-tabular text-[10.5px] sm:text-xs font-medium uppercase tracking-[0.12em] text-[var(--ink)] backdrop-blur-sm transition-colors hover:border-[var(--ink)] hover:bg-[var(--surface-invert)] hover:text-[var(--ink-invert)]"
                >
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Compose</span>
                </a>
              </Magnet>

              <Magnet padding={24} magnetStrength={4} maxOffset={8}>
                <a
                  href={site.githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  data-cursor="OPEN ↗"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hairline-strong)] bg-[var(--surface-card)]/90 px-3.5 py-2.5 sm:px-5 sm:py-3.5 font-mono-tabular text-[10.5px] sm:text-xs font-medium uppercase tracking-[0.12em] text-[var(--ink)] backdrop-blur-sm transition-colors hover:border-[var(--ink)] hover:bg-[var(--surface-invert)] hover:text-[var(--ink-invert)]"
                >
                  <span>GitHub</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </Magnet>

              <Magnet padding={24} magnetStrength={4} maxOffset={8}>
                <a
                  href={site.linkedinUrl}
                  target="_blank"
                  rel="noreferrer"
                  data-cursor="OPEN ↗"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hairline-strong)] bg-[var(--surface-card)]/90 px-3.5 py-2.5 sm:px-5 sm:py-3.5 font-mono-tabular text-[10.5px] sm:text-xs font-medium uppercase tracking-[0.12em] text-[var(--ink)] backdrop-blur-sm transition-colors hover:border-[var(--ink)] hover:bg-[var(--surface-invert)] hover:text-[var(--ink-invert)]"
                >
                  <span>LinkedIn</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </Magnet>

              {site.resumeUrl ? (
                <Magnet padding={24} magnetStrength={4} maxOffset={8}>
                  <a
                    href={site.resumeUrl}
                    target="_blank"
                    rel="noreferrer"
                    data-cursor="PDF ↗"
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hairline-strong)] bg-[var(--surface-card)]/90 px-3.5 py-2.5 sm:px-5 sm:py-3.5 font-mono-tabular text-[10.5px] sm:text-xs font-medium uppercase tracking-[0.12em] text-[var(--ink)] backdrop-blur-sm transition-colors hover:border-[#FF4D1C] hover:bg-[#FF4D1C] hover:text-[#F4F2EC]"
                  >
                    <span>Resume</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </Magnet>
              ) : null}
            </div>
          </div>

          {/* Right Column (5 cols desktop, dedicated lower pedestal box on mobile): CAD Pedestal Anchor & Touch-Drag Zone */}
          <div className="relative mx-auto w-full max-w-[340px] sm:max-w-[440px] lg:col-span-5 lg:max-w-none">
            <div
              ref={pedestalAnchorRef}
              className="relative h-[200px] w-full sm:h-[260px] lg:h-[450px]"
            >
              {/* Subtle CAD registration corner marks (reveal in Act 3 alongside Contact layout) */}
              <div
                ref={pedestalChromeRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-2 sm:inset-4 opacity-0 will-change-[opacity]"
              >
                <span className="absolute left-0 top-0 h-3 w-3 border-l border-t border-[var(--hairline-strong)]" />
                <span className="absolute right-0 top-0 h-3 w-3 border-r border-t border-[var(--hairline-strong)]" />
                <span className="absolute bottom-0 left-0 h-3 w-3 border-b border-l border-[var(--hairline-strong)]" />
                <span className="absolute bottom-0 right-0 h-3 w-3 border-b border-r border-[var(--hairline-strong)]" />
              </div>

              {/* Act 4 Landed CAD Telemetry Label: BINIGAMI // CAD-06 */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute left-5 top-5 z-10 flex items-center gap-2 font-mono-tabular text-[10px] tracking-[0.16em] uppercase text-[var(--ink-muted)] transition-all duration-500 ease-out ${
                  isLanded
                    ? 'opacity-100 translate-y-0'
                    : 'opacity-0 -translate-y-1.5'
                }`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D1C]" />
                <span>
                  BINIGAMI {'//'} CAD-06
                </span>
              </div>

              {/* Invisible Interactive Drag-Hit Zone (enabled ONLY once landed in Act 4) */}
              <div
                ref={dragZoneRef}
                role="img"
                aria-label="Interactive 3D origami crane emblem. Drag to rotate 360 degrees."
                data-cursor={
                  !isLanded
                    ? undefined
                    : isDragging
                      ? 'SPINNING'
                      : 'DRAG 360°'
                }
                className={`absolute inset-0 z-20 select-none touch-pan-y ${
                  isLanded
                    ? `pointer-events-auto ${
                        isDragging ? 'cursor-grabbing' : 'cursor-grab'
                      }`
                    : 'pointer-events-none'
                }`}
              />

              {/* Act 4 Bottom Interaction Pill: fades in cleanly once landed */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-x-0 bottom-4 z-10 flex items-center justify-center transition-all duration-500 ease-out ${
                  isLanded
                    ? 'opacity-100 translate-y-0'
                    : 'opacity-0 translate-y-2'
                }`}
              >
                <span className="rounded-full border border-[var(--hairline)] bg-[var(--surface-card)]/75 px-3 py-1 font-mono-tabular text-[10px] tracking-[0.16em] uppercase text-[var(--ink-muted)] backdrop-blur-sm">
                  {copied ? 'EMBER PULSE · SYNCED' : 'DRAG TO ORBIT · 360°'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Cleanly Aligned Editorial Footer Bar (reveals in Act 3) */}
        <footer
          ref={footerRef}
          className="mt-2 md:mt-10 flex flex-row items-center justify-between gap-3 border-t border-[var(--hairline)] pt-3 md:pt-5 opacity-0 pointer-events-none will-change-[opacity,transform]"
        >
          <div className="space-y-0.5 md:space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 sm:gap-x-3.5 gap-y-1 font-mono-tabular text-[10px] sm:text-[11px] uppercase tracking-[0.12em] text-[var(--ink-muted)]">
              <span className="inline-flex items-center gap-2 font-sans text-xs sm:text-sm font-bold normal-case tracking-[-0.03em] text-[var(--ink)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D1C]" />
                {site.wordmark}
              </span>
              <span className="hidden sm:inline opacity-35">/</span>
              <span className="hidden sm:inline">{site.name}</span>
              <span className="hidden md:inline opacity-35">·</span>
              <span className="hidden md:inline">{site.education}</span>
            </div>
            <p className="hidden sm:block font-mono-tabular text-[10px] tracking-[0.06em] text-[var(--ink-muted)]/65">
              Infinity Stones 3D model by Anthony Yanez (CC-BY-4.0) · 3D Origami
              crane by JuanG3D (CC-BY-4.0)
            </p>
          </div>

          <Magnet padding={20} magnetStrength={4} maxOffset={7}>
            <button
              type="button"
              onClick={() => scrollTo('#hero', 0)}
              data-cursor="TOP ↑"
              className="inline-flex items-center gap-2 rounded-full border border-[var(--hairline)] bg-[var(--surface-card)]/85 px-4 py-2 font-mono-tabular text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--ink)] backdrop-blur-sm transition-colors hover:border-[#FF4D1C] hover:text-[#FF4D1C] cursor-pointer"
            >
              <span>Back to Top</span>
              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </Magnet>
        </footer>
      </div>
    </section>
  );
}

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

export default function ContactSection() {
  const { scrollTo } = useSmoothScroll();
  const { theme } = useTheme();
  const sectionRef = useRef<HTMLElement>(null);
  const leftColRef = useRef<HTMLDivElement>(null);
  const footerRef = useRef<HTMLElement>(null);
  const pedestalAnchorRef = useRef<HTMLDivElement>(null);
  const pedestalChromeRef = useRef<HTMLDivElement>(null);
  const dragZoneRef = useRef<HTMLDivElement>(null);
  const centerTagRef = useRef<HTMLDivElement>(null);
  const centerPctRef = useRef<HTMLSpanElement>(null);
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

  // Deterministic DOM reveal updater synced 1:1 with progressRef (0 -> 1)
  // Handles forward AND backward scroll scrubbing cleanly with zero React per-frame overhead
  const applyDesktopDOM = useCallback((p: number) => {
    const leftCol = leftColRef.current;
    const footer = footerRef.current;
    const pedChrome = pedestalChromeRef.current;
    const centerTag = centerTagRef.current;
    const centerPct = centerPctRef.current;

    // Act 1 centered telemetry tag: BINIGAMI // ASSEMBLING 00% -> 100% (fades out cleanly once folded)
    if (centerTag) {
      const tagAlpha =
        smoothstep(0.0, 0.04, p) * (1 - smoothstep(0.34, 0.385, p));
      gsap.set(centerTag, {
        opacity: tagAlpha,
        y: (1 - smoothstep(0.0, 0.06, p)) * 14,
      });
    }
    if (centerPct) {
      const pct = Math.round(clamp01((p - 0.04) / (0.33 - 0.04)) * 100);
      centerPct.textContent = `${String(pct).padStart(2, '0')}%`;
    }

    // Act 3 Contact layout, footer & right CAD chrome reveal (0.56 -> 0.76)
    const revealT = smoothstep(0.56, 0.76, p);
    const interactiveReady = revealT > 0.35;

    if (leftCol) {
      gsap.set(leftCol, {
        opacity: revealT,
        y: (1 - revealT) * 28,
      });
      leftCol.style.pointerEvents = interactiveReady ? 'auto' : 'none';
    }

    if (footer) {
      gsap.set(footer, {
        opacity: revealT,
        y: (1 - revealT) * 22,
      });
      footer.style.pointerEvents = interactiveReady ? 'auto' : 'none';
    }

    if (pedChrome) {
      gsap.set(pedChrome, {
        opacity: revealT,
      });
    }
  }, []);

  // Pinned 4-Act Flight Choreography on Desktop (>=768px) + Unpinned Smooth Scrub on Mobile (<768px)
  useEffect(() => {
    ensureGsapRegistered();
    const section = sectionRef.current;
    const pedestal = pedestalAnchorRef.current;
    if (!section) return undefined;

    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    if (reduced) {
      progressRef.current = 1;
      applyDesktopDOM(1);
      const id = window.requestAnimationFrame(() => setIsLanded(true));
      return () => window.cancelAnimationFrame(id);
    }

    const mm = gsap.matchMedia();

    // DESKTOP (>=768px): Pinned 4-Act Flight Choreography (scrub: 0.7, +=340%)
    mm.add('(min-width: 768px)', () => {
      const proxy = { p: 0 };
      progressRef.current = 0;
      applyDesktopDOM(0);
      const resetId = window.requestAnimationFrame(() => setIsLanded(false));

      const tween = gsap.to(proxy, {
        p: 1,
        ease: 'none',
        onUpdate: () => {
          progressRef.current = proxy.p;
          applyDesktopDOM(proxy.p);
          const landedNow = proxy.p >= 0.88;
          setIsLanded((prev) => (prev === landedNow ? prev : landedNow));
        },
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: '+=340%',
          pin: true,
          scrub: 0.7,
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
    });

    // MOBILE (<768px): Unpinned smooth native scrolling — layout immediately visible, crane scrubs cleanly
    mm.add('(max-width: 767px)', () => {
      // Ensure left column, footer & pedestal chrome are fully visible on mobile
      if (leftColRef.current) {
        gsap.set(leftColRef.current, { opacity: 1, y: 0 });
        leftColRef.current.style.pointerEvents = 'auto';
      }
      if (footerRef.current) {
        gsap.set(footerRef.current, { opacity: 1, y: 0 });
        footerRef.current.style.pointerEvents = 'auto';
      }
      if (pedestalChromeRef.current) {
        gsap.set(pedestalChromeRef.current, { opacity: 1 });
      }
      if (centerTagRef.current) {
        gsap.set(centerTagRef.current, { opacity: 0 });
      }

      const proxy = { p: 0 };
      progressRef.current = 0;

      const tween = gsap.to(proxy, {
        p: 1,
        ease: 'none',
        onUpdate: () => {
          progressRef.current = proxy.p;
          const landedNow = proxy.p >= 0.72;
          setIsLanded((prev) => (prev === landedNow ? prev : landedNow));
        },
        scrollTrigger: {
          trigger: pedestal ?? section,
          start: 'top 88%',
          end: 'center 46%',
          scrub: 0.5,
          invalidateOnRefresh: true,
        },
      });

      return () => {
        tween.scrollTrigger?.kill();
        tween.kill();
      };
    });

    return () => {
      mm.revert();
    };
  }, [applyDesktopDOM]);

  return (
    <section
      id="contact"
      ref={sectionRef}
      data-theme-surface={theme}
      className="relative w-full scroll-mt-24 border-t border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink)] overflow-x-clip md:flex md:h-[100svh] md:min-h-[680px] md:flex-col md:justify-between md:overflow-hidden"
    >
      {/* Interactive slow-breathing gravitational dot & Ember ripple canvas */}
      <ContactBackgroundCanvas ref={canvasRef} />

      {/* FULL-VIEWPORT 3D ORIGAMI STAGE (pointer-events-none so it never blocks Contact buttons) */}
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

      {/* ACT 1 CENTERED TELEMETRY TAG (Desktop only, fades out cleanly once folded at 0.34 -> 0.38) */}
      <div
        ref={centerTagRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-[16%] z-20 hidden md:flex justify-center opacity-0 will-change-[opacity,transform]"
      >
        <div className="inline-flex items-center gap-2.5 rounded-full border border-[var(--hairline-strong)] bg-[var(--surface-card)]/82 px-4 py-1.5 font-mono-tabular text-[11px] tracking-[0.18em] uppercase text-[var(--ink-muted)] backdrop-blur-md">
          <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D1C]" />
          <span>
            BINIGAMI {'//'} ASSEMBLING
          </span>
          <span
            ref={centerPctRef}
            className="font-semibold text-[#FF4D1C] min-w-[3ch] text-right"
          >
            00%
          </span>
        </div>
      </div>

      {/* FOREGROUND EDITORIAL LAYER (z-20 so Contact buttons & drag hit zone stay cleanly interactive) */}
      <div className="relative z-20 mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-between px-5 pt-24 pb-10 sm:px-10 sm:pt-28 sm:pb-12 pointer-events-none">
        {/* Balanced 2-Column Editorial + Right-Column CAD Pedestal Anchor */}
        <div className="my-auto grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center lg:gap-8">
          {/* Left Column (7 cols): Metadata, Monumental Headline, Bio & CTA Pills */}
          <div
            ref={leftColRef}
            className="lg:col-span-7 md:opacity-0 will-change-[opacity,transform]"
          >
            <div className="flex flex-wrap items-center gap-2.5 font-mono-tabular text-[11px] tracking-[0.18em] uppercase text-[var(--ink-muted)]">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#FF4D1C]" />
              <span className="font-semibold text-[#FF4D1C]">06</span>
              <span>/</span>
              <span>CONTACT</span>
              <span className="opacity-40">·</span>
              <span>{site.location}</span>
            </div>

            <div className="mt-6 max-w-3xl space-y-6">
              <h2
                aria-label="Let's build resilient systems."
                className="font-display split-display text-[clamp(2.85rem,7.2vw,6.4rem)] uppercase leading-[0.89] tracking-[-0.02em] text-[var(--ink)]"
              >
                <span className="text-[#FF4D1C]">LET&apos;S</span> BUILD
                RESILIENT SYSTEMS.
              </h2>

              <p className="max-w-xl text-base sm:text-lg leading-relaxed text-[var(--ink-secondary)]">
                Open to engineering internships, local-first product
                collaborations, and challenging systems work. Reach out directly
                by email or explore the repositories on GitHub.
              </p>
            </div>

            {/* Direct Email Copy (emits Ember canvas ripple + 500ms facet burst) + Magnetic Social Channels */}
            <div className="mt-10 flex flex-wrap items-center gap-3 sm:gap-3.5">
              <Magnet padding={28} magnetStrength={3.5} maxOffset={9}>
                <button
                  type="button"
                  onClick={handleCopy}
                  data-cursor={copied ? 'COPIED ✓' : 'COPY'}
                  className={`inline-flex items-center gap-3 rounded-full px-6 py-3.5 text-sm font-semibold transition-all duration-300 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4D1C] ${
                    copied
                      ? 'bg-[#FF4D1C] text-[#F4F2EC] shadow-[0_14px_34px_-12px_rgba(255,77,28,0.65)]'
                      : 'bg-[var(--surface-invert)] text-[var(--ink-invert)] hover:bg-[#FF4D1C] hover:text-[#F4F2EC]'
                  }`}
                >
                  {copied ? (
                    <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  <span className="font-mono-tabular text-xs sm:text-sm">
                    {copied ? 'Copied to clipboard' : site.email}
                  </span>
                </button>
              </Magnet>

              <Magnet padding={24} magnetStrength={4} maxOffset={8}>
                <a
                  href={`mailto:${site.email}`}
                  data-cursor="MAIL ↗"
                  className="inline-flex items-center gap-2 rounded-full border border-[var(--hairline-strong)] bg-[var(--surface-card)]/90 px-5 py-3.5 font-mono-tabular text-xs font-medium uppercase tracking-[0.12em] text-[var(--ink)] backdrop-blur-sm transition-colors hover:border-[var(--ink)] hover:bg-[var(--surface-invert)] hover:text-[var(--ink-invert)]"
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
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hairline-strong)] bg-[var(--surface-card)]/90 px-5 py-3.5 font-mono-tabular text-xs font-medium uppercase tracking-[0.12em] text-[var(--ink)] backdrop-blur-sm transition-colors hover:border-[var(--ink)] hover:bg-[var(--surface-invert)] hover:text-[var(--ink-invert)]"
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
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hairline-strong)] bg-[var(--surface-card)]/90 px-5 py-3.5 font-mono-tabular text-xs font-medium uppercase tracking-[0.12em] text-[var(--ink)] backdrop-blur-sm transition-colors hover:border-[var(--ink)] hover:bg-[var(--surface-invert)] hover:text-[var(--ink-invert)]"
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
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hairline-strong)] bg-[var(--surface-card)]/90 px-5 py-3.5 font-mono-tabular text-xs font-medium uppercase tracking-[0.12em] text-[var(--ink)] backdrop-blur-sm transition-colors hover:border-[#FF4D1C] hover:bg-[#FF4D1C] hover:text-[#F4F2EC]"
                  >
                    <span>Resume</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </Magnet>
              ) : null}
            </div>
          </div>

          {/* Right Column (5 cols on desktop, centered on mobile): CAD Pedestal Anchor & Invisible Drag-Hit Zone */}
          <div className="relative mx-auto w-full max-w-[440px] lg:col-span-5 lg:max-w-none">
            <div
              ref={pedestalAnchorRef}
              className="relative h-[300px] w-full sm:h-[340px] lg:h-[450px]"
            >
              {/* Subtle CAD registration corner marks (reveal in Act 3 alongside Contact layout) */}
              <div
                ref={pedestalChromeRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-3 sm:inset-4 md:opacity-0 will-change-[opacity]"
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
          className="mt-14 flex flex-col gap-4 border-t border-[var(--hairline)] pt-5 sm:flex-row sm:items-center sm:justify-between lg:mt-10 md:opacity-0 will-change-[opacity,transform]"
        >
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 font-mono-tabular text-[11px] uppercase tracking-[0.12em] text-[var(--ink-muted)]">
              <span className="inline-flex items-center gap-2 font-sans text-sm font-bold normal-case tracking-[-0.03em] text-[var(--ink)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D1C]" />
                {site.wordmark}
              </span>
              <span className="opacity-35">/</span>
              <span>{site.name}</span>
              <span className="opacity-35">·</span>
              <span>{site.education}</span>
            </div>
            <p className="font-mono-tabular text-[10px] tracking-[0.06em] text-[var(--ink-muted)]/65">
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

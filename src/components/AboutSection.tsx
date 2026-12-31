'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { ArrowUpRight } from 'lucide-react';
import Magnet from '@/components/Magnet';
import {
  MilestoneHologramGraphic,
  MilestoneMobileBadge,
} from '@/components/MilestoneHologram';
import SpotlightCard from '@/components/SpotlightCard';
import { useSmoothScroll } from '@/components/SmoothScrollProvider';
import { useTheme } from '@/components/ThemeProvider';
import { marqueeItems, milestones, site } from '@/data/portfolio';
import { ensureGsapRegistered, gsap, ScrollTrigger, useGSAP } from '@/lib/gsap';

const MANIFESTO_TEXT =
  'Software that stays fast, private, and useful when the cloud drops.';
const MANIFESTO_WORDS = MANIFESTO_TEXT.split(' ');
const THESIS_WORDS = new Set(['fast,', 'private,', 'drops.']);

const ENGINEERING_DOMAINS = [
  { index: '01', label: 'Local-First Systems' },
  { index: '02', label: 'PC ↔ Android Continuity' },
  { index: '03', label: 'Computer Vision' },
  { index: '04', label: 'Linux & Infra' },
] as const;

function subscribeFineDesktop(callback: () => void) {
  if (typeof window === 'undefined') return () => {};
  const mqWidth = window.matchMedia('(min-width: 768px)');
  const mqPointer = window.matchMedia('(pointer: fine)');
  mqWidth.addEventListener('change', callback);
  mqPointer.addEventListener('change', callback);
  return () => {
    mqWidth.removeEventListener('change', callback);
    mqPointer.removeEventListener('change', callback);
  };
}

function getFineDesktopSnapshot(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(min-width: 768px)').matches &&
    window.matchMedia('(pointer: fine)').matches
  );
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

const clamp = (v: number, min: number, max: number) =>
  v < min ? min : v > max ? max : v;

export default function AboutSection() {
  const { velocityRef, scrollTo } = useSmoothScroll();
  const { theme } = useTheme();

  const sectionRef = useRef<HTMLElement>(null);
  const manifestoRef = useRef<HTMLHeadingElement>(null);
  const domainsRef = useRef<HTMLDivElement>(null);
  const milestonesWrapRef = useRef<HTMLDivElement>(null);
  const spineFillRef = useRef<HTMLSpanElement>(null);

  const marqueeTrackARef = useRef<HTMLDivElement>(null);
  const marqueeTrackBRef = useRef<HTMLDivElement>(null);

  // Desktop cursor-following CAD hologram refs
  const hologramRef = useRef<HTMLDivElement>(null);
  const quickXRef = useRef<gsap.QuickToFunc | null>(null);
  const quickYRef = useRef<gsap.QuickToFunc | null>(null);
  const quickRotRef = useRef<gsap.QuickToFunc | null>(null);
  const lastPointerXRef = useRef<number | null>(null);
  const rotDecayTimerRef = useRef<number | null>(null);

  const isFineDesktop = useSyncExternalStore(
    subscribeFineDesktop,
    getFineDesktopSnapshot,
    () => false
  );
  const prefersReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    () => false
  );

  const [hoveredMilestoneId, setHoveredMilestoneId] = useState<string | null>(
    null
  );
  const [renderedMilestoneId, setRenderedMilestoneId] = useState<string>(
    milestones[0]?.id ?? 'itu-bscs'
  );
  // How many milestone rows have been passed by the scrubbed Ember spine [0..milestones.length]
  const [litMilestoneCount, setLitMilestoneCount] = useState<number>(0);

  // Lenis scroll-velocity reactive skew on the dual marquee bands
  useEffect(() => {
    ensureGsapRegistered();
    const trackA = marqueeTrackARef.current;
    const trackB = marqueeTrackBRef.current;
    if (!trackA || !trackB) return;

    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (reduced) return;

    const skewA = gsap.quickTo(trackA, 'skewX', {
      duration: 0.35,
      ease: 'power3.out',
    });
    const skewB = gsap.quickTo(trackB, 'skewX', {
      duration: 0.35,
      ease: 'power3.out',
    });

    const onTick = () => {
      const v = velocityRef.current;
      const clamped = clamp(v * 0.22, -7, 7);
      skewA(clamped);
      skewB(-clamped * 0.85);
    };

    gsap.ticker.add(onTick);
    return () => {
      gsap.ticker.remove(onTick);
    };
  }, [velocityRef]);

  // Setup gsap.quickTo spring controllers for desktop cursor-following hologram
  useEffect(() => {
    if (!isFineDesktop) return undefined;
    const card = hologramRef.current;
    if (!card) return undefined;

    ensureGsapRegistered();
    gsap.set(card, { opacity: 0, scale: 0.9, x: -400, y: -400, rotation: 0 });

    quickXRef.current = gsap.quickTo(card, 'x', {
      duration: 0.34,
      ease: 'power3.out',
    });
    quickYRef.current = gsap.quickTo(card, 'y', {
      duration: 0.34,
      ease: 'power3.out',
    });
    quickRotRef.current = gsap.quickTo(card, 'rotation', {
      duration: 0.42,
      ease: 'power3.out',
    });

    // Clear hologram immediately on scroll so a ghost preview can never stick on screen
    const clearOnScroll = () => {
      setHoveredMilestoneId((prev) => (prev !== null ? null : prev));
    };

    window.addEventListener('scroll', clearOnScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', clearOnScroll);
      if (rotDecayTimerRef.current !== null) {
        window.clearTimeout(rotDecayTimerRef.current);
      }
      quickXRef.current = null;
      quickYRef.current = null;
      quickRotRef.current = null;
    };
  }, [isFineDesktop]);

  // Scale & fade floating CAD hologram card cleanly on hover enter / leave
  useEffect(() => {
    const card = hologramRef.current;
    if (!card || !isFineDesktop) return;

    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    if (hoveredMilestoneId) {
      gsap.to(card, {
        opacity: 1,
        scale: 1,
        duration: reduced ? 0.01 : 0.28,
        ease: 'back.out(1.4)',
        overwrite: 'auto',
      });
    } else {
      gsap.to(card, {
        opacity: 0,
        scale: 0.9,
        rotation: 0,
        duration: reduced ? 0.01 : 0.2,
        ease: 'power2.out',
        overwrite: 'auto',
      });
      lastPointerXRef.current = null;
    }
  }, [hoveredMilestoneId, isFineDesktop]);

  // ScrollTrigger animations: Manifesto word-by-word illumination, Domain pills, Ledger spine
  useGSAP(
    () => {
      ensureGsapRegistered();
      const section = sectionRef.current;
      if (!section) return;

      const reduced = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches;

      // 1. General subtle dossier entrance
      if (!reduced) {
        gsap.from(section.querySelectorAll('[data-about-reveal]'), {
          y: 22,
          opacity: 0,
          duration: 0.62,
          stagger: 0.07,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: section.querySelector('[data-about-body]'),
            start: 'top 82%',
            once: true,
          },
        });
      }

      // 2. Word-by-word scroll-lit manifesto with Ember flash on thesis words
      const manifesto = manifestoRef.current;
      if (manifesto) {
        const words = Array.from(
          manifesto.querySelectorAll<HTMLElement>('[data-manifesto-word]')
        );

        if (reduced) {
          gsap.set(words, { opacity: 1, y: 0 });
        } else if (words.length > 0) {
          gsap.set(words, { opacity: 0.16, y: 4 });

          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: manifesto,
              start: 'top 82%',
              end: 'center 42%',
              scrub: 0.45,
            },
          });

          words.forEach((wordEl, idx) => {
            const startAt = idx * 0.18;
            tl.to(
              wordEl,
              {
                opacity: 1,
                y: 0,
                duration: 0.36,
                ease: 'power2.out',
              },
              startAt
            );

            // Brief Ember (#FF4D1C) flash wave on thesis words via theme-safe overlay span
            const emberOverlay = wordEl.querySelector<HTMLElement>(
              '[data-thesis-ember]'
            );
            if (emberOverlay) {
              tl.fromTo(
                emberOverlay,
                { opacity: 0 },
                {
                  opacity: 1,
                  duration: 0.18,
                  ease: 'power2.out',
                },
                startAt
              ).to(
                emberOverlay,
                {
                  opacity: 0,
                  duration: 0.34,
                  ease: 'power2.inOut',
                },
                startAt + 0.2
              );
            }
          });
        }
      }

      // 3. Staggered entrance on Engineering Domains pill ledger
      const domainsWrap = domainsRef.current;
      if (domainsWrap && !reduced) {
        const pills = domainsWrap.querySelectorAll('[data-domain-pill]');
        gsap.from(pills, {
          y: 14,
          opacity: 0,
          duration: 0.48,
          stagger: 0.065,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: domainsWrap,
            start: 'top 86%',
            once: true,
          },
        });
      }

      // 4. Scroll-synced Ember progress spine along MILESTONES & CREDENTIALS
      const milestonesWrap = milestonesWrapRef.current;
      const spineFill = spineFillRef.current;
      if (milestonesWrap && spineFill) {
        if (reduced) {
          gsap.set(spineFill, { scaleY: 1 });
        } else {
          gsap.set(spineFill, { scaleY: 0 });
          let lastCount = -1;

          ScrollTrigger.create({
            trigger: milestonesWrap,
            start: 'top 70%',
            end: 'bottom 55%',
            scrub: 0.35,
            onUpdate: (self) => {
              const p = self.progress;
              spineFill.style.transform = `scaleY(${p.toFixed(4)})`;

              const count =
                p < 0.06
                  ? 0
                  : p < 0.44
                    ? 1
                    : p < 0.82
                      ? 2
                      : milestones.length;

              if (count !== lastCount) {
                lastCount = count;
                setLitMilestoneCount(count);
              }
            },
          });
        }
      }
    },
    { scope: sectionRef }
  );

  // Update floating CAD hologram coordinates + velocity-reactive tilt (±4deg)
  const updateHologramPosition = useCallback(
    (clientX: number, clientY: number, snap = false) => {
      if (!isFineDesktop) return;
      const cardW = 256;
      const cardH = 176;
      const margin = 16;

      let targetX = clientX + 26;
      if (targetX + cardW + margin > window.innerWidth) {
        targetX = clientX - cardW - 26;
      }
      targetX = clamp(targetX, margin, window.innerWidth - cardW - margin);

      const targetY = clamp(
        clientY - cardH * 0.55,
        82,
        window.innerHeight - cardH - margin
      );

      if (snap && hologramRef.current) {
        gsap.set(hologramRef.current, { x: targetX, y: targetY, rotation: 0 });
        lastPointerXRef.current = clientX;
        return;
      }

      quickXRef.current?.(targetX);
      quickYRef.current?.(targetY);

      if (lastPointerXRef.current !== null) {
        const dx = clientX - lastPointerXRef.current;
        const tilt = clamp(dx * 0.18, -4, 4);
        quickRotRef.current?.(tilt);

        if (rotDecayTimerRef.current !== null) {
          window.clearTimeout(rotDecayTimerRef.current);
        }
        rotDecayTimerRef.current = window.setTimeout(() => {
          quickRotRef.current?.(0);
        }, 90);
      }
      lastPointerXRef.current = clientX;
    },
    [isFineDesktop]
  );

  const handleMilestoneEnter = useCallback(
    (id: string, e: React.PointerEvent<HTMLDivElement>) => {
      if (!isFineDesktop || e.pointerType !== 'mouse') return;
      const wasHidden = hoveredMilestoneId === null;
      setRenderedMilestoneId(id);
      setHoveredMilestoneId(id);
      updateHologramPosition(e.clientX, e.clientY, wasHidden);
    },
    [hoveredMilestoneId, isFineDesktop, updateHologramPosition]
  );

  const handleMilestoneMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isFineDesktop || e.pointerType !== 'mouse') return;
      updateHologramPosition(e.clientX, e.clientY, false);
    },
    [isFineDesktop, updateHologramPosition]
  );

  const handleMilestoneLeave = useCallback(() => {
    setHoveredMilestoneId(null);
  }, []);

  const repeatedItems = [...marqueeItems, ...marqueeItems];

  return (
    <section
      id="about"
      ref={sectionRef}
      data-theme-surface={theme}
      className="relative w-full scroll-mt-20 bg-[var(--surface)] text-[var(--ink)] overflow-x-clip"
    >
      {/* Subtle theme-aware architectural hairline grid behind the dossier */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-arch-grid opacity-55"
      />

      {/* Micro-dot corner registration accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-6 top-28 hidden h-36 w-36 opacity-35 lg:block"
        style={{
          backgroundImage:
            'radial-gradient(circle, var(--ink) 1px, transparent 1px)',
          backgroundSize: '12px 12px',
          maskImage:
            'radial-gradient(circle at top right, black 10%, transparent 78%)',
          WebkitMaskImage:
            'radial-gradient(circle at top right, black 10%, transparent 78%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-6 bottom-8 hidden h-32 w-32 opacity-30 lg:block"
        style={{
          backgroundImage:
            'radial-gradient(circle, var(--ink) 1px, transparent 1px)',
          backgroundSize: '12px 12px',
          maskImage:
            'radial-gradient(circle at bottom left, black 10%, transparent 78%)',
          WebkitMaskImage:
            'radial-gradient(circle at bottom left, black 10%, transparent 78%)',
        }}
      />

      {/* Desktop Cursor-Following CAD Milestone Hologram Peek */}
      {isFineDesktop && (
        <div
          ref={hologramRef}
          aria-hidden="true"
          className="pointer-events-none fixed left-0 top-0 z-40 w-[256px] overflow-hidden rounded-xl border border-[#F4F2EC]/18 bg-[#0B0E15]/94 p-3.5 shadow-[0_26px_60px_-18px_rgba(0,0,0,0.78)] backdrop-blur-xl will-change-transform"
        >
          {/* Micro CAD drafting grid inside hologram */}
          <div
            className="pointer-events-none absolute inset-0 opacity-30"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(244,242,236,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(244,242,236,0.06) 1px, transparent 1px)',
              backgroundSize: '20px 20px',
            }}
          />

          {/* 4 Ember Corner Registration Ticks */}
          <span className="pointer-events-none absolute left-1.5 top-1.5 h-2.5 w-2.5 border-l border-t border-[#FF4D1C]" />
          <span className="pointer-events-none absolute right-1.5 top-1.5 h-2.5 w-2.5 border-r border-t border-[#FF4D1C]" />
          <span className="pointer-events-none absolute bottom-1.5 left-1.5 h-2.5 w-2.5 border-b border-l border-[#FF4D1C]" />
          <span className="pointer-events-none absolute bottom-1.5 right-1.5 h-2.5 w-2.5 border-b border-r border-[#FF4D1C]" />

          {/* Crossfading Bespoke Micro-SVG Graphic */}
          <div
            key={renderedMilestoneId}
            className="relative z-10 h-[148px] w-full animate-in fade-in duration-200"
          >
            <MilestoneHologramGraphic milestoneId={renderedMilestoneId} />
          </div>
        </div>
      )}

      {/* Scroll-Velocity Reactive Marquee Strip */}
      <div className="relative z-10 border-y border-[var(--hairline)] bg-[var(--surface)]/85 py-4 sm:py-5 overflow-hidden select-none backdrop-blur-[2px]">
        <div
          ref={marqueeTrackARef}
          className="flex w-max items-center gap-8 animate-marquee will-change-transform"
        >
          {repeatedItems.map((item, idx) => (
            <div key={`a-${idx}`} className="flex items-center gap-8 shrink-0">
              <span className="font-display text-2xl sm:text-4xl tracking-[0.01em] uppercase text-[var(--ink)]">
                {item}
              </span>
              <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D1C]" />
            </div>
          ))}
        </div>
        <div
          ref={marqueeTrackBRef}
          className="mt-2.5 flex w-max items-center gap-8 animate-marquee-reverse will-change-transform opacity-60"
        >
          {repeatedItems.map((item, idx) => (
            <div key={`b-${idx}`} className="flex items-center gap-8 shrink-0">
              <span className="font-mono-tabular text-[11px] sm:text-xs tracking-[0.2em] uppercase text-[var(--ink-secondary)]">
                {item}
              </span>
              <span className="text-[#FF4D1C]">/</span>
            </div>
          ))}
        </div>
      </div>

      {/* Main Kinetic Editorial Engineering Dossier Grid */}
      <div
        data-about-body
        className="relative z-10 mx-auto grid max-w-[1440px] grid-cols-1 gap-12 px-5 py-24 sm:px-10 sm:py-32 lg:grid-cols-12 lg:gap-14"
      >
        {/* Sticky Left Identity Rail */}
        <aside className="lg:col-span-4 lg:sticky lg:top-28 lg:self-start space-y-7">
          <div data-about-reveal className="space-y-4">
            <div className="flex items-center gap-2.5 font-mono-tabular text-[11px] tracking-[0.18em] uppercase text-[var(--ink-muted)]">
              <span className="text-[#FF4D1C] font-semibold">02</span>
              <span>/</span>
              <span>ABOUT</span>
              <span className="opacity-35">·</span>
              <span>DOSSIER</span>
            </div>

            {/* Crisp Live Status Pill */}
            <div className="inline-flex items-center gap-2.5 rounded-full border border-[var(--hairline-strong)] bg-[var(--surface-card)] px-3.5 py-1.5 shadow-[0_6px_18px_-12px_rgba(14,16,21,0.2)]">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#FF4D1C] opacity-70" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#FF4D1C]" />
              </span>
              <span className="font-mono-tabular text-[10px] font-medium tracking-[0.14em] uppercase text-[var(--ink)]">
                AVAILABLE FOR SYSTEMS &amp; PRODUCT WORK
              </span>
            </div>

            <div>
              <h2 className="font-display text-4xl sm:text-[3.4rem] uppercase leading-[0.93] text-[var(--ink)]">
                {site.name}
              </h2>
              <p className="mt-2 font-mono-tabular text-xs tracking-[0.08em] text-[var(--ink-muted)]">
                {site.education} — {site.location}
              </p>
            </div>
          </div>

          {/* Monospace Identity Ledger Card */}
          <div
            data-about-reveal
            className="rounded-2xl border border-[var(--hairline)] bg-[var(--surface-card)]/90 px-5 py-1 backdrop-blur-sm"
          >
            <dl className="divide-y divide-[var(--hairline-subtle)] text-xs">
              <div className="flex items-center justify-between gap-4 py-3.5">
                <dt className="font-mono-tabular text-[10px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                  Handle
                </dt>
                <dd className="font-mono-tabular font-medium text-[var(--ink)]">
                  {site.wordmark}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3.5">
                <dt className="font-mono-tabular text-[10px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                  Base
                </dt>
                <dd className="font-mono-tabular font-medium text-[var(--ink)]">
                  {site.location}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3.5">
                <dt className="font-mono-tabular text-[10px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                  Degree
                </dt>
                <dd className="font-mono-tabular font-medium text-[var(--ink)]">
                  BSCS @ ITU
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3.5">
                <dt className="font-mono-tabular text-[10px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                  Recognition
                </dt>
                <dd className="font-mono-tabular font-semibold text-[#FF4D1C]">
                  XR Hackathon 3.0 · 1st
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3.5">
                <dt className="font-mono-tabular text-[10px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                  Coordinates
                </dt>
                <dd className="font-mono-tabular text-[11px] text-[var(--ink-secondary)]">
                  {site.coordinates}
                </dd>
              </div>
            </dl>
          </div>

          {/* Magnetic Hover-Fill CTA */}
          <div data-about-reveal className="pt-1">
            <Magnet padding={26} magnetStrength={4} maxOffset={8}>
              <button
                type="button"
                onClick={() => scrollTo('#architecture', 0)}
                data-cursor="SCRUB"
                className="group relative inline-flex items-center gap-2.5 overflow-hidden rounded-full border border-[var(--hairline-strong)] bg-[var(--surface-card)] px-5 py-2.5 font-mono-tabular text-[11px] font-medium tracking-[0.14em] uppercase text-[var(--ink)] transition-colors duration-300 hover:border-[#FF4D1C] hover:text-[#F4F2EC] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4D1C]"
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-0 -z-0 origin-left scale-x-0 bg-[#FF4D1C] transition-transform duration-300 ease-out group-hover:scale-x-100"
                />
                <span className="relative z-10">Inspect Architecture</span>
                <ArrowUpRight
                  className="relative z-10 h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </button>
            </Magnet>
          </div>
        </aside>

        {/* Right Editorial Column: Scroll-Lit Manifesto + Bio + Domains + Spine Milestones */}
        <div className="lg:col-span-8 space-y-12">
          <div className="space-y-6">
            {/* Word-by-Word Scroll-Lit Manifesto Headline */}
            <h3
              ref={manifestoRef}
              aria-label={MANIFESTO_TEXT}
              className="font-sans text-[clamp(1.75rem,3.5vw,2.95rem)] font-semibold leading-[1.12] tracking-[-0.03em] text-[var(--ink)]"
            >
              {MANIFESTO_WORDS.map((word, idx) => {
                const isThesis = THESIS_WORDS.has(word);
                return (
                  <span
                    key={`${word}-${idx}`}
                    aria-hidden="true"
                    data-manifesto-word
                    className="relative inline-block mr-[0.26em] last:mr-0 will-change-[opacity,transform]"
                  >
                    <span>{word}</span>
                    {isThesis && (
                      <span
                        data-thesis-ember
                        aria-hidden="true"
                        style={{ opacity: 0 }}
                        className="pointer-events-none absolute inset-0 text-[#FF4D1C] will-change-[opacity]"
                      >
                        {word}
                      </span>
                    )}
                  </span>
                );
              })}
            </h3>

            <p
              data-about-reveal
              className="max-w-2xl text-base sm:text-[17px] leading-relaxed text-[var(--ink-secondary)]"
            >
              {site.extendedBio}
            </p>

            {/* Staggered Engineering Domains Pill Ledger */}
            <div ref={domainsRef} className="pt-2 space-y-2.5">
              <div className="font-mono-tabular text-[10px] tracking-[0.18em] uppercase text-[var(--ink-muted)]">
                ENGINEERING DOMAINS
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {ENGINEERING_DOMAINS.map((domain) => (
                  <span
                    key={domain.label}
                    data-domain-pill
                    className="inline-flex items-center gap-2 rounded-full border border-[var(--hairline)] bg-[var(--surface-card)] px-3.5 py-1.5 font-mono-tabular text-[11px] text-[var(--ink)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#FF4D1C]/65 hover:shadow-[0_12px_24px_-16px_rgba(255,77,28,0.55)]"
                  >
                    <span className="text-[10px] font-semibold text-[#FF4D1C]">
                      {domain.index}
                    </span>
                    <span>{domain.label}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Scroll-Synced Spine + Interactive Milestones & Credentials */}
          <div data-about-reveal className="space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--hairline)] pb-3">
              <div className="flex items-center gap-2.5 font-mono-tabular text-[11px] tracking-[0.18em] uppercase text-[var(--ink-muted)]">
                <span>MILESTONES &amp; CREDENTIALS</span>
                {isFineDesktop && (
                  <span className="hidden xl:inline-flex items-center gap-1.5 text-[9.5px] tracking-[0.14em] opacity-65">
                    <span>·</span>
                    <span>HOVER ROW TO PEEK</span>
                  </span>
                )}
              </div>
              <span className="font-mono-tabular text-[11px] text-[var(--ink-muted)]">
                0{milestones.length} ENTRIES
              </span>
            </div>

            {/* Milestones List with Left Scroll-Synced Glowing Ember Spine */}
            <div
              ref={milestonesWrapRef}
              onPointerLeave={handleMilestoneLeave}
              className="relative pl-6 sm:pl-7"
            >
              {/* Hairline vertical track */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-4 left-[7px] top-4 w-[2px] rounded-full bg-[var(--hairline)]"
              >
                {/* Scrubbed glowing Ember fill */}
                <span
                  ref={spineFillRef}
                  style={{ transform: 'scaleY(0)' }}
                  className="block h-full w-full origin-top rounded-full bg-[#FF4D1C] shadow-[0_0_12px_rgba(255,77,28,0.75)] will-change-transform"
                />
              </div>

              <div className="flex flex-col gap-3.5">
                {milestones.map((item, idx) => {
                  const isRowLit =
                    prefersReducedMotion ||
                    litMilestoneCount > idx ||
                    hoveredMilestoneId === item.id;

                  return (
                    <div
                      key={item.id}
                      onPointerEnter={(e) => handleMilestoneEnter(item.id, e)}
                      onPointerMove={handleMilestoneMove}
                      onPointerLeave={handleMilestoneLeave}
                      data-cursor={isFineDesktop ? 'PEEK' : undefined}
                      className="relative"
                    >
                      {/* Spine Registration Node Dot */}
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute -left-[22px] sm:-left-[26px] top-7 h-2.5 w-2.5 rounded-full border transition-all duration-300 ${
                          isRowLit
                            ? 'scale-110 border-[#FF4D1C] bg-[#FF4D1C] shadow-[0_0_12px_rgba(255,77,28,0.85)]'
                            : 'scale-90 border-[var(--hairline-strong)] bg-[var(--surface)]'
                        }`}
                      />

                      <SpotlightCard
                        theme={theme}
                        spotlightColor="#FF4D1C"
                        intensity={0.12}
                        borderGlow={0.75}
                        spotlightSize={320}
                        shape="circle"
                        className="group relative rounded-xl p-5 sm:px-6 sm:py-5 transition-colors duration-300"
                      >
                        {/* Left Ember Accent Bar on Hover */}
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-3 left-0 w-[3px] origin-top scale-y-0 rounded-r-full bg-[#FF4D1C] opacity-0 transition-all duration-300 ease-out group-hover:scale-y-100 group-hover:opacity-100"
                        />

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-baseline transition-transform duration-300 ease-out group-hover:translate-x-1.5">
                          <div className="sm:col-span-2 flex items-center justify-between sm:justify-start gap-2">
                            <span
                              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono-tabular text-[10px] font-semibold tracking-[0.14em] uppercase transition-all duration-300 ${
                                isRowLit
                                  ? 'border-[#FF4D1C]/65 bg-[#FF4D1C]/14 text-[#FF4D1C] shadow-[0_0_14px_-4px_rgba(255,77,28,0.65)]'
                                  : 'border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink-muted)]'
                              }`}
                            >
                              {item.period}
                            </span>

                            {/* Compact Inline Micro-SVG Icon Badge on Mobile / Touch Devices */}
                            {!isFineDesktop && (
                              <span
                                aria-hidden="true"
                                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--hairline)] bg-[var(--surface)]"
                              >
                                <MilestoneMobileBadge milestoneId={item.id} />
                              </span>
                            )}
                          </div>

                          <div className="sm:col-span-5 space-y-1">
                            <h4 className="text-base sm:text-[17px] font-semibold tracking-[-0.01em] text-[var(--ink)] transition-colors group-hover:text-[#FF4D1C]">
                              {item.title}
                            </h4>
                            <div className="flex items-center gap-2 font-mono-tabular text-[10px] tracking-[0.12em] uppercase text-[var(--ink-muted)]">
                              <span>{item.organization}</span>
                              <span className="opacity-35">·</span>
                              <span className="rounded border border-[var(--hairline)] bg-[var(--surface)] px-1.5 py-0.5 text-[9px] text-[var(--ink-secondary)]">
                                {item.tag}
                              </span>
                            </div>
                          </div>

                          <div className="sm:col-span-5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                            {item.detail}
                          </div>
                        </div>
                      </SpotlightCard>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

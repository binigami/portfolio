'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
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
  const scanlineRef = useRef<HTMLDivElement>(null);
  const mobileScanlineRef = useRef<HTMLDivElement>(null);
  const telemetryStageRef = useRef<HTMLDivElement>(null);
  const mobileTelemetryStageRef = useRef<HTMLDivElement>(null);
  const prevTelemetryIdRef = useRef<string | null>(null);

  const marqueeTrackARef = useRef<HTMLDivElement>(null);
  const marqueeTrackBRef = useRef<HTMLDivElement>(null);

  const prefersReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    () => false
  );

  // Scroll-active milestone index [0..milestones.length-1] + optional hover/tap override
  const [scrollActiveIdx, setScrollActiveIdx] = useState<number>(0);
  const [litMilestoneCount, setLitMilestoneCount] = useState<number>(1);
  const [overrideIdx, setOverrideIdx] = useState<number | null>(null);

  const activeIdx = overrideIdx !== null ? overrideIdx : scrollActiveIdx;
  const activeMilestone = milestones[activeIdx] ?? milestones[0];

  // Lenis scroll-velocity reactive skew on the dual marquee bands
  useEffect(() => {
    ensureGsapRegistered();
    const trackA = marqueeTrackARef.current;
    const trackB = marqueeTrackBRef.current;
    if (!trackA || !trackB || prefersReducedMotion) return undefined;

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
  }, [velocityRef, prefersReducedMotion]);

  // Brief horizontal Ember laser scanline sweep + crisp crossfade whenever active telemetry changes
  useEffect(() => {
    const id = activeMilestone?.id ?? '';
    if (prevTelemetryIdRef.current === null) {
      prevTelemetryIdRef.current = id;
      return;
    }
    if (prevTelemetryIdRef.current === id) return;
    prevTelemetryIdRef.current = id;

    if (prefersReducedMotion) return;

    const lasers = [scanlineRef.current, mobileScanlineRef.current].filter(
      (el): el is HTMLDivElement => Boolean(el)
    );
    const stages = [
      telemetryStageRef.current,
      mobileTelemetryStageRef.current,
    ].filter((el): el is HTMLDivElement => Boolean(el));

    if (lasers.length) {
      gsap.fromTo(
        lasers,
        { yPercent: -10, scaleY: 1.6, opacity: 0 },
        {
          yPercent: 1050,
          scaleY: 0.8,
          opacity: 0,
          duration: 0.52,
          ease: 'power2.inOut',
          keyframes: [
            { opacity: 0.95, scaleY: 1.8, duration: 0.12 },
            { opacity: 0.75, yPercent: 600, scaleY: 1.1, duration: 0.24 },
            { opacity: 0, yPercent: 1050, scaleY: 0.6, duration: 0.16 },
          ],
          overwrite: 'auto',
        }
      );
    }

    if (stages.length) {
      gsap.fromTo(
        stages,
        { opacity: 0.35, y: 6 },
        {
          opacity: 1,
          y: 0,
          duration: 0.32,
          ease: 'power2.out',
          overwrite: 'auto',
        }
      );
    }
  }, [activeMilestone?.id, prefersReducedMotion]);

  // ScrollTrigger choreography: Manifesto words, Domains pills, Circuit spine & Milestone sync
  useGSAP(
    () => {
      ensureGsapRegistered();
      const section = sectionRef.current;
      if (!section) return;

      const reduced = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches;

      // 1. General editorial reveal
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

      // 2. Word-by-word scroll-lit manifesto with theme-safe Ember flash pass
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

            const emberOverlay = wordEl.querySelector<HTMLElement>(
              '[data-thesis-ember]'
            );
            if (emberOverlay) {
              tl.fromTo(
                emberOverlay,
                { opacity: 0 },
                { opacity: 1, duration: 0.18, ease: 'power2.out' },
                startAt
              ).to(
                emberOverlay,
                { opacity: 0, duration: 0.34, ease: 'power2.inOut' },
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

      // 4. Scrubbed Ember circuit spine driving active milestone & left sticky Telemetry Core
      const milestonesWrap = milestonesWrapRef.current;
      const spineFill = spineFillRef.current;
      if (milestonesWrap && spineFill) {
        if (reduced) {
          gsap.set(spineFill, { scaleY: 1 });
        } else {
          gsap.set(spineFill, { scaleY: 0 });
          let lastCount = -1;
          let lastActive = -1;

          ScrollTrigger.create({
            trigger: milestonesWrap,
            start: 'top 72%',
            end: 'bottom 52%',
            scrub: 0.35,
            onUpdate: (self) => {
              const p = self.progress;
              spineFill.style.transform = `scaleY(${p.toFixed(4)})`;

              const count =
                p < 0.05
                  ? 1
                  : p < 0.44
                    ? 1
                    : p < 0.8
                      ? 2
                      : milestones.length;

              if (count !== lastCount) {
                lastCount = count;
                setLitMilestoneCount(count);
              }

              const nextActive = Math.min(
                milestones.length - 1,
                Math.max(0, Math.floor(p * milestones.length))
              );
              if (nextActive !== lastActive) {
                lastActive = nextActive;
                setScrollActiveIdx(nextActive);
              }
            },
          });
        }
      }
    },
    { scope: sectionRef }
  );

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
        {/* Sticky Left Identity Rail + Scroll-Driven Live CAD Telemetry Core */}
        <aside className="lg:col-span-4 lg:sticky lg:top-28 lg:self-start space-y-6">
          <div data-about-reveal className="space-y-3.5">
            <div className="flex items-center gap-2.5 font-mono-tabular text-[11px] tracking-[0.18em] uppercase text-[var(--ink-muted)]">
              <span className="text-[#FF4D1C] font-semibold">02</span>
              <span>/</span>
              <span>ABOUT</span>
              <span className="opacity-35">·</span>
              <span>TELEMETRY CORE</span>
            </div>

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
              <h2 className="font-display text-4xl sm:text-[3.3rem] uppercase leading-[0.93] text-[var(--ink)]">
                {site.name}
              </h2>
              <p className="mt-1.5 font-mono-tabular text-xs tracking-[0.08em] text-[var(--ink-muted)]">
                {site.education} — {site.location}
              </p>
            </div>
          </div>

          {/* Live Scroll-Driven Obsidian CAD Telemetry Viewport (Desktop Sticky Left Rail) */}
          <div
            data-about-reveal
            className="relative hidden lg:block overflow-hidden rounded-2xl border border-[var(--hairline-strong)] bg-[#0A0D14] p-4 shadow-[0_24px_54px_-24px_rgba(0,0,0,0.68)]"
          >
            {/* Architectural drafting grid backdrop */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-30"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(244,242,236,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(244,242,236,0.06) 1px, transparent 1px)',
                backgroundSize: '24px 24px',
              }}
            />

            {/* Live rotating concentric SVG reticle rings behind active schematic */}
            <svg
              aria-hidden="true"
              viewBox="0 0 220 220"
              className="pointer-events-none absolute left-1/2 top-1/2 h-[205px] w-[205px] -translate-x-1/2 -translate-y-1/2 opacity-22"
            >
              <circle
                cx="110"
                cy="110"
                r="94"
                fill="none"
                stroke="#F4F2EC"
                strokeWidth="0.7"
                strokeDasharray="4 6"
                className="origin-center animate-[spin_28s_linear_infinite] motion-reduce:animate-none"
              />
              <circle
                cx="110"
                cy="110"
                r="72"
                fill="none"
                stroke="#FF4D1C"
                strokeWidth="0.85"
                strokeDasharray="24 44"
                className="origin-center animate-[spin_18s_linear_infinite_reverse] motion-reduce:animate-none"
              />
            </svg>

            {/* 4 Ember Corner Registration Ticks */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-2 top-2 h-2.5 w-2.5 border-l-[1.5px] border-t-[1.5px] border-[#FF4D1C]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-2 top-2 h-2.5 w-2.5 border-r-[1.5px] border-t-[1.5px] border-[#FF4D1C]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-2 left-2 h-2.5 w-2.5 border-b-[1.5px] border-l-[1.5px] border-[#FF4D1C]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-2 right-2 h-2.5 w-2.5 border-b-[1.5px] border-r-[1.5px] border-[#FF4D1C]"
            />

            {/* Horizontal Ember Laser Scanline Sweep (fires on milestone transition) */}
            <div
              ref={scanlineRef}
              aria-hidden="true"
              style={{ opacity: 0 }}
              className="pointer-events-none absolute inset-x-0 top-0 z-20 h-3 bg-gradient-to-b from-transparent via-[#FF4D1C]/85 to-transparent shadow-[0_0_24px_rgba(255,77,28,0.9)] will-change-transform"
            />

            {/* Top Readout Bar */}
            <div className="relative z-10 mb-3 flex items-center justify-between border-b border-[#F4F2EC]/10 pb-2 font-mono-tabular text-[9.5px] tracking-[0.15em] uppercase">
              <span className="inline-flex items-center gap-1.5 text-[#C7CDD9]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D1C]" />
                <span>SYS // LHE 31.52°N</span>
              </span>
              <span className="text-[#FF4D1C] font-semibold">
                0{activeIdx + 1} / 0{milestones.length}
              </span>
            </div>

            {/* Active Morphing Telemetry Graphic */}
            <div
              ref={telemetryStageRef}
              className="relative z-10 h-[176px] w-full"
            >
              <MilestoneHologramGraphic
                milestoneId={activeMilestone?.id ?? 'itu-bscs'}
              />
            </div>

            {/* Quick State Selector Dots */}
            <div className="relative z-10 mt-3 flex items-center justify-between border-t border-[#F4F2EC]/10 pt-2.5">
              <span className="font-mono-tabular text-[8.5px] tracking-[0.14em] uppercase text-[#7E869B]">
                {overrideIdx !== null ? 'MANUAL LOCK' : 'SCROLL SYNCED'}
              </span>
              <div className="flex items-center gap-1.5">
                {milestones.map((m, idx) => {
                  const selected = idx === activeIdx;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      aria-label={`Inspect telemetry for ${m.title}`}
                      onClick={() => setOverrideIdx(idx)}
                      className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                        selected
                          ? 'w-6 bg-[#FF4D1C]'
                          : 'w-2 bg-[#F4F2EC]/25 hover:bg-[#F4F2EC]/50'
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* Monospace Identity Ledger Card */}
          <div
            data-about-reveal
            className="rounded-2xl border border-[var(--hairline)] bg-[var(--surface-card)]/90 px-5 py-0.5 backdrop-blur-sm"
          >
            <dl className="divide-y divide-[var(--hairline-subtle)] text-xs">
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="font-mono-tabular text-[10px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                  Handle
                </dt>
                <dd className="font-mono-tabular font-medium text-[var(--ink)]">
                  {site.wordmark}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="font-mono-tabular text-[10px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                  Base
                </dt>
                <dd className="font-mono-tabular font-medium text-[var(--ink)]">
                  {site.location}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="font-mono-tabular text-[10px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                  Degree
                </dt>
                <dd className="font-mono-tabular font-medium text-[var(--ink)]">
                  BSCS @ ITU
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="font-mono-tabular text-[10px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                  Recognition
                </dt>
                <dd className="font-mono-tabular font-semibold text-[#FF4D1C]">
                  XR Hackathon 3.0 · 1st
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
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
          <div data-about-reveal className="pt-0.5">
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

        {/* Right Editorial Column: Scroll-Lit Manifesto + Bio + Domains + Active Circuit Spine */}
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

          {/* Scroll-Synced Ember Circuit Spine + Auto-Illuminating Milestones */}
          <div data-about-reveal className="space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--hairline)] pb-3">
              <div className="flex items-center gap-2.5 font-mono-tabular text-[11px] tracking-[0.18em] uppercase text-[var(--ink-muted)]">
                <span>MILESTONES &amp; CREDENTIALS</span>
                <span className="hidden sm:inline opacity-40">·</span>
                <span className="hidden sm:inline text-[10px] text-[#FF4D1C]">
                  SCROLL OR HOVER TO INSPECT
                </span>
              </div>
              <span className="font-mono-tabular text-[11px] text-[var(--ink-muted)]">
                0{milestones.length} ENTRIES
              </span>
            </div>

            <div
              ref={milestonesWrapRef}
              onPointerLeave={() => setOverrideIdx(null)}
              className="relative space-y-4"
            >
              {/* Mobile & Tablet (<lg): Compact Top-Sticky Scroll-Driven Telemetry Core */}
              <div className="sticky top-[68px] z-30 lg:hidden">
                <div className="relative overflow-hidden rounded-xl border border-[#FF4D1C]/35 bg-[#0A0D14]/94 p-3 shadow-[0_18px_40px_-18px_rgba(0,0,0,0.8)] backdrop-blur-xl">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-28"
                    style={{
                      backgroundImage:
                        'linear-gradient(to right, rgba(244,242,236,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(244,242,236,0.06) 1px, transparent 1px)',
                      backgroundSize: '20px 20px',
                    }}
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-1.5 top-1.5 h-2 w-2 border-l border-t border-[#FF4D1C]"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute right-1.5 top-1.5 h-2 w-2 border-r border-t border-[#FF4D1C]"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-1.5 left-1.5 h-2 w-2 border-b border-l border-[#FF4D1C]"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-1.5 right-1.5 h-2 w-2 border-b border-r border-[#FF4D1C]"
                  />
                  <div
                    ref={mobileScanlineRef}
                    aria-hidden="true"
                    style={{ opacity: 0 }}
                    className="pointer-events-none absolute inset-x-0 top-0 z-20 h-2.5 bg-gradient-to-b from-transparent via-[#FF4D1C]/85 to-transparent will-change-transform"
                  />

                  <div className="relative z-10 mb-2 flex items-center justify-between border-b border-[#F4F2EC]/10 pb-1.5 font-mono-tabular text-[9px] tracking-[0.14em] uppercase">
                    <span className="inline-flex items-center gap-1.5 text-[#C7CDD9]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D1C]" />
                      <span>SYS // LHE 31.52°N</span>
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[#FF4D1C]">
                        0{activeIdx + 1} / 0{milestones.length}
                      </span>
                    </div>
                  </div>

                  <div
                    ref={mobileTelemetryStageRef}
                    className="relative z-10 h-[152px] w-full"
                  >
                    <MilestoneHologramGraphic
                      milestoneId={activeMilestone?.id ?? 'itu-bscs'}
                    />
                  </div>
                </div>
              </div>

              <div className="relative pl-6 sm:pl-7">
              {/* Hairline vertical circuit track */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-4 left-[7px] top-4 w-[2px] rounded-full bg-[var(--hairline)]"
              >
                <span
                  ref={spineFillRef}
                  style={{ transform: 'scaleY(0)' }}
                  className="block h-full w-full origin-top rounded-full bg-[#FF4D1C] shadow-[0_0_14px_rgba(255,77,28,0.8)] will-change-transform"
                />
              </div>

              <div className="flex flex-col gap-3.5">
                {milestones.map((item, idx) => {
                  const isActiveRow = idx === activeIdx;
                  const isNodePassed =
                    prefersReducedMotion || litMilestoneCount > idx || isActiveRow;

                  return (
                    <div
                      key={item.id}
                      onMouseEnter={() => setOverrideIdx(idx)}
                      onClick={() => setOverrideIdx(idx)}
                      data-cursor="INSPECT"
                      className="relative cursor-pointer"
                    >
                      {/* Glowing Spine Circuit Node Dot */}
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute -left-[22px] sm:-left-[26px] top-7 h-2.5 w-2.5 rounded-full border transition-all duration-300 ${
                          isActiveRow
                            ? 'scale-125 border-[#FF4D1C] bg-[#FF4D1C] shadow-[0_0_14px_rgba(255,77,28,0.95)]'
                            : isNodePassed
                              ? 'scale-105 border-[#FF4D1C]/80 bg-[#FF4D1C]/80'
                              : 'scale-90 border-[var(--hairline-strong)] bg-[var(--surface)]'
                        }`}
                      />

                      <SpotlightCard
                        theme={theme}
                        spotlightColor="#FF4D1C"
                        intensity={isActiveRow ? 0.17 : 0.1}
                        borderGlow={isActiveRow ? 0.92 : 0.65}
                        spotlightSize={340}
                        shape="circle"
                        className={`group relative rounded-xl p-5 sm:px-6 sm:py-5 transition-all duration-300 ${
                          isActiveRow
                            ? 'ring-1 ring-[#FF4D1C]/45 shadow-[0_18px_42px_-24px_rgba(255,77,28,0.38)]'
                            : ''
                        }`}
                      >
                        {/* Left Ember Indicator Bar — auto-slides in when active on scroll OR hover */}
                        <span
                          aria-hidden="true"
                          className={`pointer-events-none absolute inset-y-3 left-0 w-[3px] origin-top rounded-r-full bg-[#FF4D1C] transition-all duration-300 ease-out ${
                            isActiveRow
                              ? 'scale-y-100 opacity-100'
                              : 'scale-y-0 opacity-0 group-hover:scale-y-100 group-hover:opacity-100'
                          }`}
                        />

                        <div
                          className={`grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-baseline transition-transform duration-300 ease-out ${
                            isActiveRow
                              ? 'translate-x-1.5'
                              : 'group-hover:translate-x-1.5'
                          }`}
                        >
                          <div className="sm:col-span-2 flex items-center justify-between sm:justify-start gap-2">
                            <span
                              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono-tabular text-[10px] font-semibold tracking-[0.14em] uppercase transition-all duration-300 ${
                                isNodePassed
                                  ? 'border-[#FF4D1C]/70 bg-[#FF4D1C]/15 text-[#FF4D1C] shadow-[0_0_14px_-4px_rgba(255,77,28,0.65)]'
                                  : 'border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink-muted)]'
                              }`}
                            >
                              {item.period}
                            </span>

                            <span
                              aria-hidden="true"
                              className="inline-flex lg:hidden h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--hairline)] bg-[var(--surface)]"
                            >
                              <MilestoneMobileBadge milestoneId={item.id} />
                            </span>
                          </div>

                          <div className="sm:col-span-5 space-y-1">
                            <h4
                              className={`text-base sm:text-[17px] font-semibold tracking-[-0.01em] transition-colors ${
                                isActiveRow
                                  ? 'text-[#FF4D1C]'
                                  : 'text-[var(--ink)] group-hover:text-[#FF4D1C]'
                              }`}
                            >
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
      </div>
    </section>
  );
}

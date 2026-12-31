'use client';

import { useEffect, useRef } from 'react';
import { ArrowUpRight } from 'lucide-react';
import Magnet from '@/components/Magnet';
import ScrambledText from '@/components/ScrambledText';
import SpotlightCard from '@/components/SpotlightCard';
import { useSmoothScroll } from '@/components/SmoothScrollProvider';
import { useTheme } from '@/components/ThemeProvider';
import { marqueeItems, milestones, site } from '@/data/portfolio';
import { ensureGsapRegistered, gsap, useGSAP } from '@/lib/gsap';

const ENGINEERING_DOMAINS = [
  { index: '01', label: 'Local-First Systems' },
  { index: '02', label: 'PC ↔ Android Continuity' },
  { index: '03', label: 'Computer Vision' },
  { index: '04', label: 'Linux & Infra' },
] as const;

export default function AboutSection() {
  const { velocityRef, scrollTo } = useSmoothScroll();
  const { theme } = useTheme();
  const sectionRef = useRef<HTMLElement>(null);
  const marqueeTrackARef = useRef<HTMLDivElement>(null);
  const marqueeTrackBRef = useRef<HTMLDivElement>(null);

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
      const clamped = Math.max(-7, Math.min(7, v * 0.22));
      skewA(clamped);
      skewB(-clamped * 0.85);
    };

    gsap.ticker.add(onTick);
    return () => {
      gsap.ticker.remove(onTick);
    };
  }, [velocityRef]);

  useGSAP(
    () => {
      ensureGsapRegistered();
      const section = sectionRef.current;
      if (!section) return;

      const reduced = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches;
      if (reduced) return;

      gsap.from(section.querySelectorAll('[data-about-reveal]'), {
        y: 24,
        opacity: 0,
        duration: 0.62,
        stagger: 0.07,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: section.querySelector('[data-about-body]'),
          start: 'top 80%',
          once: true,
        },
      });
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

      {/* Main Editorial Engineering Dossier Grid */}
      <div
        data-about-body
        className="relative z-10 mx-auto grid max-w-[1440px] grid-cols-1 gap-12 px-5 py-24 sm:px-10 sm:py-32 lg:grid-cols-12 lg:gap-14"
      >
        {/* Left Identity Rail */}
        <aside className="lg:col-span-4 space-y-7">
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

        {/* Right Editorial Column: Statement + Bio + Engineering Domains + Tactile Milestones */}
        <div className="lg:col-span-8 space-y-11">
          <div data-about-reveal className="space-y-5">
            <ScrambledText
              radius={105}
              duration={0.85}
              speed={0.55}
              scrambleChars="01/:#"
              scrambleColor="#FF4D1C"
              intro={false}
              className="font-sans text-[clamp(1.7rem,3.4vw,2.85rem)] font-semibold leading-[1.1] tracking-[-0.03em] text-[var(--ink)]"
            >
              Software that stays fast, private, and useful when the cloud drops.
            </ScrambledText>

            <p className="max-w-2xl text-base sm:text-[17px] leading-relaxed text-[var(--ink-secondary)]">
              {site.extendedBio}
            </p>

            {/* Compact Engineering Domains Pill Ledger */}
            <div className="pt-2 space-y-2.5">
              <div className="font-mono-tabular text-[10px] tracking-[0.18em] uppercase text-[var(--ink-muted)]">
                ENGINEERING DOMAINS
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {ENGINEERING_DOMAINS.map((domain) => (
                  <span
                    key={domain.label}
                    className="inline-flex items-center gap-2 rounded-full border border-[var(--hairline)] bg-[var(--surface-card)] px-3.5 py-1.5 font-mono-tabular text-[11px] text-[var(--ink)] transition-colors duration-200 hover:border-[#FF4D1C]/60"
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

          {/* Tactile Spotlight Milestones & Credentials */}
          <div data-about-reveal className="space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--hairline)] pb-3">
              <span className="font-mono-tabular text-[11px] tracking-[0.18em] uppercase text-[var(--ink-muted)]">
                MILESTONES &amp; CREDENTIALS
              </span>
              <span className="font-mono-tabular text-[11px] text-[var(--ink-muted)]">
                0{milestones.length} ENTRIES
              </span>
            </div>

            <div className="flex flex-col gap-3">
              {milestones.map((item) => (
                <SpotlightCard
                  key={item.id}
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
                    <div className="sm:col-span-2 flex items-center gap-2 font-mono-tabular text-[11px] font-semibold tracking-[0.14em] uppercase text-[#FF4D1C]">
                      <span>{item.period}</span>
                    </div>

                    <div className="sm:col-span-5 space-y-1">
                      <h3 className="text-base sm:text-[17px] font-semibold tracking-[-0.01em] text-[var(--ink)] transition-colors group-hover:text-[#FF4D1C]">
                        {item.title}
                      </h3>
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
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

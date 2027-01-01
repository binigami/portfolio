'use client';

import { useRef } from 'react';
import Image from 'next/image';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import HeroBackgroundCanvas from '@/components/HeroBackgroundCanvas';
import Magnet from '@/components/Magnet';
import { useSmoothScroll } from '@/components/SmoothScrollProvider';
import { useTheme } from '@/components/ThemeProvider';
import { site } from '@/data/portfolio';
import { ensureGsapRegistered, gsap, SplitText, useGSAP } from '@/lib/gsap';

export default function HeroSection() {
  const { scrollTo } = useSmoothScroll();
  const { theme } = useTheme();
  const sectionRef = useRef<HTMLElement>(null);
  const curtainRef = useRef<HTMLDivElement>(null);
  const leftWordRef = useRef<HTMLSpanElement>(null);
  const rightWordRef = useRef<HTMLSpanElement>(null);
  const portraitWrapRef = useRef<HTMLDivElement>(null);
  const frameSvgRef = useRef<SVGSVGElement>(null);
  const exitVeilRef = useRef<HTMLDivElement>(null);
  const metaLeftRef = useRef<HTMLDivElement>(null);
  const metaRightRef = useRef<HTMLDivElement>(null);
  const scrollProgressRef = useRef(0);

  useGSAP(
    () => {
      ensureGsapRegistered();
      const section = sectionRef.current;
      const curtain = curtainRef.current;
      const leftWord = leftWordRef.current;
      const rightWord = rightWordRef.current;
      const portraitWrap = portraitWrapRef.current;
      const frameSvg = frameSvgRef.current;
      const exitVeil = exitVeilRef.current;
      if (!section || !leftWord || !rightWord || !portraitWrap || !exitVeil) return;

      const prefersReduced = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches;

      const seenKey = 'binigami_v2_intro_seen';
      let alreadySeen = false;
      try {
        alreadySeen = window.sessionStorage.getItem(seenKey) === '1';
      } catch {
        alreadySeen = true;
      }

      const drawPaths = frameSvg
        ? Array.from(frameSvg.querySelectorAll<SVGGeometryElement>('[data-draw]'))
        : [];

      if (prefersReduced) {
        if (curtain) gsap.set(curtain, { autoAlpha: 0, display: 'none' });
        gsap.set(portraitWrap, { opacity: 1, y: 0, scale: 1 });
        gsap.set(exitVeil, { opacity: 0 });
        return;
      }

      // Guarantee portrait renders at full 100% opacity and crisp contrast immediately at y = 0
      gsap.set(portraitWrap, { opacity: 1, y: 0, scale: 1 });

      // Prepare SVG architectural gridlines & calibrated reticle paths
      drawPaths.forEach((path) => {
        const len = path.getTotalLength();
        gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
      });

      // SplitText on left ("BI") & right ("LAL") for character rise while preserving split-apart halves
      const splitLeft = SplitText.create(leftWord, {
        type: 'chars',
        mask: 'chars',
        aria: 'none',
      });
      const splitRight = SplitText.create(rightWord, {
        type: 'chars',
        mask: 'chars',
        aria: 'none',
      });
      const allChars = [
        ...(splitLeft.chars as HTMLElement[]),
        ...(splitRight.chars as HTMLElement[]),
      ];

      const introTl = gsap.timeline({
        defaults: { ease: 'power3.out' },
        onComplete: () => {
          try {
            window.sessionStorage.setItem(seenKey, '1');
          } catch {
            // ignore storage errors
          }
        },
      });

      if (curtain && !alreadySeen) {
        gsap.set(curtain, { autoAlpha: 1, yPercent: 0 });
        introTl
          .to(curtain.querySelector('[data-curtain-bar]'), {
            scaleX: 1,
            duration: 0.28,
            ease: 'power2.inOut',
          })
          .to(
            curtain,
            {
              yPercent: -102,
              duration: 0.42,
              ease: 'power4.inOut',
              onComplete: () => {
                gsap.set(curtain, { display: 'none' });
              },
            },
            0.24
          );
      } else if (curtain) {
        gsap.set(curtain, { display: 'none' });
      }

      const contentStart = !alreadySeen ? 0.36 : 0.04;

      introTl
        .from(
          allChars,
          {
            yPercent: 108,
            duration: 0.68,
            stagger: 0.045,
            ease: 'power4.out',
          },
          contentStart
        )
        .to(
          drawPaths,
          {
            strokeDashoffset: 0,
            duration: 0.85,
            stagger: 0.03,
            ease: 'power2.out',
          },
          contentStart + 0.08
        )
        .from(
          [metaLeftRef.current, metaRightRef.current],
          {
            y: 16,
            opacity: 0,
            duration: 0.55,
            stagger: 0.08,
          },
          contentStart + 0.2
        );

      // Pinned scroll-exit choreography: BILAL splits horizontally + seamless transition into About
      const isMobileViewport = window.innerWidth < 768;
      const exitTl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: isMobileViewport ? '+=82%' : '+=115%',
          pin: true,
          scrub: isMobileViewport ? 0.45 : 0.55,
          anticipatePin: 1,
          refreshPriority: 10,
          onUpdate: (self) => {
            scrollProgressRef.current = self.progress;
          },
        },
      });

      exitTl
        .to(
          leftWord,
          {
            xPercent: -52,
            opacity: 0.2,
            ease: 'none',
          },
          0
        )
        .to(
          rightWord,
          {
            xPercent: 52,
            opacity: 0.2,
            ease: 'none',
          },
          0
        )
        .fromTo(
          [metaLeftRef.current, metaRightRef.current],
          { y: 0, opacity: 1 },
          {
            y: -26,
            opacity: 0,
            ease: 'none',
            immediateRender: false,
          },
          0.04
        )
        .to(
          frameSvg,
          {
            scale: 1.07,
            opacity: 0.12,
            ease: 'none',
          },
          0.06
        )
        .fromTo(
          portraitWrap,
          { y: 0, scale: 1, opacity: 1 },
          {
            y: -22,
            scale: 0.96,
            opacity: 0.08,
            ease: 'none',
            immediateRender: false,
          },
          0.18
        )
        .to(
          exitVeil,
          {
            opacity: 1,
            ease: 'power1.inOut',
          },
          0.62
        );

      return () => {
        splitLeft.revert();
        splitRight.revert();
      };
    },
    { scope: sectionRef }
  );

  return (
    <section
      id="hero"
      ref={sectionRef}
      data-theme-surface={theme}
      className="relative h-[100svh] min-h-[600px] sm:min-h-[640px] w-full overflow-x-clip bg-[var(--surface)] text-[var(--ink)]"
    >
      {/* SessionStorage-guarded masked curtain intro (<0.75s) */}
      <div
        ref={curtainRef}
        aria-hidden="true"
        className="fixed inset-0 z-[80] flex flex-col items-center justify-center bg-[#0A0B0E] text-[#F4F2EC] pointer-events-none"
        style={{ opacity: 0 }}
      >
        <div className="flex flex-col items-center gap-3">
          <span className="font-sans text-lg font-bold tracking-[-0.03em]">
            {site.wordmark}
          </span>
          <div className="h-[2px] w-32 overflow-hidden bg-[#F4F2EC]/15">
            <div
              data-curtain-bar
              className="h-full w-full origin-left scale-x-0 bg-[#FF4D1C]"
            />
          </div>
        </div>
      </div>

      {/* Dedicated 60fps Interactive Magnetic Dot-Matrix / Vector Field strictly behind typography & portrait (z-0) */}
      <HeroBackgroundCanvas scrollProgressRef={scrollProgressRef} />

      {/* Crisp animated SVG architectural reticle, concentric calibration rings & crosshair ticks */}
      <svg
        ref={frameSvgRef}
        aria-hidden="true"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 z-[2] h-full w-full"
      >
        {/* Outer editorial frame lines */}
        <line
          data-draw
          x1="48"
          y1="96"
          x2="1392"
          y2="96"
          stroke="var(--ink)"
          strokeOpacity="0.14"
          strokeWidth="1"
        />
        <line
          data-draw
          x1="48"
          y1="856"
          x2="1392"
          y2="856"
          stroke="var(--ink)"
          strokeOpacity="0.14"
          strokeWidth="1"
        />
        <line
          data-draw
          x1="48"
          y1="96"
          x2="48"
          y2="856"
          stroke="var(--ink)"
          strokeOpacity="0.12"
          strokeWidth="1"
        />
        <line
          data-draw
          x1="1392"
          y1="96"
          x2="1392"
          y2="856"
          stroke="var(--ink)"
          strokeOpacity="0.12"
          strokeWidth="1"
        />

        {/* Concentric optical calibration rings centered behind BILAL & portrait */}
        <circle
          data-draw
          cx="720"
          cy="484"
          r="352"
          fill="none"
          stroke="var(--ink)"
          strokeOpacity="0.11"
          strokeWidth="1"
        />
        <circle
          data-draw
          cx="720"
          cy="484"
          r="254"
          fill="none"
          stroke="var(--ink)"
          strokeOpacity="0.09"
          strokeWidth="1"
        />

        {/* Vertical Ember optical axis */}
        <line
          data-draw
          x1="720"
          y1="96"
          x2="720"
          y2="275"
          stroke="#FF4D1C"
          strokeOpacity="0.62"
          strokeWidth="1"
        />

        {/* Framing reticle corners around central portrait zone */}
        <path
          data-draw
          d="M 455 240 L 455 206 L 489 206"
          fill="none"
          stroke="var(--ink)"
          strokeOpacity="0.52"
          strokeWidth="1.5"
        />
        <path
          data-draw
          d="M 985 240 L 985 206 L 951 206"
          fill="none"
          stroke="var(--ink)"
          strokeOpacity="0.52"
          strokeWidth="1.5"
        />
        <path
          data-draw
          d="M 455 776 L 455 810 L 489 810"
          fill="none"
          stroke="#FF4D1C"
          strokeOpacity="0.78"
          strokeWidth="1.5"
        />
        <path
          data-draw
          d="M 985 776 L 985 810 L 951 810"
          fill="none"
          stroke="#FF4D1C"
          strokeOpacity="0.78"
          strokeWidth="1.5"
        />

        {/* Flanking precision crosshair ticks */}
        <path
          data-draw
          d="M 214 468 H 242 M 228 454 V 482"
          stroke="var(--ink)"
          strokeOpacity="0.42"
          strokeWidth="1.25"
        />
        <path
          data-draw
          d="M 1198 468 H 1226 M 1212 454 V 482"
          stroke="var(--ink)"
          strokeOpacity="0.42"
          strokeWidth="1.25"
        />

        {/* Outer lower corner registration crosshairs */}
        <path
          data-draw
          d="M 38 856 H 58 M 48 846 V 866"
          stroke="var(--ink)"
          strokeOpacity="0.38"
          strokeWidth="1.15"
        />
        <path
          data-draw
          d="M 1382 856 H 1402 M 1392 846 V 866"
          stroke="var(--ink)"
          strokeOpacity="0.38"
          strokeWidth="1.15"
        />
      </svg>

      {/* Main Hero Stage Grid */}
      <div className="relative z-10 mx-auto flex h-full w-full max-w-[1440px] flex-col justify-between px-5 pt-22 pb-6 sm:px-10 sm:pt-26 sm:pb-8">
        {/* Top Metadata Band */}
        <div className="flex flex-wrap items-center justify-between gap-3 font-mono-tabular text-[10px] sm:text-[11px] tracking-[0.14em] uppercase text-[var(--ink-muted)]">
          <div className="flex items-center gap-2.5">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#FF4D1C]" />
            <span className="text-[var(--ink)] font-medium">{site.name}</span>
            <span className="hidden sm:inline opacity-45">/</span>
            <span className="hidden sm:inline">{site.education}</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden md:inline">{site.coordinates}</span>
            <span className="text-[var(--ink)] font-medium">
              XR HACKATHON 3.0 · 1ST PLACE
            </span>
          </div>
        </div>

        {/* Center Monumental Split-Apart Typography + Untouched Authentic Portrait */}
        <div className="relative flex flex-1 items-end justify-center overflow-visible">
          {/* Giant BILAL behind the portrait — splits left ("BI") and right ("LAL") on scroll */}
          <h1
            aria-label={`${site.name} — ${site.role}`}
            className="pointer-events-none absolute inset-x-0 top-[46%] sm:top-[44%] -translate-y-1/2 z-10 flex items-center justify-center select-none font-display split-display text-[clamp(7.4rem,27vw,25rem)] leading-[0.82] tracking-[-0.025em] text-[var(--ink)]"
          >
            <span ref={leftWordRef} className="inline-block will-change-transform">
              BI
            </span>
            <span ref={rightWordRef} className="inline-block will-change-transform">
              LAL
            </span>
          </h1>

          {/* Untouched Razor-Sharp Portrait in front of BILAL at full opacity: 1 and normal blend mode in BOTH Light and Dark modes */}
          <div
            ref={portraitWrapRef}
            className="relative z-30 mx-auto flex items-end justify-center w-[min(78vw,430px)] sm:w-[min(52vw,490px)] lg:w-[min(37vw,520px)] aspect-square opacity-100 mix-blend-normal will-change-transform"
            style={{ opacity: 1, mixBlendMode: 'normal' }}
          >
            <Image
              src={site.portraitPath}
              alt="Portrait of Muhammad Bilal"
              width={800}
              height={800}
              priority
              sizes="(max-width: 640px) 78vw, (max-width: 1024px) 52vw, 520px"
              className="h-full w-full object-contain object-bottom opacity-100 mix-blend-normal select-none pointer-events-none"
              style={{
                opacity: 1,
                mixBlendMode: 'normal',
                maskImage: 'linear-gradient(to bottom, black 88%, transparent 100%)',
                WebkitMaskImage:
                  'linear-gradient(to bottom, black 88%, transparent 100%)',
              }}
            />
          </div>
        </div>

        {/* Bottom Editorial Flanking Blocks */}
        <div className="relative z-40 grid grid-cols-1 gap-4 pt-3 sm:grid-cols-12 sm:items-end">
          <div ref={metaLeftRef} className="sm:col-span-5 space-y-1.5">
            <p className="text-sm sm:text-[15px] leading-snug text-[var(--ink)] max-w-md font-medium">
              {site.bio}
            </p>
            <p className="font-mono-tabular text-[11px] tracking-[0.08em] text-[var(--ink-muted)]">
              {site.education} · Lead Architect, Jugaad OS · {site.location}
            </p>
          </div>

          <div
            ref={metaRightRef}
            className="sm:col-span-7 flex flex-wrap items-center justify-between sm:justify-end gap-3"
          >
            <Magnet padding={26} magnetStrength={4} maxOffset={8}>
              <button
                type="button"
                onClick={() => scrollTo('#work', 0)}
                data-cursor="EXPLORE"
                className="inline-flex items-center gap-2 rounded-full bg-[var(--surface-invert)] px-5 py-2.5 text-xs font-semibold tracking-[0.08em] uppercase text-[var(--ink-invert)] transition-colors hover:bg-[#FF4D1C] hover:text-[#F4F2EC] cursor-pointer"
              >
                <span>Selected Work</span>
                <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </Magnet>

            <Magnet padding={26} magnetStrength={4} maxOffset={8}>
              <a
                href={site.githubUrl}
                target="_blank"
                rel="noreferrer"
                data-cursor="OPEN ↗"
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hairline-strong)] bg-[var(--surface-glass)] px-4 py-2.5 font-mono-tabular text-[11px] font-medium tracking-[0.12em] uppercase text-[var(--ink)] backdrop-blur-sm transition-colors hover:border-[var(--ink)] hover:bg-[var(--surface-invert)] hover:text-[var(--ink-invert)]"
              >
                <span>GitHub</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </Magnet>

            <span className="hidden lg:inline-flex items-center gap-2 pl-2 font-mono-tabular text-[10px] tracking-[0.18em] uppercase text-[var(--ink-muted)]">
              <span>Scroll to split</span>
              <span className="inline-block h-px w-8 bg-[var(--ink)]/35" />
            </span>
          </div>
        </div>
      </div>

      {/* Seamless theme-aware scroll exit veil */}
      <div
        ref={exitVeilRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-50 bg-[var(--surface)] opacity-0 will-change-[opacity]"
      />
    </section>
  );
}

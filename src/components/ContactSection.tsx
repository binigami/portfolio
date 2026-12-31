'use client';

import { useCallback, useRef, useState } from 'react';
import { ArrowUp, ArrowUpRight, Check, Copy, Mail } from 'lucide-react';
import ContactBackgroundCanvas, {
  type ContactCanvasHandle,
} from '@/components/ContactBackgroundCanvas';
import Magnet from '@/components/Magnet';
import { useSmoothScroll } from '@/components/SmoothScrollProvider';
import { useTheme } from '@/components/ThemeProvider';
import { site } from '@/data/portfolio';
import { ensureGsapRegistered, gsap, SplitText, useGSAP } from '@/lib/gsap';

export default function ContactSection() {
  const { scrollTo } = useSmoothScroll();
  const { theme } = useTheme();
  const sectionRef = useRef<HTMLElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const canvasRef = useRef<ContactCanvasHandle>(null);
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(
    async (e: React.MouseEvent<HTMLButtonElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      canvasRef.current?.triggerEmberRipple(
        rect.left + rect.width / 2,
        rect.top + rect.height / 2
      );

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

  // Deterministic masked character-rise entrance — zero random-glyph freeze risk
  useGSAP(
    () => {
      ensureGsapRegistered();
      const section = sectionRef.current;
      const headline = headlineRef.current;
      if (!section || !headline) return;

      const reduced = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches;
      if (reduced) return;

      const split = SplitText.create(headline, {
        type: 'words,chars',
        mask: 'chars',
        aria: 'none',
      });

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top 78%',
          once: true,
        },
      });

      tl.from(split.chars as HTMLElement[], {
        yPercent: 108,
        duration: 0.64,
        stagger: 0.016,
        ease: 'power4.out',
      }).from(
        section.querySelectorAll('[data-contact-reveal]'),
        {
          y: 22,
          opacity: 0,
          duration: 0.58,
          stagger: 0.07,
          ease: 'power3.out',
        },
        0.16
      );

      return () => {
        split.revert();
      };
    },
    { scope: sectionRef }
  );

  return (
    <section
      id="contact"
      ref={sectionRef}
      data-theme-surface={theme}
      className="relative w-full scroll-mt-24 border-t border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink)] overflow-x-clip"
    >
      {/* Interactive slow-breathing gravitational dot & Ember ripple canvas */}
      <ContactBackgroundCanvas ref={canvasRef} />

      <div className="relative z-10 mx-auto max-w-[1440px] px-5 pt-28 pb-12 sm:px-10 sm:pt-36 sm:pb-14">
        {/* Top Metadata Row */}
        <div
          data-contact-reveal
          className="flex flex-wrap items-center gap-2.5 font-mono-tabular text-[11px] tracking-[0.18em] uppercase text-[var(--ink-muted)]"
        >
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#FF4D1C]" />
          <span className="font-semibold text-[#FF4D1C]">06</span>
          <span>/</span>
          <span>CONTACT</span>
          <span className="opacity-40">·</span>
          <span>{site.location}</span>
        </div>

        {/* Deterministic Monumental Headline with Ember "LET’S" */}
        <div className="mt-6 max-w-4xl space-y-6">
          <h2
            ref={headlineRef}
            aria-label="Let's build resilient systems."
            className="font-display split-display text-[clamp(3rem,8.5vw,7.4rem)] uppercase leading-[0.89] tracking-[-0.02em] text-[var(--ink)]"
          >
            <span className="text-[#FF4D1C]">LET&apos;S</span> BUILD RESILIENT
            SYSTEMS.
          </h2>

          <p
            data-contact-reveal
            className="max-w-xl text-base sm:text-lg leading-relaxed text-[var(--ink-secondary)]"
          >
            Open to engineering internships, local-first product collaborations,
            and challenging systems work. Reach out directly by email or explore
            the repositories on GitHub.
          </p>
        </div>

        {/* Direct Email Copy (emits Ember canvas ripple) + Magnetic Social Channels */}
        <div
          data-contact-reveal
          className="mt-10 flex flex-wrap items-center gap-3 sm:gap-3.5"
        >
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

        {/* Cleanly Aligned Editorial Footer Bar */}
        <footer className="mt-24 flex flex-col gap-4 border-t border-[var(--hairline)] pt-6 sm:flex-row sm:items-center sm:justify-between">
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

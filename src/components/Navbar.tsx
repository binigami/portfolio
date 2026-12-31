'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check, Copy, Menu, Moon, Sun, X } from 'lucide-react';
import Magnet from '@/components/Magnet';
import { useSmoothScroll } from '@/components/SmoothScrollProvider';
import { useTheme } from '@/components/ThemeProvider';
import { navItems, projects, site } from '@/data/portfolio';
import { ensureGsapRegistered, gsap, SplitText, useGSAP } from '@/lib/gsap';

interface NavbarProps {
  activeSection: string;
}

export default function Navbar({ activeSection }: NavbarProps) {
  const { scrollTo, pause, resume } = useSmoothScroll();
  const { theme, isDark, toggleTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [lahoreTime, setLahoreTime] = useState('--:--:--');
  const [hoveredHref, setHoveredHref] = useState<string>(navItems[0].href);
  const [copied, setCopied] = useState(false);

  const overlayRef = useRef<HTMLDivElement>(null);
  const linksWrapRef = useRef<HTMLDivElement>(null);
  const splitInstancesRef = useRef<SplitText[]>([]);

  // Live Lahore PKT clock (client-only to honor Next.js 16 Cache Components)
  useEffect(() => {
    const formatter = new Intl.DateTimeFormat('en-GB', {
      timeZone: site.timezone,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
    const update = () => setLahoreTime(formatter.format(new Date()));
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Lock body / Lenis scroll while overlay is open + Escape key handler
  useEffect(() => {
    if (menuOpen) {
      pause();
      const onKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape') setMenuOpen(false);
      };
      window.addEventListener('keydown', onKey);
      return () => {
        window.removeEventListener('keydown', onKey);
        resume();
      };
    }
    return undefined;
  }, [menuOpen, pause, resume]);

  // Snappy <320ms overlay choreography with SplitText stagger
  useGSAP(
    () => {
      ensureGsapRegistered();
      const overlay = overlayRef.current;
      const linksWrap = linksWrapRef.current;
      if (!overlay || !linksWrap) return;

      const prefersReduced = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches;

      splitInstancesRef.current.forEach((s) => s.revert());
      splitInstancesRef.current = [];

      if (!menuOpen) {
        gsap.set(overlay, { pointerEvents: 'none', autoAlpha: 0 });
        return;
      }

      gsap.set(overlay, { pointerEvents: 'auto', autoAlpha: 1 });

      if (prefersReduced) {
        gsap.set(overlay, { clipPath: 'inset(0% 0% 0% 0%)' });
        return;
      }

      const tl = gsap.timeline();
      tl.fromTo(
        overlay,
        { clipPath: 'inset(0% 0% 100% 0%)' },
        {
          clipPath: 'inset(0% 0% 0% 0%)',
          duration: 0.28,
          ease: 'power3.out',
        }
      );

      const labelEls = linksWrap.querySelectorAll<HTMLElement>('[data-nav-label]');
      const allChars: HTMLElement[] = [];
      labelEls.forEach((el) => {
        const split = SplitText.create(el, {
          type: 'chars',
          mask: 'chars',
          aria: 'auto',
        });
        splitInstancesRef.current.push(split);
        allChars.push(...(split.chars as HTMLElement[]));
      });

      if (allChars.length) {
        tl.from(
          allChars,
          {
            yPercent: 105,
            duration: 0.26,
            stagger: { amount: 0.14 },
            ease: 'power3.out',
          },
          0.08
        );
      }

      tl.fromTo(
        overlay.querySelectorAll('[data-nav-meta]'),
        { y: 12, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.24, stagger: 0.04, ease: 'power2.out' },
        0.12
      );

      return () => {
        splitInstancesRef.current.forEach((s) => s.revert());
        splitInstancesRef.current = [];
      };
    },
    { dependencies: [menuOpen], scope: overlayRef }
  );

  const handleNavigate = useCallback(
    (href: string) => {
      setMenuOpen(false);
      window.setTimeout(() => {
        scrollTo(href, 0);
      }, 60);
    },
    [scrollTo]
  );

  const handleCopyEmail = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(site.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      window.location.href = `mailto:${site.email}`;
    }
  }, []);

  const hoveredItem =
    navItems.find((item) => item.href === hoveredHref) ?? navItems[0];

  const activeNav =
    navItems.find((item) => item.href === `#${activeSection}`) ?? navItems[0];

  return (
    <>
      <header
        data-theme-surface={theme}
        className="fixed top-0 inset-x-0 z-50 px-4 pt-3 sm:px-6 sm:pt-4 pointer-events-none"
      >
        <div className="pointer-events-auto mx-auto flex max-w-[1440px] items-center justify-between rounded-full border border-[var(--hairline)] bg-[var(--surface-glass)] px-4 py-2 sm:px-5 text-[var(--ink)] backdrop-blur-md">
          {/* Left: Wordmark */}
          <Magnet padding={28} magnetStrength={4} maxOffset={8}>
            <a
              href="#hero"
              onClick={(e) => {
                e.preventDefault();
                scrollTo('#hero', 0);
              }}
              data-cursor="INDEX"
              className="inline-flex items-center gap-2 font-sans text-sm sm:text-[15px] font-bold tracking-[-0.03em] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF4D1C]"
            >
              <span className="h-2 w-2 rounded-full bg-[#FF4D1C]" />
              <span>{site.wordmark}</span>
            </a>
          </Magnet>

          {/* Center: Active chapter pill on desktop */}
          <div className="hidden md:flex items-center gap-3 font-mono-tabular text-[11px] tracking-[0.14em] uppercase">
            <span className="text-[#FF4D1C]">{activeNav.index}</span>
            <span className="opacity-35">/</span>
            <span className="opacity-80">{activeNav.label}</span>
          </div>

          {/* Right: Live Lahore PKT clock + Theme Toggle + MENU trigger */}
          <div className="flex items-center gap-2.5 sm:gap-3.5">
            <div className="hidden sm:flex items-center gap-2 font-mono-tabular text-[11px] tracking-[0.08em] opacity-75">
              <span className="uppercase">LHE · PKT</span>
              <span
                suppressHydrationWarning
                className="font-medium opacity-100"
              >
                {lahoreTime}
              </span>
            </div>

            {/* Editorial Sun / Moon Radial Theme Switch */}
            <Magnet padding={22} magnetStrength={4} maxOffset={7}>
              <button
                type="button"
                onClick={(e) => toggleTheme(e.currentTarget)}
                aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                aria-pressed={isDark}
                data-cursor={isDark ? 'LIGHT' : 'DARK'}
                className="relative inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--hairline-strong)] bg-[var(--surface-elevated)] text-[var(--ink)] transition-colors duration-200 hover:border-[#FF4D1C] hover:text-[#FF4D1C] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4D1C]"
              >
                <Moon
                  aria-hidden="true"
                  className="h-3.5 w-3.5 transition-transform duration-300 dark:scale-0 dark:-rotate-90 dark:opacity-0"
                />
                <Sun
                  aria-hidden="true"
                  className="absolute h-3.5 w-3.5 scale-0 rotate-90 opacity-0 transition-transform duration-300 dark:scale-100 dark:rotate-0 dark:opacity-100"
                />
              </button>
            </Magnet>

            <Magnet padding={28} magnetStrength={3.5} maxOffset={9}>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-expanded={menuOpen}
                aria-controls="site-nav-overlay"
                data-cursor={menuOpen ? 'CLOSE' : 'MENU'}
                className="inline-flex items-center gap-2 rounded-full bg-[var(--surface-invert)] px-3.5 py-1.5 font-mono-tabular text-[11px] font-medium tracking-[0.14em] uppercase text-[var(--ink-invert)] transition-colors duration-200 hover:bg-[#FF4D1C] hover:text-[#F4F2EC] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4D1C]"
              >
                <span>{menuOpen ? 'CLOSE' : 'MENU'}</span>
                {menuOpen ? (
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Menu className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            </Magnet>
          </div>
        </div>
      </header>

      {/* Full-screen Navigation Overlay (<320ms) */}
      <div
        id="site-nav-overlay"
        ref={overlayRef}
        role="dialog"
        aria-modal="true"
        aria-label="Site navigation"
        data-theme-surface={theme}
        className="fixed inset-0 z-[70] flex flex-col justify-between bg-[var(--surface)] text-[var(--ink)] px-5 py-6 sm:px-10 sm:py-8 opacity-0 pointer-events-none overflow-y-auto"
      >
        {/* Top Row */}
        <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between border-b border-[var(--hairline)] pb-5">
          <div className="flex items-center gap-3">
            <span className="h-2 w-2 rounded-full bg-[#FF4D1C]" />
            <span className="font-sans text-base font-bold tracking-[-0.03em]">
              {site.wordmark}
            </span>
            <span
              suppressHydrationWarning
              className="hidden sm:inline font-mono-tabular text-[11px] tracking-[0.14em] text-[var(--ink-muted)] uppercase"
            >
              / {site.location} · {lahoreTime} PKT
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <Magnet padding={20} magnetStrength={4} maxOffset={6}>
              <button
                type="button"
                onClick={(e) => toggleTheme(e.currentTarget)}
                aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                aria-pressed={isDark}
                data-cursor={isDark ? 'LIGHT' : 'DARK'}
                className="relative inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--hairline-strong)] bg-[var(--surface-elevated)] text-[var(--ink)] transition-colors hover:border-[#FF4D1C] hover:text-[#FF4D1C] cursor-pointer"
              >
                <Moon
                  aria-hidden="true"
                  className="h-3.5 w-3.5 transition-transform duration-300 dark:scale-0 dark:-rotate-90 dark:opacity-0"
                />
                <Sun
                  aria-hidden="true"
                  className="absolute h-3.5 w-3.5 scale-0 rotate-90 opacity-0 transition-transform duration-300 dark:scale-100 dark:rotate-0 dark:opacity-100"
                />
              </button>
            </Magnet>

            <Magnet padding={24} magnetStrength={4} maxOffset={8}>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                data-cursor="CLOSE"
                className="inline-flex items-center gap-2 rounded-full border border-[var(--hairline-strong)] px-4 py-1.5 font-mono-tabular text-[11px] tracking-[0.16em] uppercase text-[var(--ink)] hover:border-[#FF4D1C] hover:bg-[#FF4D1C] hover:text-[#F4F2EC] transition-colors cursor-pointer"
              >
                <span>CLOSE</span>
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </Magnet>
          </div>
        </div>

        {/* Center: Staggered Display Links + Live Hover Preview */}
        <div className="mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 gap-10 py-8 lg:grid-cols-12 lg:items-center">
          <nav
            ref={linksWrapRef}
            aria-label="Primary sections"
            className="lg:col-span-7 flex flex-col divide-y divide-[var(--hairline-subtle)]"
          >
            {navItems.map((item) => {
              const isCurrent = `#${activeSection}` === item.href;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  onMouseEnter={() => setHoveredHref(item.href)}
                  onFocus={() => setHoveredHref(item.href)}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavigate(item.href);
                  }}
                  data-cursor="JUMP"
                  className="group flex items-baseline justify-between py-3 sm:py-4 transition-colors"
                >
                  <div className="flex items-baseline gap-4 sm:gap-6">
                    <span className="font-mono-tabular text-xs tracking-[0.14em] text-[#FF4D1C]">
                      {item.index}
                    </span>
                    <span
                      data-nav-label
                      className={`font-display split-display text-[clamp(2.4rem,6vw,4.9rem)] leading-[0.95] uppercase tracking-[-0.01em] transition-colors duration-200 ${
                        isCurrent
                          ? 'text-[#FF4D1C]'
                          : 'text-[var(--ink)] group-hover:text-[#FF4D1C]'
                      }`}
                    >
                      {item.label}
                    </span>
                  </div>
                  <ArrowUpRight
                    className="h-5 w-5 text-[var(--ink-muted)] transition-transform duration-200 group-hover:translate-x-1 group-hover:-translate-y-1 group-hover:text-[#FF4D1C]"
                    aria-hidden="true"
                  />
                </a>
              );
            })}
          </nav>

          {/* Desktop Hover Preview Column */}
          <div
            data-nav-meta
            className="hidden lg:flex lg:col-span-5 flex-col justify-between rounded-2xl border border-[var(--hairline)] bg-[var(--surface-card)] p-7 min-h-[380px]"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between font-mono-tabular text-[11px] tracking-[0.16em] uppercase text-[var(--ink-muted)]">
                <span>CHAPTER PREVIEW</span>
                <span className="text-[#FF4D1C]">{hoveredItem.index}</span>
              </div>
              <h3 className="font-display text-4xl uppercase tracking-[-0.01em] text-[var(--ink)]">
                {hoveredItem.label}
              </h3>
              <p className="text-sm leading-relaxed text-[var(--ink-secondary)] max-w-md">
                {hoveredItem.note}
              </p>
            </div>

            <div className="mt-8 border-t border-[var(--hairline)] pt-5 space-y-2.5">
              <div className="font-mono-tabular text-[10px] tracking-[0.16em] uppercase text-[var(--ink-muted)]">
                ACTIVE SYSTEMS ({projects.length})
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {projects.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between text-xs text-[var(--ink-secondary)]"
                  >
                    <span className="font-mono-tabular text-[var(--ink-muted)]">
                      {p.index} — <span className="text-[var(--ink)]">{p.title}</span>
                    </span>
                    <span className="font-mono-tabular text-[10px] text-[var(--ink-muted)] uppercase">
                      {p.category}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Footer Channels */}
        <div
          data-nav-meta
          className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-4 border-t border-[var(--hairline)] pt-5 text-xs"
        >
          <button
            type="button"
            onClick={handleCopyEmail}
            data-cursor={copied ? 'COPIED ✓' : 'COPY'}
            className="inline-flex items-center gap-2 font-mono-tabular text-[var(--ink)] hover:text-[#FF4D1C] transition-colors cursor-pointer"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-[#FF4D1C]" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-[var(--ink-muted)]" aria-hidden="true" />
            )}
            <span>{copied ? 'Copied email address' : site.email}</span>
          </button>

          <div className="flex items-center gap-5 font-mono-tabular uppercase tracking-[0.12em]">
            <a
              href={site.githubUrl}
              target="_blank"
              rel="noreferrer"
              data-cursor="OPEN ↗"
              className="inline-flex items-center gap-1 text-[var(--ink-secondary)] hover:text-[var(--ink)] transition-colors"
            >
              <span>GitHub</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
            <a
              href={site.linkedinUrl}
              target="_blank"
              rel="noreferrer"
              data-cursor="OPEN ↗"
              className="inline-flex items-center gap-1 text-[var(--ink-secondary)] hover:text-[var(--ink)] transition-colors"
            >
              <span>LinkedIn</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </>
  );
}

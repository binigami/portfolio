'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check, Copy, Menu, Moon, Sun, X } from 'lucide-react';
import Magnet from '@/components/Magnet';
import { useSmoothScroll } from '@/components/SmoothScrollProvider';
import { useTheme } from '@/components/ThemeProvider';
import { navItems, projects, site } from '@/data/portfolio';
import { ensureGsapRegistered, gsap, SplitText } from '@/lib/gsap';

interface NavbarProps {
  activeSection: string;
}

const SECTION_TINT: Record<string, { accent: string; glow: string; tag: string }> = {
  '#hero': {
    accent: '#FF4D1C',
    glow: 'radial-gradient(ellipse 64% 58% at 72% 48%, rgba(255, 77, 28, 0.16) 0%, transparent 72%)',
    tag: 'OPENING SURFACE',
  },
  '#about': {
    accent: '#F59E0B',
    glow: 'radial-gradient(ellipse 64% 58% at 72% 48%, rgba(245, 158, 11, 0.14) 0%, transparent 72%)',
    tag: 'TELEMETRY DOSSIER',
  },
  '#architecture': {
    accent: '#38BDF8',
    glow: 'radial-gradient(ellipse 64% 58% at 72% 48%, rgba(56, 189, 248, 0.15) 0%, transparent 72%)',
    tag: '3D EXPLODED MONOLITH',
  },
  '#work': {
    accent: '#A855F7',
    glow: 'radial-gradient(ellipse 64% 58% at 72% 48%, rgba(168, 85, 247, 0.16) 0%, transparent 72%)',
    tag: 'ORBITAL SHOWCASE',
  },
  '#products': {
    accent: '#FF4D1C',
    glow: 'radial-gradient(ellipse 64% 58% at 72% 48%, rgba(255, 77, 28, 0.18) 0%, transparent 72%)',
    tag: 'PRODUCT SURFACES',
  },
  '#contact': {
    accent: '#FF6A3D',
    glow: 'radial-gradient(ellipse 64% 58% at 72% 48%, rgba(255, 106, 61, 0.16) 0%, transparent 72%)',
    tag: 'DIRECT CHANNELS',
  },
};

function computeCircleOrigin(el: HTMLElement | null): {
  x: number;
  y: number;
  maxR: number;
} {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  let x = vw - 56;
  let y = 34;
  if (el) {
    const rect = el.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      x = rect.left + rect.width / 2;
      y = rect.top + rect.height / 2;
    }
  }
  const maxR =
    Math.hypot(Math.max(x, vw - x), Math.max(y, vh - y)) + 24;
  return { x, y, maxR };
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
  const menuBtnRef = useRef<HTMLButtonElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const splitInstancesRef = useRef<SplitText[]>([]);
  const activeTlRef = useRef<gsap.core.Timeline | null>(null);
  const radiusRef = useRef<number>(0);
  const originRef = useRef<{ x: number; y: number; maxR: number }>({
    x: 0,
    y: 0,
    maxR: 1600,
  });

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

  const revertSplits = useCallback(() => {
    splitInstancesRef.current.forEach((s) => s.revert());
    splitInstancesRef.current = [];
  }, []);

  const closeMenu = useCallback(
    (originEl?: HTMLElement | null, onCollapsed?: () => void) => {
      ensureGsapRegistered();
      const overlay = overlayRef.current;
      const linksWrap = linksWrapRef.current;
      if (!overlay) {
        setMenuOpen(false);
        onCollapsed?.();
        return;
      }

      activeTlRef.current?.kill();
      activeTlRef.current = null;

      const prefersReduced = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches;

      if (prefersReduced) {
        revertSplits();
        gsap.set(overlay, {
          autoAlpha: 0,
          pointerEvents: 'none',
          clipPath: 'none',
        });
        radiusRef.current = 0;
        setMenuOpen(false);
        onCollapsed?.();
        return;
      }

      // Collapse smoothly back into the CLOSE button (or MENU button fallback)
      const targetEl = originEl ?? closeBtnRef.current ?? menuBtnRef.current;
      const { x, y, maxR } = computeCircleOrigin(targetEl);
      originRef.current = { x, y, maxR };

      const startR = radiusRef.current > 1 ? radiusRef.current : maxR;
      const proxy = { r: startR };

      const linkRows = linksWrap
        ? Array.from(linksWrap.querySelectorAll<HTMLElement>('[data-nav-row]'))
        : [];
      const metaEls = Array.from(
        overlay.querySelectorAll<HTMLElement>('[data-nav-meta]')
      );

      overlay.style.pointerEvents = 'none';

      const tl = gsap.timeline({
        onComplete: () => {
          activeTlRef.current = null;
          radiusRef.current = 0;
          revertSplits();
          gsap.set(overlay, { autoAlpha: 0, pointerEvents: 'none' });
          gsap.set(linkRows, { clearProps: 'opacity,transform' });
          gsap.set(metaEls, { clearProps: 'opacity,transform' });
          setMenuOpen(false);
          onCollapsed?.();
        },
      });

      activeTlRef.current = tl;

      if (linkRows.length) {
        tl.to(
          linkRows,
          {
            y: 12,
            opacity: 0,
            duration: 0.18,
            stagger: { each: 0.02, from: 'end' },
            ease: 'power2.in',
          },
          0
        );
      }

      if (metaEls.length) {
        tl.to(
          metaEls,
          {
            y: 8,
            opacity: 0,
            duration: 0.16,
            ease: 'power2.in',
          },
          0
        );
      }

      tl.to(
        proxy,
        {
          r: 0,
          duration: 0.56,
          ease: 'power4.inOut',
          onUpdate: () => {
            radiusRef.current = proxy.r;
            overlay.style.clipPath = `circle(${proxy.r.toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px)`;
          },
        },
        0.04
      );
    },
    [revertSplits]
  );

  const openMenu = useCallback(
    (originEl?: HTMLElement | null) => {
      ensureGsapRegistered();
      const overlay = overlayRef.current;
      const linksWrap = linksWrapRef.current;
      if (!overlay) return;

      activeTlRef.current?.kill();
      activeTlRef.current = null;
      revertSplits();

      setHoveredHref(`#${activeSection}`);
      setMenuOpen(true);

      const prefersReduced = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches;

      const linkRows = linksWrap
        ? Array.from(linksWrap.querySelectorAll<HTMLElement>('[data-nav-row]'))
        : [];
      const metaEls = Array.from(
        overlay.querySelectorAll<HTMLElement>('[data-nav-meta]')
      );

      if (prefersReduced) {
        gsap.set(overlay, {
          autoAlpha: 1,
          pointerEvents: 'auto',
          clipPath: 'none',
        });
        gsap.set(linkRows, { opacity: 1, y: 0 });
        gsap.set(metaEls, { opacity: 1, y: 0 });
        return;
      }

      const targetEl = originEl ?? menuBtnRef.current;
      const { x, y, maxR } = computeCircleOrigin(targetEl);
      originRef.current = { x, y, maxR };

      const startR = radiusRef.current > 0 ? radiusRef.current : 0;
      const proxy = { r: startR };

      gsap.set(overlay, {
        autoAlpha: 1,
        pointerEvents: 'auto',
        clipPath: `circle(${startR.toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px)`,
      });
      gsap.set(linkRows, { opacity: 1, y: 0 });

      const labelEls = linksWrap
        ? Array.from(linksWrap.querySelectorAll<HTMLElement>('[data-nav-label]'))
        : [];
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

      const tl = gsap.timeline({
        onComplete: () => {
          activeTlRef.current = null;
          radiusRef.current = maxR;
          overlay.style.clipPath = `circle(${maxR.toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px)`;
        },
      });
      activeTlRef.current = tl;

      // Radial circle expansion directly from the MENU button center (0.62s, power4.inOut)
      tl.to(
        proxy,
        {
          r: maxR,
          duration: 0.62,
          ease: 'power4.inOut',
          onUpdate: () => {
            radiusRef.current = proxy.r;
            overlay.style.clipPath = `circle(${proxy.r.toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px)`;
          },
        },
        0
      );

      // Stagger oversized editorial links in after a crisp 0.18s expansion lead
      if (allChars.length) {
        tl.fromTo(
          allChars,
          { yPercent: 108 },
          {
            yPercent: 0,
            duration: 0.38,
            stagger: { amount: 0.18 },
            ease: 'power3.out',
          },
          0.18
        );
      }

      if (metaEls.length) {
        tl.fromTo(
          metaEls,
          { y: 14, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.34,
            stagger: 0.045,
            ease: 'power2.out',
          },
          0.2
        );
      }
    },
    [activeSection, revertSplits]
  );

  // Lock body / Lenis scroll while overlay is open + Escape key handler
  useEffect(() => {
    if (!menuOpen) return undefined;
    pause();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeMenu(closeBtnRef.current ?? menuBtnRef.current);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      resume();
    };
  }, [menuOpen, pause, resume, closeMenu]);

  // Clean up any active timeline/splits on unmount
  useEffect(() => {
    return () => {
      activeTlRef.current?.kill();
      revertSplits();
    };
  }, [revertSplits]);

  const handleOpenToggle = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      if (menuOpen) {
        closeMenu(e.currentTarget);
      } else {
        openMenu(e.currentTarget);
      }
    },
    [menuOpen, openMenu, closeMenu]
  );

  const handleNavigate = useCallback(
    (href: string) => {
      closeMenu(closeBtnRef.current ?? menuBtnRef.current, () => {
        scrollTo(href, 0);
      });
    },
    [closeMenu, scrollTo]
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
  const hoveredTint =
    SECTION_TINT[hoveredItem.href] ?? SECTION_TINT['#hero'];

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
                aria-label={
                  isDark ? 'Switch to light mode' : 'Switch to dark mode'
                }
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
                ref={menuBtnRef}
                type="button"
                onClick={handleOpenToggle}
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

      {/* Radial-Origin Full-Screen Editorial Menu (expands directly out of MENU button) */}
      <div
        id="site-nav-overlay"
        ref={overlayRef}
        role="dialog"
        aria-modal="true"
        aria-hidden={!menuOpen}
        aria-label="Site navigation"
        data-theme-surface={theme}
        className="fixed inset-0 z-[70] flex flex-col justify-between bg-[var(--surface)] text-[var(--ink)] px-5 py-6 sm:px-10 sm:py-8 opacity-0 pointer-events-none overflow-y-auto will-change-[clip-path]"
      >
        {/* Architectural Hairline Grid + Dynamic Per-Section Hover Accent Wash */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 bg-arch-grid opacity-55"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 transition-[background] duration-500"
          style={{ background: hoveredTint.glow }}
        />

        {/* Top Row: Wordmark + Live PKT Clock + Theme Toggle + Close */}
        <div className="relative z-10 mx-auto flex w-full max-w-[1440px] items-center justify-between border-b border-[var(--hairline)] pb-5">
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
                aria-label={
                  isDark ? 'Switch to light mode' : 'Switch to dark mode'
                }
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
                ref={closeBtnRef}
                type="button"
                onClick={(e) => closeMenu(e.currentTarget)}
                data-cursor="CLOSE"
                className="inline-flex items-center gap-2 rounded-full border border-[var(--hairline-strong)] bg-[var(--surface-card)] px-4 py-1.5 font-mono-tabular text-[11px] tracking-[0.16em] uppercase text-[var(--ink)] hover:border-[#FF4D1C] hover:bg-[#FF4D1C] hover:text-[#F4F2EC] transition-colors cursor-pointer"
              >
                <span>CLOSE</span>
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </Magnet>
          </div>
        </div>

        {/* Center: Oversized Kinetic Display Links + Per-Section Chapter Preview */}
        <div className="relative z-10 mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 gap-10 py-8 lg:grid-cols-12 lg:items-center">
          <nav
            ref={linksWrapRef}
            aria-label="Primary sections"
            className="lg:col-span-7 flex flex-col divide-y divide-[var(--hairline-subtle)]"
          >
            {navItems.map((item) => {
              const isCurrent = `#${activeSection}` === item.href;
              const isHovered = hoveredHref === item.href;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  data-nav-row
                  onMouseEnter={() => setHoveredHref(item.href)}
                  onFocus={() => setHoveredHref(item.href)}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavigate(item.href);
                  }}
                  data-cursor="JUMP"
                  className="group flex items-center justify-between py-3 sm:py-4 transition-colors"
                >
                  <div className="flex items-baseline gap-4 sm:gap-6 transition-transform duration-300 ease-out group-hover:translate-x-3">
                    <span className="inline-flex items-center gap-2 font-mono-tabular text-xs tracking-[0.14em] text-[#FF4D1C]">
                      {isCurrent ? (
                        <span className="relative flex h-2 w-2">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#FF4D1C] opacity-75" />
                          <span className="relative inline-flex h-2 w-2 rounded-full bg-[#FF4D1C]" />
                        </span>
                      ) : (
                        <span className="h-1.5 w-1.5 rounded-full bg-[var(--hairline-strong)] transition-colors group-hover:bg-[#FF4D1C]" />
                      )}
                      <span>{item.index}</span>
                    </span>

                    <span
                      data-nav-label
                      className={`font-display split-display text-[clamp(2.45rem,6vw,5.1rem)] leading-[0.94] uppercase tracking-[-0.01em] transition-colors duration-200 ${
                        isCurrent
                          ? 'text-[#FF4D1C]'
                          : 'text-[var(--ink)] group-hover:text-[#FF4D1C]'
                      }`}
                    >
                      {item.label}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`hidden sm:inline-block font-mono-tabular text-[10px] tracking-[0.16em] uppercase transition-opacity duration-200 ${
                        isCurrent || isHovered
                          ? 'opacity-80 text-[var(--ink-secondary)]'
                          : 'opacity-0'
                      }`}
                    >
                      {isCurrent ? 'ACTIVE' : 'OPEN'}
                    </span>
                    <ArrowUpRight
                      className="h-5 w-5 text-[var(--ink-muted)] transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1 group-hover:text-[#FF4D1C]"
                      aria-hidden="true"
                    />
                  </div>
                </a>
              );
            })}
          </nav>

          {/* Desktop Chapter Telemetry Preview Card */}
          <div
            data-nav-meta
            className="hidden lg:flex lg:col-span-5 flex-col justify-between rounded-2xl border border-[var(--hairline-strong)] bg-[var(--surface-card)]/92 p-7 min-h-[395px] backdrop-blur-md transition-colors duration-300"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between font-mono-tabular text-[11px] tracking-[0.16em] uppercase text-[var(--ink-muted)]">
                <span className="inline-flex items-center gap-2">
                  <span
                    className="h-2 w-2 rounded-full transition-colors duration-300"
                    style={{ backgroundColor: hoveredTint.accent }}
                  />
                  <span>{hoveredTint.tag}</span>
                </span>
                <span
                  className="font-semibold transition-colors duration-300"
                  style={{ color: hoveredTint.accent }}
                >
                  {hoveredItem.index}
                </span>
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
                      {p.index} —{' '}
                      <span className="text-[var(--ink)]">{p.title}</span>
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
          className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-4 border-t border-[var(--hairline)] pt-5 text-xs"
        >
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={handleCopyEmail}
              data-cursor={copied ? 'COPIED ✓' : 'COPY'}
              className="inline-flex items-center gap-2 font-mono-tabular text-[var(--ink)] hover:text-[#FF4D1C] transition-colors cursor-pointer"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-[#FF4D1C]" aria-hidden="true" />
              ) : (
                <Copy
                  className="h-3.5 w-3.5 text-[var(--ink-muted)]"
                  aria-hidden="true"
                />
              )}
              <span>{copied ? 'Copied email address' : site.email}</span>
            </button>
            <span
              suppressHydrationWarning
              className="sm:hidden font-mono-tabular text-[10px] text-[var(--ink-muted)]"
            >
              {lahoreTime} PKT
            </span>
          </div>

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

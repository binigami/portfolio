'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
} from 'react';
import Lenis from 'lenis';
import { ensureGsapRegistered, gsap, ScrollTrigger } from '@/lib/gsap';

interface SmoothScrollContextValue {
  scrollTo: (target: string | number | HTMLElement, offset?: number) => void;
  pause: () => void;
  resume: () => void;
  velocityRef: React.MutableRefObject<number>;
}

const SmoothScrollContext = createContext<SmoothScrollContextValue | null>(null);

export function useSmoothScroll() {
  const ctx = useContext(SmoothScrollContext);
  if (!ctx) {
    throw new Error('useSmoothScroll must be used within SmoothScrollProvider');
  }
  return ctx;
}

export default function SmoothScrollProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const lenisRef = useRef<Lenis | null>(null);
  const velocityRef = useRef(0);

  useEffect(() => {
    ensureGsapRegistered();

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;

    // Keep native touch momentum on phones & touch devices — never hijack touch scrolling.
    if (prefersReducedMotion || isCoarsePointer) {
      let lastY = window.scrollY;
      let lastT = performance.now();
      const onNativeScroll = () => {
        const now = performance.now();
        const dt = Math.max(16, now - lastT);
        velocityRef.current = ((window.scrollY - lastY) / dt) * 16;
        lastY = window.scrollY;
        lastT = now;
      };
      window.addEventListener('scroll', onNativeScroll, { passive: true });
      const refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 160);
      return () => {
        window.removeEventListener('scroll', onNativeScroll);
        window.clearTimeout(refreshTimer);
      };
    }

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      syncTouch: false,
      wheelMultiplier: 0.95,
    });

    lenisRef.current = lenis;

    const onLenisScroll = (e: Lenis) => {
      velocityRef.current = e.velocity;
      ScrollTrigger.update();
    };
    lenis.on('scroll', onLenisScroll);

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const onFontsReady = () => {
      ScrollTrigger.refresh();
    };
    document.fonts?.ready.then(onFontsReady).catch(() => {});

    return () => {
      gsap.ticker.remove(tick);
      lenis.off('scroll', onLenisScroll);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  const scrollTo = useCallback(
    (target: string | number | HTMLElement, offset = 0) => {
      const lenis = lenisRef.current;
      if (lenis) {
        lenis.scrollTo(target, { offset, duration: 1.05 });
        return;
      }

      if (typeof target === 'number') {
        window.scrollTo({ top: target + offset, behavior: 'smooth' });
        return;
      }

      const el =
        typeof target === 'string'
          ? (document.querySelector(target) as HTMLElement | null)
          : target;
      if (el) {
        const y = el.getBoundingClientRect().top + window.scrollY + offset;
        window.scrollTo({ top: y, behavior: 'smooth' });
      }
    },
    []
  );

  const pause = useCallback(() => {
    lenisRef.current?.stop();
    document.documentElement.style.overflow = 'hidden';
  }, []);

  const resume = useCallback(() => {
    document.documentElement.style.overflow = '';
    lenisRef.current?.start();
  }, []);

  return (
    <SmoothScrollContext.Provider
      value={{ scrollTo, pause, resume, velocityRef }}
    >
      {children}
    </SmoothScrollContext.Provider>
  );
}

'use client';

import { useEffect, useRef, useState } from 'react';
import { useTheme } from '@/components/ThemeProvider';
import { ensureGsapRegistered, gsap } from '@/lib/gsap';

export default function MagneticCursor() {
  const { isDark } = useTheme();
  const followerRef = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    ensureGsapRegistered();

    const finePointer = window.matchMedia(
      '(hover: hover) and (pointer: fine)'
    ).matches;
    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    const el = followerRef.current;
    if (!finePointer || reducedMotion || !el) return;

    gsap.set(el, { xPercent: -50, yPercent: -50, x: -120, y: -120 });

    const xTo = gsap.quickTo(el, 'x', { duration: 0.24, ease: 'power3.out' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.24, ease: 'power3.out' });

    let activeLabel: string | null = null;
    let isShown = false;

    const updateContextFromTarget = (target: EventTarget | null) => {
      if (!(target instanceof Element)) return;
      const cursorHost = target.closest<HTMLElement>('[data-cursor]');
      const nextLabel = cursorHost?.dataset.cursor || null;
      if (nextLabel !== activeLabel) {
        activeLabel = nextLabel;
        setLabel(nextLabel);
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      if (!isShown) {
        isShown = true;
        setVisible(true);
      }
      xTo(e.clientX);
      yTo(e.clientY);
      updateContextFromTarget(e.target);
    };

    const onLeave = () => {
      isShown = false;
      setVisible(false);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    window.addEventListener('blur', onLeave);

    return () => {
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('blur', onLeave);
    };
  }, []);

  const isPill = Boolean(label);

  return (
    <div
      ref={followerRef}
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-[90] hidden md:flex items-center justify-center will-change-transform transition-opacity duration-200"
      style={{ opacity: visible ? 1 : 0 }}
    >
      <div
        className={`flex items-center justify-center rounded-full transition-[width,height,padding,background-color,color,border-color,transform] duration-200 ease-out ${
          isPill
            ? 'h-9 px-3.5 bg-[#FF4D1C] text-[#F4F2EC] shadow-[0_10px_30px_-8px_rgba(255,77,28,0.65)] scale-100'
            : isDark
              ? 'h-3.5 w-3.5 bg-[#F4F2EC]/90 border border-[#0A0B0E]/40 scale-100'
              : 'h-3.5 w-3.5 bg-[#0E1015]/90 border border-[#F4F2EC]/40 scale-100'
        }`}
      >
        {isPill ? (
          <span className="font-mono-tabular text-[10px] font-semibold tracking-[0.16em] uppercase whitespace-nowrap">
            {label}
          </span>
        ) : null}
      </div>
    </div>
  );
}

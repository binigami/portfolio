'use client';

import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { THEME_CHANGE_EVENT, type ThemeMode } from '@/components/ThemeProvider';

export interface ContactCanvasHandle {
  triggerEmberRipple: (clientX: number, clientY: number) => void;
}

const LIGHT_BG = '#F4F2EC';
const DARK_BG = '#0A0B0E';
const LIGHT_INK: [number, number, number] = [14, 16, 21];
const DARK_INK: [number, number, number] = [244, 242, 236];
const EMBER: [number, number, number] = [255, 77, 28];

const HOVER_RADIUS = 210;
const HOVER_RADIUS_SQ = HOVER_RADIUS * HOVER_RADIUS;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

interface EmberRipple {
  x: number;
  y: number;
  age: number;
  maxAge: number;
  speed: number;
  strength: number;
}

const ContactBackgroundCanvas = forwardRef<ContactCanvasHandle>(
  function ContactBackgroundCanvas(_props, ref) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const ripplesRef = useRef<EmberRipple[]>([]);
    const wakeRef = useRef<(() => void) | null>(null);

    useImperativeHandle(ref, () => ({
      triggerEmberRipple(clientX: number, clientY: number) {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const rect = canvas.getBoundingClientRect();
        const x = clientX - rect.left;
        const y = clientY - rect.top;

        if (ripplesRef.current.length >= 6) {
          ripplesRef.current.shift();
        }
        ripplesRef.current.push({
          x,
          y,
          age: 0,
          maxAge: 1.55,
          speed: 520,
          strength: 1.0,
        });
        wakeRef.current?.();
      },
    }));

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d', { alpha: false });
      if (!ctx) return;

      const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      let prefersReduced = reducedQuery.matches;
      let isDark = document.documentElement.dataset.theme === 'dark';

      let width = 1;
      let height = 1;
      let isMobile = window.innerWidth < 768;

      let count = 0;
      let bx = new Float32Array(0);
      let by = new Float32Array(0);
      let clearMask = new Float32Array(0);
      let ox = new Float32Array(0);
      let oy = new Float32Array(0);
      let vx = new Float32Array(0);
      let vy = new Float32Array(0);
      let ember = new Float32Array(0);

      const pointer = {
        x: -9999,
        y: -9999,
        active: false,
        presence: 0,
      };

      let isVisible = false;
      let isDocVisible = !document.hidden;
      let rafId = 0;
      let lastTime = performance.now();
      let time = 0;

      const buildGrid = () => {
        const spacing = isMobile ? 28 : 24;
        const cols = Math.max(2, Math.floor(width / spacing) + 1);
        const rows = Math.max(2, Math.floor(height / spacing) + 1);
        const offsetX = (width - (cols - 1) * spacing) * 0.5;
        const offsetY = (height - (rows - 1) * spacing) * 0.5;

        count = cols * rows;
        bx = new Float32Array(count);
        by = new Float32Array(count);
        clearMask = new Float32Array(count);
        ox = new Float32Array(count);
        oy = new Float32Array(count);
        vx = new Float32Array(count);
        vy = new Float32Array(count);
        ember = new Float32Array(count);

        // Keep headline & CTA pill zone cleanly cleared (~18% -> 100% toward outer frame/right)
        const cx = isMobile ? width * 0.5 : width * 0.34;
        const cy = height * 0.45;
        const rx = isMobile ? width * 0.48 : Math.min(width * 0.42, 540);
        const ry = Math.min(height * 0.38, 290);

        let idx = 0;
        for (let r = 0; r < rows; r++) {
          const y = offsetY + r * spacing;
          const dy = (y - cy) / ry;
          const dy2 = dy * dy;
          for (let c = 0; c < cols; c++) {
            const x = offsetX + c * spacing;
            const dx = (x - cx) / rx;
            const dist = Math.sqrt(dx * dx + dy2);
            bx[idx] = x;
            by[idx] = y;
            clearMask[idx] = lerp(0.18, 1.0, smoothstep(0.35, 1.25, dist));
            idx++;
          }
        }
      };

      const render = () => {
        ctx.globalAlpha = 1;
        ctx.fillStyle = isDark ? DARK_BG : LIGHT_BG;
        ctx.fillRect(0, 0, width, height);

        const ink = isDark ? DARK_INK : LIGHT_INK;
        const baseAlpha = isDark ? 0.28 : 0.3;
        const dotR = isMobile ? 1.15 : 1.2;

        // Subtle expanding hairline ring for active copy-button Ember ripples
        const ripples = ripplesRef.current;
        for (let r = 0; r < ripples.length; r++) {
          const rp = ripples[r];
          const life = 1 - rp.age / rp.maxAge;
          if (life <= 0) continue;
          const radius = rp.age * rp.speed;
          ctx.strokeStyle = `rgba(${EMBER[0]},${EMBER[1]},${EMBER[2]},${(life * life * 0.38).toFixed(3)})`;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.arc(rp.x, rp.y, radius, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Batched calm dots + energized Ember dots
        for (let i = 0; i < count; i++) {
          const x = bx[i] + ox[i];
          const y = by[i] + oy[i];
          const em = ember[i];
          const breath = prefersReduced
            ? 0
            : Math.sin(time * 0.7 + bx[i] * 0.0045 + by[i] * 0.0045) * 0.14;
          const mask = clearMask[i];

          if (em > 0.03) {
            const t = clamp01(em);
            const r = Math.round(lerp(ink[0], EMBER[0], t));
            const g = Math.round(lerp(ink[1], EMBER[1], t));
            const b = Math.round(lerp(ink[2], EMBER[2], t));
            const vis = lerp(mask, Math.min(1, mask + 0.55), t);
            const alpha = clamp01((baseAlpha + 0.56 * t) * vis);
            const rad = dotR + t * 1.45;
            ctx.fillStyle = `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(x, y, rad, 0, Math.PI * 2);
            ctx.fill();
          } else {
            const alpha = clamp01(baseAlpha * (0.86 + breath) * mask);
            ctx.fillStyle = `rgba(${ink[0]},${ink[1]},${ink[2]},${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(x, y, dotR, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      };

      const step = (dt: number) => {
        time += dt;

        const targetPresence = pointer.active && !isMobile ? 1 : 0;
        pointer.presence +=
          (targetPresence - pointer.presence) * (1 - Math.exp(-dt * 7));

        const ripples = ripplesRef.current;
        for (let r = ripples.length - 1; r >= 0; r--) {
          ripples[r].age += dt;
          if (ripples[r].age >= ripples[r].maxAge) {
            ripples.splice(r, 1);
          }
        }

        const K = 24;
        const C = 6.5;
        const emberLerp = 1 - Math.exp(-dt * 8);
        const hasPointer = pointer.presence > 0.01 && !isMobile;
        const px = pointer.x;
        const py = pointer.y;
        const rippleCount = ripples.length;

        for (let i = 0; i < count; i++) {
          const x0 = bx[i];
          const y0 = by[i];
          let fx = -K * ox[i] - C * vx[i];
          let fy = -K * oy[i] - C * vy[i];
          let targetEmber = 0;

          // Gentle gravitational hover distortion
          if (hasPointer) {
            const dx = px - x0;
            const dy = py - y0;
            const dSq = dx * dx + dy * dy;
            if (dSq < HOVER_RADIUS_SQ) {
              const d = Math.sqrt(dSq) + 0.001;
              const f = 1 - d / HOVER_RADIUS;
              const pull = f * f * (3 - 2 * f) * pointer.presence;
              const invD = 1 / d;
              // Soft gravitational pull inward with gentle orbital shear
              fx += (dx * invD * 145 - dy * invD * 38) * pull;
              fy += (dy * invD * 145 + dx * invD * 38) * pull;
              targetEmber = Math.max(targetEmber, pull * 0.52);
            }
          }

          // Expanding radial Ember ripple triggered by email copy click
          for (let r = 0; r < rippleCount; r++) {
            const rp = ripples[r];
            const dx = x0 - rp.x;
            const dy = y0 - rp.y;
            const waveR = rp.age * rp.speed;
            const band = 72;
            const maxR = waveR + band * 2.2;
            const dSq = dx * dx + dy * dy;
            if (dSq > maxR * maxR) continue;

            const d = Math.sqrt(dSq) + 0.001;
            const diff = d - waveR;
            const env = Math.exp(-(diff * diff) / (band * band));
            const life = 1 - rp.age / rp.maxAge;
            const amp = env * life * rp.strength;
            if (amp < 0.015) continue;

            const invD = 1 / d;
            fx += dx * invD * 360 * amp;
            fy += dy * invD * 360 * amp;
            targetEmber = Math.max(targetEmber, clamp01(amp * 1.15));
          }

          vx[i] += fx * dt;
          vy[i] += fy * dt;
          ox[i] += vx[i] * dt;
          oy[i] += vy[i] * dt;
          ember[i] += (targetEmber - ember[i]) * emberLerp;
        }
      };

      const tick = (now: number) => {
        if (!isVisible || !isDocVisible || prefersReduced) {
          rafId = 0;
          return;
        }
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;
        step(dt);
        render();
        rafId = requestAnimationFrame(tick);
      };

      const startLoop = () => {
        if (prefersReduced || !isVisible || !isDocVisible || rafId !== 0) return;
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      };

      const stopLoop = () => {
        if (rafId !== 0) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      };

      wakeRef.current = () => {
        if (prefersReduced) {
          render();
          return;
        }
        startLoop();
      };

      const resize = () => {
        const rect = canvas.getBoundingClientRect();
        width = Math.max(1, rect.width);
        height = Math.max(1, rect.height);
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        isMobile = window.innerWidth < 768;
        buildGrid();
        render();
      };

      const onPointerMove = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse' || isMobile || prefersReduced) return;
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const inside = x >= 0 && y >= 0 && x <= rect.width && y <= rect.height;
        pointer.active = inside;
        if (inside) {
          pointer.x = x;
          pointer.y = y;
        }
      };

      const onPointerLeave = () => {
        pointer.active = false;
      };

      const onThemeChange = (e: Event) => {
        const custom = e as CustomEvent<ThemeMode>;
        isDark =
          custom.detail !== undefined
            ? custom.detail === 'dark'
            : document.documentElement.dataset.theme === 'dark';
        render();
      };

      const onVisibilityChange = () => {
        isDocVisible = !document.hidden;
        if (isDocVisible) startLoop();
        else stopLoop();
      };

      const onReducedChange = (e: MediaQueryListEvent) => {
        prefersReduced = e.matches;
        if (prefersReduced) {
          stopLoop();
          ox.fill(0);
          oy.fill(0);
          ember.fill(0);
          render();
        } else {
          startLoop();
        }
      };

      const ro = new ResizeObserver(resize);
      ro.observe(canvas);

      const io = new IntersectionObserver(
        (entries) => {
          const next = entries.some((entry) => entry.isIntersecting);
          if (next === isVisible) return;
          isVisible = next;
          if (isVisible) startLoop();
          else stopLoop();
        },
        { threshold: 0.01 }
      );
      io.observe(canvas);

      window.addEventListener('pointermove', onPointerMove, { passive: true });
      document.addEventListener('pointerleave', onPointerLeave);
      window.addEventListener(THEME_CHANGE_EVENT, onThemeChange);
      document.addEventListener('visibilitychange', onVisibilityChange);
      reducedQuery.addEventListener('change', onReducedChange);

      resize();

      return () => {
        stopLoop();
        wakeRef.current = null;
        ro.disconnect();
        io.disconnect();
        window.removeEventListener('pointermove', onPointerMove);
        document.removeEventListener('pointerleave', onPointerLeave);
        window.removeEventListener(THEME_CHANGE_EVENT, onThemeChange);
        document.removeEventListener('visibilitychange', onVisibilityChange);
        reducedQuery.removeEventListener('change', onReducedChange);
      };
    }, []);

    return (
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 block h-full w-full"
      />
    );
  }
);

export default ContactBackgroundCanvas;

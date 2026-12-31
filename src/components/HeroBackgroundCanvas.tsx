'use client';

import { useEffect, useRef } from 'react';
import { useSmoothScroll } from '@/components/SmoothScrollProvider';
import { THEME_CHANGE_EVENT, type ThemeMode } from '@/components/ThemeProvider';

interface HeroBackgroundCanvasProps {
  /** Live 0 -> 1 progress ref synced from HeroSection's GSAP ScrollTrigger */
  scrollProgressRef: React.RefObject<number>;
  className?: string;
}

// ============================================================================
// Magnetic Signal / Vector Field Engine (Canvas 2D, Flat Typed-Array Physics)
// ============================================================================

const INFLUENCE_RADIUS = 240;
const INFLUENCE_RADIUS_SQ = INFLUENCE_RADIUS * INFLUENCE_RADIUS;
const MAX_RIPPLES = 10;

// Theme palettes (exact RGB tuples for allocation-free color interpolation)
const LIGHT_BG = '#F4F2EC';
const DARK_BG = '#0A0B0E';
const LIGHT_INK: [number, number, number] = [14, 16, 21];
const DARK_INK: [number, number, number] = [244, 242, 236];
const EMBER: [number, number, number] = [255, 77, 28];

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

interface Ripple {
  x: number;
  y: number;
  age: number;
  maxAge: number;
  speed: number;
  strength: number;
  dirX: number;
  dirY: number;
  emberBoost: number;
}

export default function HeroBackgroundCanvas({
  scrollProgressRef,
  className = '',
}: HeroBackgroundCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { velocityRef } = useSmoothScroll();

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

    // Flat typed-array grid state (zero per-frame allocations)
    let count = 0;
    let bx = new Float32Array(0);
    let by = new Float32Array(0);
    let centerAlpha = new Float32Array(0);
    let ox = new Float32Array(0);
    let oy = new Float32Array(0);
    let vx = new Float32Array(0);
    let vy = new Float32Array(0);
    let needleLen = new Float32Array(0);
    let needleAng = new Float32Array(0);
    let emberArr = new Float32Array(0);
    let energyArr = new Float32Array(0);

    const ripples: Ripple[] = [];

    const pointer = {
      x: -9999,
      y: -9999,
      smoothX: -9999,
      smoothY: -9999,
      vx: 0,
      vy: 0,
      speed: 0,
      lastX: 0,
      lastY: 0,
      lastT: 0,
      active: false,
      presence: 0,
      wakeDistAcc: 0,
    };

    let isVisible = true;
    let isDocVisible = !document.hidden;
    let rafId = 0;
    let lastTime = performance.now();
    let time = 0;
    let lastScrollProg = clamp01(scrollProgressRef.current ?? 0);
    let smoothScrollVel = 0;

    const buildGrid = () => {
      const spacing = isMobile ? 24 : 20;
      const cols = Math.max(2, Math.floor(width / spacing) + 1);
      const rows = Math.max(2, Math.floor(height / spacing) + 1);
      const offsetX = (width - (cols - 1) * spacing) * 0.5;
      const offsetY = (height - (rows - 1) * spacing) * 0.5;

      count = cols * rows;
      bx = new Float32Array(count);
      by = new Float32Array(count);
      centerAlpha = new Float32Array(count);
      ox = new Float32Array(count);
      oy = new Float32Array(count);
      vx = new Float32Array(count);
      vy = new Float32Array(count);
      needleLen = new Float32Array(count);
      needleAng = new Float32Array(count);
      emberArr = new Float32Array(count);
      energyArr = new Float32Array(count);

      // Smooth radial center clearing behind BILAL & portrait.png (~21% -> 100%)
      const cx = width * 0.5;
      const cy = height * 0.53;
      const rx = isMobile ? width * 0.44 : Math.min(width * 0.34, 470);
      const ry = isMobile ? height * 0.36 : Math.min(height * 0.43, 390);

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
          // ~21% visibility in center zone fading smoothly to 100% toward outer frame
          centerAlpha[idx] = lerp(0.21, 1.0, smoothstep(0.32, 1.18, dist));
          idx++;
        }
      }
    };

    const spawnRipple = (
      x: number,
      y: number,
      strength: number,
      dirX = 0,
      dirY = 0,
      emberBoost = 0.5
    ) => {
      if (ripples.length >= MAX_RIPPLES) {
        ripples.shift();
      }
      ripples.push({
        x,
        y,
        age: 0,
        maxAge: isMobile ? 1.35 : 1.1,
        speed: isMobile ? 250 : 290,
        strength,
        dirX,
        dirY,
        emberBoost,
      });
    };

    const render = () => {
      ctx.globalAlpha = 1;
      ctx.fillStyle = isDark ? DARK_BG : LIGHT_BG;
      ctx.fillRect(0, 0, width, height);

      const ink = isDark ? DARK_INK : LIGHT_INK;
      const baseAlphaMax = isDark ? 0.34 : 0.36;
      const activeAlphaBoost = isDark ? 0.52 : 0.54;
      const dotRadius = isMobile ? 1.15 : 1.2;

      const sProg = clamp01(scrollProgressRef.current ?? 0);
      const scrollStretchPx = Math.min(8.5, Math.abs(smoothScrollVel) * 0.16);
      const splitDrift = sProg * (isMobile ? 22 : 44);
      const halfW = width * 0.5;
      const scrollFade = 1 - smoothstep(0.84, 1.0, sProg);
      if (scrollFade <= 0.005) return;

      // Pass 1: Resting dots batched in opacity buckets for crisp 60fps fill
      // Draw static / low-energy dots with minimal state changes
      ctx.lineCap = 'round';

      // Batch resting dots into 4 discrete alpha bands for huge Canvas 2D perf win
      const dotBands = 4;
      for (let band = 0; band < dotBands; band++) {
        const bandLo = band / dotBands;
        const bandHi = (band + 1) / dotBands;
        const bandMid = (bandLo + bandHi) * 0.5;
        const bandAlpha = lerp(0.21, 1.0, bandMid) * baseAlphaMax * scrollFade;

        ctx.fillStyle = `rgba(${ink[0]},${ink[1]},${ink[2]},${bandAlpha.toFixed(3)})`;
        ctx.beginPath();

        for (let i = 0; i < count; i++) {
          if (energyArr[i] > 0.04 || scrollStretchPx > 0.65) continue;
          const caNorm = (centerAlpha[i] - 0.21) / 0.79;
          if (caNorm < bandLo || (band < dotBands - 1 && caNorm >= bandHi)) {
            continue;
          }
          const sideSign = bx[i] < halfW ? -1 : 1;
          const px = bx[i] + ox[i] + sideSign * splitDrift * (0.25 + 0.75 * centerAlpha[i]);
          const py = by[i] + oy[i];
          ctx.moveTo(px + dotRadius, py);
          ctx.arc(px, py, dotRadius, 0, Math.PI * 2);
        }
        ctx.fill();
      }

      // Pass 2: Energized directional needles (3px -> 14px) + scroll-stretched vectors
      for (let i = 0; i < count; i++) {
        const e = energyArr[i];
        const hasScrollStretch = scrollStretchPx > 0.65;
        if (e <= 0.04 && !hasScrollStretch) continue;

        const ca = centerAlpha[i];
        const sideSign = bx[i] < halfW ? -1 : 1;
        const px = bx[i] + ox[i] + sideSign * splitDrift * (0.25 + 0.75 * ca);
        const py = by[i] + oy[i];

        // Combine magnetic needle length (3px -> 14px) with subtle scroll-velocity stretch
        let len = needleLen[i];
        let ang = needleAng[i];
        if (hasScrollStretch) {
          const scrollLen = 2.6 + scrollStretchPx * (0.4 + 0.6 * ca);
          if (scrollLen > len) {
            const blend = clamp01(1 - e * 1.4);
            len = lerp(len, scrollLen, blend);
            const scrollAng =
              Math.abs(sProg) > 0.01
                ? sideSign * 0.22 + (smoothScrollVel >= 0 ? Math.PI * 0.5 : -Math.PI * 0.5) * 0.55
                : Math.PI * 0.5;
            ang = lerp(ang, scrollAng, blend);
          }
        }

        const clampedLen = Math.min(14.5, Math.max(2.6, len));
        const halfLen = clampedLen * 0.5;
        const cosA = Math.cos(ang);
        const sinA = Math.sin(ang);

        const em = clamp01(emberArr[i]);
        const r = Math.round(lerp(ink[0], EMBER[0], em));
        const g = Math.round(lerp(ink[1], EMBER[1], em));
        const b = Math.round(lerp(ink[2], EMBER[2], em));

        // Center clearing stays respected even under energy so portrait & BILAL stay legible
        const visibility = lerp(ca, Math.min(1, ca + 0.34), e * 0.65);
        const alpha = clamp01(
          (baseAlphaMax + activeAlphaBoost * Math.max(e, scrollStretchPx * 0.035)) *
            visibility *
            scrollFade
        );

        ctx.strokeStyle = `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
        ctx.lineWidth = lerp(1.2, 1.75, e * 0.8 + em * 0.2);
        ctx.beginPath();
        ctx.moveTo(px - cosA * halfLen, py - sinA * halfLen);
        ctx.lineTo(px + cosA * halfLen, py + sinA * halfLen);
        ctx.stroke();
      }

      // Pass 3: Subtle magnetic signal focus ring & ember crosshair around active desktop cursor
      if (!isMobile && !prefersReduced && pointer.presence > 0.02 && scrollFade > 0.15) {
        const pAlpha = pointer.presence * scrollFade;
        const fx = pointer.smoothX;
        const fy = pointer.smoothY;
        const speedNorm = clamp01(pointer.speed / 1200);
        const ringR = lerp(42, 62, speedNorm);

        ctx.save();
        // Delicate outer field contour
        ctx.strokeStyle = `rgba(${ink[0]},${ink[1]},${ink[2]},${(0.11 * pAlpha).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(fx, fy, ringR, 0, Math.PI * 2);
        ctx.stroke();

        // Crisp ember focal crosshair tick
        const tick = 5.5;
        ctx.strokeStyle = `rgba(${EMBER[0]},${EMBER[1]},${EMBER[2]},${((0.42 + 0.38 * speedNorm) * pAlpha).toFixed(3)})`;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(fx - tick, fy);
        ctx.lineTo(fx + tick, fy);
        ctx.moveTo(fx, fy - tick);
        ctx.lineTo(fx, fy + tick);
        ctx.stroke();
        ctx.restore();
      }
    };

    const step = (dt: number) => {
      time += dt;

      // Combine Lenis scroll velocity + Hero ScrollTrigger delta velocity
      const curProg = clamp01(scrollProgressRef.current ?? 0);
      const progVel = ((curProg - lastScrollProg) / dt) * 28;
      lastScrollProg = curProg;
      const lenisVel = velocityRef.current ?? 0;
      const rawScrollVel =
        Math.abs(lenisVel) > Math.abs(progVel) ? lenisVel : progVel;
      smoothScrollVel += (rawScrollVel - smoothScrollVel) * (1 - Math.exp(-dt * 11));

      // Smooth pointer decay & presence
      pointer.vx *= Math.exp(-dt * 7.5);
      pointer.vy *= Math.exp(-dt * 7.5);
      pointer.speed = Math.hypot(pointer.vx, pointer.vy);
      const targetPresence = pointer.active && !isMobile ? 1 : 0;
      pointer.presence +=
        (targetPresence - pointer.presence) * (1 - Math.exp(-dt * (pointer.active ? 10 : 5)));

      if (pointer.active) {
        if (pointer.smoothX < -5000) {
          pointer.smoothX = pointer.x;
          pointer.smoothY = pointer.y;
        } else {
          const follow = 1 - Math.exp(-dt * 24);
          pointer.smoothX += (pointer.x - pointer.smoothX) * follow;
          pointer.smoothY += (pointer.y - pointer.smoothY) * follow;
        }
      }

      // Advance damped wake / touch ripples
      for (let r = ripples.length - 1; r >= 0; r--) {
        ripples[r].age += dt;
        if (ripples[r].age >= ripples[r].maxAge) {
          ripples.splice(r, 1);
        }
      }

      const speedNorm = clamp01(pointer.speed / 1150);
      const hasPointer = pointer.presence > 0.005 && !isMobile;
      const px = pointer.smoothX;
      const py = pointer.smoothY;
      const pvx = pointer.vx;
      const pvy = pointer.vy;

      // Spring-damper constants (underdamped for smooth tactile magnetic ripple wake)
      const K = 36;
      const C = 6.4;
      const lenSmooth = 1 - Math.exp(-dt * 14);
      const angSmooth = 1 - Math.exp(-dt * 16);
      const emberSmooth = 1 - Math.exp(-dt * 9);
      const energySmooth = 1 - Math.exp(-dt * 11);

      const rippleCount = ripples.length;

      for (let i = 0; i < count; i++) {
        const x0 = bx[i];
        const y0 = by[i];
        const curOx = ox[i];
        const curOy = oy[i];
        const curVx = vx[i];
        const curVy = vy[i];

        // Restoring spring-damper force
        let fx = -K * curOx - C * curVx;
        let fy = -K * curOy - C * curVy;

        let targetEnergy = 0;
        let targetEmber = 0;
        let targetLen = 2.4;
        let fieldVecX = 0;
        let fieldVecY = 0;
        let hasFieldDir = false;

        // 1. Desktop Magnetic Cursor Distortion (~240px radius)
        if (hasPointer) {
          const dx = x0 - px;
          const dy = y0 - py;
          const dSq = dx * dx + dy * dy;
          if (dSq < INFLUENCE_RADIUS_SQ) {
            const d = Math.sqrt(dSq) + 0.001;
            const normD = d / INFLUENCE_RADIUS;
            const falloff = 1 - normD;
            const f = falloff * falloff * (3 - 2 * falloff);
            const invD = 1 / d;
            const rx = dx * invD;
            const ry = dy * invD;

            // Tangential swirl unit vector
            const tx = -ry;
            const ty = rx;

            // Radial displacement bows the grid cleanly around the cursor core
            const ringProfile = Math.sin(normD * Math.PI);
            const pushMag = (260 + speedNorm * 420) * f * (0.45 + 0.55 * ringProfile) * pointer.presence;
            const swirlMag = (175 + speedNorm * 360) * f * pointer.presence;

            fx += rx * pushMag + tx * swirlMag + pvx * f * 0.42 * pointer.presence;
            fy += ry * pushMag + ty * swirlMag + pvy * f * 0.42 * pointer.presence;

            // Curved magnetic field vector for crisp needle orientation (swirl + radial + pointer flow)
            const flowWeight = 0.0016 * pointer.presence;
            fieldVecX += tx * (0.78 + 0.35 * normD) + rx * 0.42 + pvx * flowWeight;
            fieldVecY += ty * (0.78 + 0.35 * normD) + ry * 0.42 + pvy * flowWeight;
            hasFieldDir = true;

            const localEnergy = clamp01(f * (0.72 + speedNorm * 0.55) * pointer.presence);
            if (localEnergy > targetEnergy) targetEnergy = localEnergy;

            // Needle length smoothly scales 3px -> 14px inside the magnetic zone
            const cursorLen = lerp(3.0, 14.0, clamp01(f * (0.85 + speedNorm * 0.45)));
            if (cursorLen > targetLen) targetLen = cursorLen;

            // Fast pointer movement + tight core shifts needles subtly toward Ember (#FF4D1C)
            const emberCandidate =
              clamp01(f * (0.14 + speedNorm * 0.92) * pointer.presence) *
              smoothstep(0.18, 0.85, falloff);
            if (emberCandidate > targetEmber) targetEmber = emberCandidate;
          }
        }

        // 2. Damped Travelling Ripple Wakes (Desktop fast strokes + Mobile touch ripples)
        for (let r = 0; r < rippleCount; r++) {
          const rp = ripples[r];
          const dx = x0 - rp.x;
          const dy = y0 - rp.y;
          const waveR = rp.age * rp.speed;
          const band = isMobile ? 54 : 46;
          const maxR = waveR + band * 2.2;
          const dSq = dx * dx + dy * dy;
          if (dSq > maxR * maxR) continue;

          const d = Math.sqrt(dSq) + 0.001;
          const diff = d - waveR;
          const env = Math.exp(-(diff * diff) / (band * band));
          const lifeFade = 1 - rp.age / rp.maxAge;
          const amp = env * lifeFade * lifeFade * rp.strength;
          if (amp < 0.015) continue;

          const invD = 1 / d;
          const rx = dx * invD;
          const ry = dy * invD;

          fx += (rx * 320 + rp.dirX * 120) * amp;
          fy += (ry * 320 + rp.dirY * 120) * amp;

          fieldVecX += rx * 0.7 + -ry * 0.45 + rp.dirX * 0.45;
          fieldVecY += ry * 0.7 + rx * 0.45 + rp.dirY * 0.45;
          hasFieldDir = true;

          const wakeEnergy = clamp01(amp * 0.85);
          if (wakeEnergy > targetEnergy) targetEnergy = wakeEnergy;

          const wakeLen = lerp(3.0, 12.2, wakeEnergy);
          if (wakeLen > targetLen) targetLen = wakeLen;

          const wakeEmber = clamp01(amp * rp.emberBoost);
          if (wakeEmber > targetEmber) targetEmber = wakeEmber;
        }

        // 3. Gentle Mobile Ambient Wave (<768px)
        if (isMobile) {
          const wavePhase = x0 * 0.0072 + y0 * 0.0046 - time * 1.15;
          const waveVal = Math.sin(wavePhase);
          const crest = smoothstep(0.35, 1.0, waveVal) * centerAlpha[i];
          if (crest > 0.02) {
            const ambEnergy = crest * 0.42;
            if (ambEnergy > targetEnergy) targetEnergy = ambEnergy;
            const ambLen = lerp(3.0, 7.6, crest);
            if (ambLen > targetLen) targetLen = ambLen;
            const ambEmber = crest * 0.22;
            if (ambEmber > targetEmber) targetEmber = ambEmber;
            if (!hasFieldDir) {
              fieldVecX += Math.cos(wavePhase * 0.35 + 0.55);
              fieldVecY += Math.sin(wavePhase * 0.35 + 0.55);
              hasFieldDir = true;
            }
          }
        }

        // Integrate spring-damper physics
        const nextVx = curVx + fx * dt;
        const nextVy = curVy + fy * dt;
        const nextOx = curOx + nextVx * dt;
        const nextOy = curOy + nextVy * dt;

        vx[i] = nextVx;
        vy[i] = nextVy;
        ox[i] = nextOx;
        oy[i] = nextOy;

        // Include residual spring motion in wake energy so returning dots keep a crisp damped wake
        const dispMag = Math.hypot(nextOx, nextOy);
        const velMag = Math.hypot(nextVx, nextVy);
        const springEnergy = clamp01(dispMag / 13 + velMag / 140);
        if (springEnergy > targetEnergy) {
          targetEnergy = springEnergy;
        }
        if (springEnergy > 0.05) {
          const springLen = lerp(3.0, 11.0, springEnergy);
          if (springLen > targetLen) targetLen = springLen;
          if (!hasFieldDir && velMag > 2) {
            fieldVecX = nextVx;
            fieldVecY = nextVy;
            hasFieldDir = true;
          }
        }

        // Smooth needle length, angle (shortest-arc), ember, and energy
        needleLen[i] += (targetLen - needleLen[i]) * lenSmooth;
        emberArr[i] += (targetEmber - emberArr[i]) * emberSmooth;
        energyArr[i] += (targetEnergy - energyArr[i]) * energySmooth;

        if (hasFieldDir && (fieldVecX !== 0 || fieldVecY !== 0)) {
          const targetAng = Math.atan2(fieldVecY, fieldVecX);
          if (energyArr[i] < 0.06) {
            needleAng[i] = targetAng;
          } else {
            // Shortest angular delta wrapped to [-PI, PI]
            let delta = targetAng - needleAng[i];
            while (delta > Math.PI) delta -= Math.PI * 2;
            while (delta < -Math.PI) delta += Math.PI * 2;
            needleAng[i] += delta * angSmooth;
          }
        }
      }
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

    const onPointerMove = (e: PointerEvent) => {
      if (prefersReduced) return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const inside = x >= 0 && y >= 0 && x <= rect.width && y <= rect.height;

      if (e.pointerType === 'touch') {
        if (!inside) return;
        const dist = Math.hypot(x - pointer.lastX, y - pointer.lastY);
        if (dist > 28) {
          spawnRipple(
            x,
            y,
            0.95,
            (x - pointer.lastX) / (dist || 1),
            (y - pointer.lastY) / (dist || 1),
            0.78
          );
          pointer.lastX = x;
          pointer.lastY = y;
        }
        return;
      }

      if (e.pointerType !== 'mouse' || isMobile) return;
      const now = performance.now();

      if (!inside) {
        pointer.active = false;
        return;
      }

      if (!pointer.active) {
        pointer.active = true;
        pointer.x = x;
        pointer.y = y;
        pointer.smoothX = x;
        pointer.smoothY = y;
        pointer.lastX = x;
        pointer.lastY = y;
        pointer.lastT = now;
        return;
      }

      const dtp = Math.max(8, now - pointer.lastT) / 1000;
      const dx = x - pointer.lastX;
      const dy = y - pointer.lastY;
      const ivx = dx / dtp;
      const ivy = dy / dtp;

      pointer.vx = lerp(pointer.vx, ivx, 0.4);
      pointer.vy = lerp(pointer.vy, ivy, 0.4);
      pointer.x = x;
      pointer.y = y;
      pointer.lastX = x;
      pointer.lastY = y;
      pointer.lastT = now;

      // Emit subtle damped ripple wake pulses along fast desktop sweeps
      const speed = Math.hypot(pointer.vx, pointer.vy);
      if (speed > 460) {
        pointer.wakeDistAcc += Math.hypot(dx, dy);
        if (pointer.wakeDistAcc > 68) {
          pointer.wakeDistAcc = 0;
          const dirLen = speed || 1;
          spawnRipple(
            x,
            y,
            clamp01(speed / 1350) * 0.72,
            pointer.vx / dirLen,
            pointer.vy / dirLen,
            0.78
          );
        }
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (prefersReduced) return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) return;

      pointer.lastX = x;
      pointer.lastY = y;
      spawnRipple(x, y, isMobile ? 1.0 : 0.85, 0, 0, 0.82);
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
      // Synchronous repaint guarantees ::view-transition-new(root) captures the new theme immediately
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
        energyArr.fill(0);
        emberArr.fill(0);
        ox.fill(0);
        oy.fill(0);
        render();
      } else {
        startLoop();
      }
    };

    const onScrollStatic = () => {
      if (!prefersReduced) return;
      render();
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

    const onTouchMove = (e: TouchEvent) => {
      if (prefersReduced || e.touches.length === 0) return;
      const t = e.touches[0];
      const rect = canvas.getBoundingClientRect();
      const x = t.clientX - rect.left;
      const y = t.clientY - rect.top;
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) return;
      const dist = Math.hypot(x - pointer.lastX, y - pointer.lastY);
      if (dist > 30) {
        spawnRipple(
          x,
          y,
          0.92,
          (x - pointer.lastX) / (dist || 1),
          (y - pointer.lastY) / (dist || 1),
          0.76
        );
        pointer.lastX = x;
        pointer.lastY = y;
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    document.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener(THEME_CHANGE_EVENT, onThemeChange);
    document.addEventListener('visibilitychange', onVisibilityChange);
    reducedQuery.addEventListener('change', onReducedChange);
    window.addEventListener('scroll', onScrollStatic, { passive: true });

    resize();
    startLoop();

    return () => {
      stopLoop();
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('touchmove', onTouchMove);
      document.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener(THEME_CHANGE_EVENT, onThemeChange);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      reducedQuery.removeEventListener('change', onReducedChange);
      window.removeEventListener('scroll', onScrollStatic);
    };
  }, [scrollProgressRef, velocityRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-0 block h-full w-full ${className}`}
    />
  );
}

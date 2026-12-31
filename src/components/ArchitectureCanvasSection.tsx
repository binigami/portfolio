'use client';

import { useEffect, useRef, useState } from 'react';
import {
  THEME_CHANGE_EVENT,
  type ThemeMode,
  useTheme,
} from '@/components/ThemeProvider';
import { architectureStages } from '@/data/portfolio';
import { ensureGsapRegistered, ScrollTrigger, useGSAP } from '@/lib/gsap';

interface FrameSetConfig {
  basePath: string;
  extension: string;
  padLength: number;
  startIndex: number;
  frameCount: number;
}

interface FramesManifest {
  enabled: boolean;
  desktop: FrameSetConfig;
  mobile: FrameSetConfig;
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Isometric projection helper centered on canvas */
function createIsoProjector(
  cx: number,
  cy: number,
  scale: number,
  tiltX: number,
  tiltY: number
) {
  const cosA = Math.cos(Math.PI / 6 + tiltX * 0.08);
  const sinA = Math.sin(Math.PI / 6 + tiltY * 0.06);
  return (x: number, y: number, z: number): [number, number] => {
    const sx = cx + (x - y) * cosA * scale;
    const sy = cy + (x + y) * sinA * scale - z * scale;
    return [sx, sy];
  };
}

function drawPoly(
  ctx: CanvasRenderingContext2D,
  pts: [number, number][],
  fill?: string | CanvasGradient,
  stroke?: string,
  lineWidth = 1
) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i][0], pts[i][1]);
  }
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function drawIsoBox(
  ctx: CanvasRenderingContext2D,
  proj: (x: number, y: number, z: number) => [number, number],
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  h: number,
  options: {
    wireAlpha: number;
    clayAlpha: number;
    litAlpha: number;
    isDark: boolean;
    accentTop?: boolean;
    wireColor?: string;
    topFill?: string;
    leftFill?: string;
    rightFill?: string;
  }
) {
  const {
    wireAlpha,
    clayAlpha,
    litAlpha,
    isDark,
    accentTop = false,
    wireColor = isDark ? 'rgba(244, 242, 236, 0.55)' : 'rgba(14, 16, 21, 0.45)',
    topFill = isDark ? '#222735' : '#FAF8F3',
    leftFill = isDark ? '#151922' : '#DFDBD0',
    rightFill = isDark ? '#1B202C' : '#EAE6DC',
  } = options;

  const p000 = proj(x, y, z);
  const p100 = proj(x + w, y, z);
  const p110 = proj(x + w, y + d, z);
  const p010 = proj(x, y + d, z);

  const p001 = proj(x, y, z + h);
  const p101 = proj(x + w, y, z + h);
  const p111 = proj(x + w, y + d, z + h);
  const p011 = proj(x, y + d, z + h);

  // Solid clay / lit faces
  if (clayAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = clayAlpha;
    drawPoly(ctx, [p010, p110, p111, p011], leftFill);
    drawPoly(ctx, [p100, p110, p111, p101], rightFill);
    drawPoly(ctx, [p001, p101, p111, p011], topFill);
    ctx.restore();
  }

  // Lit rim & warm ember specular accent
  if (litAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = litAlpha;
    const edgeColor = accentTop
      ? 'rgba(255, 77, 28, 0.85)'
      : isDark
        ? 'rgba(244, 242, 236, 0.34)'
        : 'rgba(14, 16, 21, 0.28)';
    drawPoly(ctx, [p001, p101, p111, p011], undefined, edgeColor, 1.25);
    ctx.restore();
  }

  // Architectural blueprint wireframe lines
  if (wireAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = wireAlpha;
    ctx.strokeStyle = wireColor;
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(p000[0], p000[1]);
    ctx.lineTo(p100[0], p100[1]);
    ctx.moveTo(p000[0], p000[1]);
    ctx.lineTo(p010[0], p010[1]);
    ctx.moveTo(p000[0], p000[1]);
    ctx.lineTo(p001[0], p001[1]);
    ctx.stroke();

    ctx.setLineDash([]);
    drawPoly(ctx, [p010, p110, p111, p011], undefined, wireColor, 1);
    drawPoly(ctx, [p100, p110, p111, p101], undefined, wireColor, 1);
    drawPoly(ctx, [p001, p101, p111, p011], undefined, wireColor, 1.1);
    ctx.restore();
  }
}

function drawProceduralFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  progress: number,
  time: number,
  pointerX: number,
  pointerY: number,
  isDark: boolean
) {
  ctx.clearRect(0, 0, width, height);

  // Theme-adapted architectural stage backdrop
  const bgGrad = ctx.createRadialGradient(
    width * 0.52,
    height * 0.46,
    20,
    width * 0.52,
    height * 0.5,
    Math.max(width, height) * 0.72
  );
  const litPhase = smoothstep(0.62, 0.94, progress);
  if (isDark) {
    bgGrad.addColorStop(
      0,
      litPhase > 0.1
        ? `rgba(28, 22, 24, ${0.45 + litPhase * 0.35})`
        : 'rgba(18, 22, 31, 0.75)'
    );
    bgGrad.addColorStop(0.55, '#0D0F14');
    bgGrad.addColorStop(1, '#0A0B0E');
  } else {
    bgGrad.addColorStop(
      0,
      litPhase > 0.1
        ? `rgba(255, 246, 241, ${0.65 + litPhase * 0.25})`
        : '#FAF8F3'
    );
    bgGrad.addColorStop(0.55, '#F4F2EC');
    bgGrad.addColorStop(1, '#ECE9E0');
  }
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  const isCompact = width < 768;
  const scale = isCompact
    ? Math.min(width / 11.2, height / 13.5)
    : Math.min(width / 14.5, height / 10.2);

  const cx = isCompact ? width * 0.52 : width * 0.58;
  const cy = isCompact ? height * 0.45 : height * 0.54;

  const proj = createIsoProjector(cx, cy, scale, pointerX, pointerY);

  const blueprintReveal = smoothstep(0.0, 0.22, progress);
  const claySolidify = smoothstep(0.32, 0.64, progress);
  const assembleT = smoothstep(0.34, 0.72, progress);
  const liveSurface = smoothstep(0.66, 0.94, progress);
  const wireAlpha = lerp(0.88, 0.18, claySolidify) * (0.45 + 0.55 * blueprintReveal);

  // 1. Isometric Drafting Floor Grid
  ctx.save();
  const gridRadius = 6;
  ctx.lineWidth = 1;
  for (let i = -gridRadius; i <= gridRadius; i++) {
    const a = proj(i, -gridRadius, -0.8);
    const b = proj(i, gridRadius, -0.8);
    const c = proj(-gridRadius, i, -0.8);
    const d = proj(gridRadius, i, -0.8);
    const major = i === 0;
    ctx.strokeStyle = major
      ? `rgba(255, 77, 28, ${0.28 + liveSurface * 0.18})`
      : isDark
        ? `rgba(244, 242, 236, ${0.055 + (1 - claySolidify) * 0.045})`
        : `rgba(14, 16, 21, ${0.065 + (1 - claySolidify) * 0.05})`;
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.moveTo(c[0], c[1]);
    ctx.lineTo(d[0], d[1]);
    ctx.stroke();
  }
  ctx.restore();

  // 2. Exploded-to-Locked Z offsets
  const zExplodeBase = lerp(0.95, 0, assembleT);
  const zExplodeMid = lerp(1.9, 0, assembleT);
  const zExplodeTop = lerp(2.85, 0, assembleT);

  // Ambient studio ember glow under assembled workstation in Phase 3
  if (liveSurface > 0.02) {
    const centerGlow = proj(0, 0, 0);
    const glowGrad = ctx.createRadialGradient(
      centerGlow[0],
      centerGlow[1],
      4,
      centerGlow[0],
      centerGlow[1],
      scale * 5.2
    );
    glowGrad.addColorStop(0, `rgba(255, 77, 28, ${(isDark ? 0.24 : 0.16) * liveSurface})`);
    glowGrad.addColorStop(0.55, `rgba(255, 77, 28, ${0.05 * liveSurface})`);
    glowGrad.addColorStop(1, 'rgba(255, 77, 28, 0)');
    ctx.fillStyle = glowGrad;
    ctx.beginPath();
    ctx.arc(centerGlow[0], centerGlow[1], scale * 5.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Layer 0: Base Infrastructure Plinth
  drawIsoBox(ctx, proj, -3.2, -2.1, -0.5, 4.4, 3.4, 0.34, {
    wireAlpha,
    clayAlpha: claySolidify,
    litAlpha: liveSurface,
    isDark,
    topFill: isDark ? '#1B1F2A' : '#ECE8DF',
    leftFill: isDark ? '#10131B' : '#CFCBC0',
    rightFill: isDark ? '#151923' : '#DFDBD0',
  });

  // 4. Layer 1: Core Compute Deck
  drawIsoBox(ctx, proj, -2.9, -1.8, -0.1 + zExplodeBase, 3.8, 2.8, 0.32, {
    wireAlpha,
    clayAlpha: claySolidify,
    litAlpha: liveSurface,
    isDark,
    topFill: isDark ? '#222836' : '#F6F3EC',
    leftFill: isDark ? '#141822' : '#D5D0C5',
    rightFill: isDark ? '#1A1F2C' : '#E5E1D6',
  });

  // PCB / Local AI Engine Core Module
  drawIsoBox(ctx, proj, -2.3, -1.1, 0.22 + zExplodeBase, 1.35, 1.35, 0.28, {
    wireAlpha: wireAlpha * 1.1,
    clayAlpha: claySolidify,
    litAlpha: liveSurface,
    isDark,
    accentTop: true,
    wireColor: 'rgba(255, 77, 28, 0.85)',
    topFill: isDark
      ? liveSurface > 0.2
        ? '#2B1B1A'
        : '#262C3B'
      : liveSurface > 0.2
        ? '#FBE6DF'
        : '#EAE6DC',
    leftFill: isDark ? '#171A24' : '#D8CFC8',
    rightFill: isDark ? '#1E2330' : '#E4DCD6',
  });

  // 5. Layer 2: Upright Workstation Display Frame
  const screenZ = 0.26 + zExplodeMid;
  drawIsoBox(ctx, proj, -2.8, -1.75, screenZ, 3.6, 0.26, 2.25, {
    wireAlpha,
    clayAlpha: claySolidify,
    litAlpha: liveSurface,
    isDark,
    topFill: isDark ? '#2A3040' : '#FAF8F3',
    leftFill: isDark ? '#131721' : '#CFCBC0',
    rightFill: isDark ? '#1E2432' : '#E3DFD5',
  });

  // Lit Production UI Glass on Workstation Screen (Phase 3)
  if (liveSurface > 0.05) {
    const s0 = proj(-2.62, -1.48, screenZ + 0.18);
    const s1 = proj(0.62, -1.48, screenZ + 0.18);
    const s2 = proj(0.62, -1.48, screenZ + 2.06);
    const s3 = proj(-2.62, -1.48, screenZ + 2.06);

    ctx.save();
    ctx.globalAlpha = liveSurface;
    const screenGrad = ctx.createLinearGradient(s0[0], s2[1], s1[0], s0[1]);
    screenGrad.addColorStop(0, '#161B26');
    screenGrad.addColorStop(1, '#0C0F16');
    drawPoly(ctx, [s0, s1, s2, s3], screenGrad, 'rgba(244,242,236,0.22)', 1);

    const pill0 = proj(-1.65, -1.47, screenZ + 1.76);
    const pill1 = proj(-0.35, -1.47, screenZ + 1.76);
    const pill2 = proj(-0.35, -1.47, screenZ + 1.94);
    const pill3 = proj(-1.65, -1.47, screenZ + 1.94);
    drawPoly(ctx, [pill0, pill1, pill2, pill3], '#0A0B0E', '#FF4D1C', 1.25);

    for (let row = 0; row < 4; row++) {
      const yOff = screenZ + 0.42 + row * 0.3;
      const barW = 1.15 + ((row * 37) % 10) * 0.14;
      const b0 = proj(-2.35, -1.47, yOff);
      const b1 = proj(-2.35 + barW, -1.47, yOff);
      ctx.strokeStyle =
        row === 2 ? 'rgba(255, 77, 28, 0.9)' : 'rgba(244, 242, 236, 0.45)';
      ctx.lineWidth = Math.max(2, scale * 0.06);
      ctx.beginPath();
      ctx.moveTo(b0[0], b0[1]);
      ctx.lineTo(b1[0], b1[1]);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 6. Layer 3: Floating Living Top-Pill HUD Canopy
  drawIsoBox(ctx, proj, -1.7, -1.5, 2.75 + zExplodeTop * 0.45, 1.45, 0.36, 0.22, {
    wireAlpha: wireAlpha * 1.15,
    clayAlpha: claySolidify,
    litAlpha: liveSurface,
    isDark,
    accentTop: true,
    wireColor: 'rgba(255, 77, 28, 0.9)',
    topFill: isDark ? '#2C2224' : '#161922',
    leftFill: isDark ? '#16141A' : '#0E1015',
    rightFill: isDark ? '#1F1B22' : '#12151C',
  });

  // 7. Companion Android Continuity Node
  const phoneZ = 0.05 + zExplodeMid * 0.6;
  drawIsoBox(ctx, proj, 2.05, -0.75, phoneZ, 1.15, 0.24, 2.05, {
    wireAlpha,
    clayAlpha: claySolidify,
    litAlpha: liveSurface,
    isDark,
    accentTop: true,
    topFill: isDark ? '#262C3B' : '#FAF8F3',
    leftFill: isDark ? '#12161F' : '#CFCBC0',
    rightFill: isDark ? '#1C222E' : '#E3DFD5',
  });

  if (liveSurface > 0.05) {
    const m0 = proj(2.15, -0.5, phoneZ + 0.16);
    const m1 = proj(3.1, -0.5, phoneZ + 0.16);
    const m2 = proj(3.1, -0.5, phoneZ + 1.88);
    const m3 = proj(2.15, -0.5, phoneZ + 1.88);
    ctx.save();
    ctx.globalAlpha = liveSurface;
    drawPoly(ctx, [m0, m1, m2, m3], '#111520', 'rgba(255,77,28,0.55)', 1.1);
    ctx.restore();
  }

  // 8. 3-Tier Continuity Transport Bridges
  const bridgeHeights = [0.55, 1.05, 1.55];
  bridgeHeights.forEach((bz, idx) => {
    const start = proj(0.85, -1.25, bz + zExplodeBase * 0.4);
    const mid = proj(1.48, -0.98, bz + 0.42 + idx * 0.08);
    const end = proj(2.05, -0.62, bz + phoneZ * 0.4);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(start[0], start[1]);
    ctx.quadraticCurveTo(mid[0], mid[1], end[0], end[1]);
    ctx.strokeStyle =
      idx === 0
        ? `rgba(255, 77, 28, ${0.46 + liveSurface * 0.5})`
        : isDark
          ? `rgba(244, 242, 236, ${0.22 + claySolidify * 0.25})`
          : `rgba(14, 16, 21, ${0.22 + claySolidify * 0.25})`;
    ctx.lineWidth = idx === 0 ? 1.8 : 1.15;
    if (claySolidify < 0.5) ctx.setLineDash([5, 5]);
    ctx.stroke();

    if (progress > 0.25) {
      const pulse = (time * (0.45 + idx * 0.14) + idx * 0.33) % 1;
      const inv = 1 - pulse;
      const px = inv * inv * start[0] + 2 * inv * pulse * mid[0] + pulse * pulse * end[0];
      const py = inv * inv * start[1] + 2 * inv * pulse * mid[1] + pulse * pulse * end[1];
      ctx.fillStyle = idx === 0 ? '#FF4D1C' : isDark ? '#F4F2EC' : '#0E1015';
      ctx.beginPath();
      ctx.arc(px, py, idx === 0 ? 3.4 : 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });

  // 9. Blueprint Dimension Callout Ticks & Schematic Labels
  ctx.save();
  const labelAlpha = clamp01(0.5 + (1 - liveSurface) * 0.4);
  ctx.globalAlpha = labelAlpha;
  ctx.font = `500 ${isCompact ? 9 : 10}px ui-monospace, SFMono-Regular, monospace`;
  ctx.fillStyle = isDark ? '#9AA0B0' : '#555B6A';
  const dimA = proj(-3.2, 1.55, -0.5);
  const dimB = proj(1.2, 1.55, -0.5);
  ctx.strokeStyle = isDark ? 'rgba(244,242,236,0.22)' : 'rgba(14,16,21,0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(dimA[0], dimA[1]);
  ctx.lineTo(dimB[0], dimB[1]);
  ctx.stroke();
  ctx.fillText('LOCAL-FIRST CORE // AES-256-GCM', dimA[0], dimA[1] + 14);

  const nodeTag = proj(2.05, -0.75, 2.32 + phoneZ);
  ctx.fillStyle = '#FF4D1C';
  ctx.fillText('ANDROID NODE', nodeTag[0] - 10, nodeTag[1] - 8);
  ctx.restore();
}

export default function ArchitectureCanvasSection() {
  const { theme } = useTheme();
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const progressRef = useRef(0);
  const pointerRef = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const framesRef = useRef<HTMLImageElement[]>([]);
  const usingImageFramesRef = useRef(false);

  const [displayProgress, setDisplayProgress] = useState(0);
  const [activeStageIndex, setActiveStageIndex] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [renderModeLabel, setRenderModeLabel] = useState('PROCEDURAL VECTOR');

  // Load manifest.json for optional WebP desktop/mobile sequences
  useEffect(() => {
    let alive = true;

    const loadManifest = async () => {
      try {
        const res = await fetch('/frames/manifest.json', { cache: 'force-cache' });
        if (!res.ok) return;
        const manifest = (await res.json()) as FramesManifest;
        if (!alive || !manifest.enabled) return;

        const isMobile = window.innerWidth < 768;
        const cfg = isMobile ? manifest.mobile : manifest.desktop;
        if (!cfg || cfg.frameCount <= 0) return;

        const imgs: HTMLImageElement[] = [];
        let loaded = 0;

        for (let i = 0; i < cfg.frameCount; i++) {
          const img = new window.Image();
          const num = String(cfg.startIndex + i).padStart(cfg.padLength, '0');
          img.src = `${cfg.basePath}${num}${cfg.extension}`;
          img.onload = () => {
            loaded += 1;
            if (alive && loaded >= Math.min(8, cfg.frameCount)) {
              framesRef.current = imgs;
              usingImageFramesRef.current = true;
              setRenderModeLabel(isMobile ? 'MOBILE WEBP SEQ' : 'DESKTOP WEBP SEQ');
            }
          };
          imgs.push(img);
        }
      } catch {
        // Silently stay on procedural 3-phase vector canvas fallback
      }
    };

    loadManifest();
    return () => {
      alive = false;
    };
  }, []);

  // Main Canvas Render Loop (60fps devicePixelRatio capped at 2)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    setReducedMotion(prefersReduced);

    let isDark = document.documentElement.dataset.theme === 'dark';
    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let isVisible = true;
    let lastNow = performance.now();

    const drawCurrent = (now: number) => {
      const p = pointerRef.current;
      const progress = progressRef.current;

      if (usingImageFramesRef.current && framesRef.current.length > 0) {
        const list = framesRef.current;
        const idx = Math.min(
          list.length - 1,
          Math.max(0, Math.round(progress * (list.length - 1)))
        );
        const frame = list[idx];
        if (frame && frame.complete && frame.naturalWidth > 0) {
          ctx.clearRect(0, 0, width, height);
          const scale = Math.max(
            width / frame.naturalWidth,
            height / frame.naturalHeight
          );
          const dw = frame.naturalWidth * scale;
          const dh = frame.naturalHeight * scale;
          ctx.drawImage(frame, (width - dw) / 2, (height - dh) / 2, dw, dh);
          return;
        }
      }

      drawProceduralFrame(
        ctx,
        width,
        height,
        progress,
        prefersReduced ? 0 : now * 0.001,
        prefersReduced ? 0 : p.x,
        prefersReduced ? 0 : p.y,
        isDark
      );
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawCurrent(lastNow);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries.some((entry) => entry.isIntersecting);
      },
      { threshold: 0.01 }
    );
    io.observe(canvas);

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      pointerRef.current.tx = nx;
      pointerRef.current.ty = ny;
    };

    const onThemeChange = (e: Event) => {
      const custom = e as CustomEvent<ThemeMode>;
      isDark =
        custom.detail !== undefined
          ? custom.detail === 'dark'
          : document.documentElement.dataset.theme === 'dark';
      drawCurrent(lastNow);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener(THEME_CHANGE_EVENT, onThemeChange);

    const render = (now: number) => {
      rafId = requestAnimationFrame(render);
      if (!isVisible) return;
      lastNow = now;

      const p = pointerRef.current;
      p.x += (p.tx - p.x) * 0.06;
      p.y += (p.ty - p.y) * 0.06;

      drawCurrent(now);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener(THEME_CHANGE_EVENT, onThemeChange);
    };
  }, []);

  // Pinned ScrollTrigger Scrub (Desktop & Mobile 60fps)
  useGSAP(
    () => {
      ensureGsapRegistered();
      const section = sectionRef.current;
      if (!section) return;

      const prefersReduced = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches;
      if (prefersReduced) {
        progressRef.current = 0.85;
        setDisplayProgress(85);
        setActiveStageIndex(2);
        return;
      }

      let lastPct = -1;
      let lastStage = -1;

      const st = ScrollTrigger.create({
        trigger: section,
        start: 'top top',
        end: '+=240%',
        pin: true,
        scrub: 0.6,
        anticipatePin: 1,
        refreshPriority: 5,
        onUpdate: (self) => {
          progressRef.current = self.progress;
          const pct = Math.round(self.progress * 100);
          if (pct !== lastPct) {
            lastPct = pct;
            setDisplayProgress(pct);
          }

          const nextStage =
            self.progress < 0.4 ? 0 : self.progress < 0.72 ? 1 : 2;
          if (nextStage !== lastStage) {
            lastStage = nextStage;
            setActiveStageIndex(nextStage);
          }
        },
      });

      return () => {
        st.kill();
      };
    },
    { scope: sectionRef }
  );

  const handleManualStageSelect = (idx: number) => {
    const targetProgress = architectureStages[idx]?.triggerAt ?? 0.2;
    progressRef.current = targetProgress;
    setDisplayProgress(Math.round(targetProgress * 100));
    setActiveStageIndex(idx);
  };

  const activeStage = architectureStages[activeStageIndex] ?? architectureStages[0];

  return (
    <section
      id="architecture"
      ref={sectionRef}
      data-theme-surface={theme}
      data-cursor="SCRUB"
      className="relative h-[100svh] min-h-[660px] w-full overflow-hidden bg-[var(--surface)] text-[var(--ink)] border-t border-[var(--hairline)]"
    >
      {/* Full-stage HTML5 Canvas */}
      <canvas
        ref={canvasRef}
        aria-label="Interactive architectural blueprint to live build systems visualization"
        className="absolute inset-0 h-full w-full block"
      />

      {/* Editorial HUD Overlay Layer */}
      <div className="relative z-10 mx-auto flex h-full w-full max-w-[1440px] flex-col justify-between px-5 pt-20 pb-6 sm:px-10 sm:pt-24 sm:pb-8 pointer-events-none">
        {/* Top Row: Chapter Title & Live Telemetry */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5 font-mono-tabular text-[11px] tracking-[0.18em] uppercase text-[var(--ink-muted)]">
              <span className="text-[#FF4D1C]">03</span>
              <span>/</span>
              <span>ARCHITECTURE</span>
              <span className="hidden sm:inline opacity-45">·</span>
              <span className="hidden sm:inline text-[var(--ink-secondary)]">
                {renderModeLabel}
              </span>
            </div>
            <h2 className="font-display text-3xl sm:text-5xl uppercase leading-[0.94] text-[var(--ink)]">
              Blueprint to Live Build
            </h2>
          </div>

          <div className="flex items-center gap-3 rounded-full border border-[var(--hairline)] bg-[var(--surface-glass)] px-3.5 py-1.5 backdrop-blur-md font-mono-tabular text-[11px]">
            <span className="h-2 w-2 rounded-full bg-[#FF4D1C]" />
            <span className="text-[var(--ink-muted)] uppercase">STAGE</span>
            <span className="text-[var(--ink)] font-semibold">
              {activeStage.index} / 03
            </span>
            <span className="opacity-25">|</span>
            <span className="text-[#FF4D1C] font-semibold w-9 text-right">
              {String(displayProgress).padStart(2, '0')}%
            </span>
          </div>
        </div>

        {/* Bottom Row: Synced Callout Spec Card + Interactive Scrub Bar */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-end">
          {/* Active Phase Callout Card */}
          <div className="pointer-events-auto lg:col-span-5 rounded-2xl border border-[var(--hairline)] bg-[var(--surface-glass)] p-5 sm:p-6 backdrop-blur-md transition-all duration-300">
            <div className="flex items-center justify-between gap-2 font-mono-tabular text-[10px] tracking-[0.18em] uppercase">
              <span className="text-[#FF4D1C]">
                PHASE {activeStage.index} — {activeStage.phase.toUpperCase()}
              </span>
              <span className="text-[var(--ink-muted)]">
                AT {Math.round(activeStage.triggerAt * 100)}% SCROLL
              </span>
            </div>

            <h3 className="mt-2 font-sans text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-[var(--ink)]">
              {activeStage.title}
            </h3>
            <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[var(--ink-secondary)]">
              {activeStage.description}
            </p>

            <ul className="mt-4 flex flex-wrap gap-1.5">
              {activeStage.specs.map((spec) => (
                <li
                  key={spec}
                  className="rounded-md border border-[var(--hairline)] bg-[var(--chip-elevated-bg)] px-2.5 py-1 font-mono-tabular text-[10px] text-[var(--ink)]"
                >
                  {spec}
                </li>
              ))}
            </ul>
          </div>

          {/* Scrub Timeline Indicator */}
          <div className="pointer-events-auto lg:col-span-7 lg:pl-8 space-y-3">
            <div className="grid grid-cols-3 gap-2">
              {architectureStages.map((stage, idx) => {
                const isActive = idx === activeStageIndex;
                return (
                  <button
                    key={stage.id}
                    type="button"
                    onClick={() => {
                      if (reducedMotion) {
                        handleManualStageSelect(idx);
                      }
                    }}
                    className={`text-left rounded-lg border px-3 py-2 transition-colors backdrop-blur-sm ${
                      isActive
                        ? 'border-[#FF4D1C]/70 bg-[#FF4D1C]/12 text-[var(--ink)]'
                        : 'border-[var(--hairline)] bg-[var(--surface-glass)] text-[var(--ink-muted)]'
                    } ${reducedMotion ? 'cursor-pointer hover:border-[var(--hairline-strong)]' : 'cursor-default'}`}
                  >
                    <div className="font-mono-tabular text-[10px] tracking-[0.14em] uppercase">
                      <span className={isActive ? 'text-[#FF4D1C]' : ''}>
                        {stage.index}
                      </span>{' '}
                      · {Math.round(stage.triggerAt * 100)}%
                    </div>
                    <div className="mt-0.5 text-xs font-medium truncate">
                      {stage.phase === 'blueprint'
                        ? 'Blueprint'
                        : stage.phase === 'structure'
                          ? 'Structure'
                          : 'Live Build'}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="relative h-1 w-full overflow-hidden rounded-full bg-[var(--hairline)]">
              <div
                className="h-full bg-[#FF4D1C] transition-[width] duration-75 ease-out"
                style={{ width: `${displayProgress}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

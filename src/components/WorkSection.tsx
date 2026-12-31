'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from 'react';
import Image from 'next/image';
import { ArrowLeft, ArrowRight, ArrowUpRight, Layers } from 'lucide-react';
import { GitHubIcon } from '@/components/Icons';
import Magnet from '@/components/Magnet';
import OrbitalStonesCanvas, {
  PROJECT_STONE_COLOR,
  STONE_SPECS,
} from '@/components/OrbitalStonesCanvas';
import SpotlightCard from '@/components/SpotlightCard';
import { useSmoothScroll } from '@/components/SmoothScrollProvider';
import { useTheme } from '@/components/ThemeProvider';
import {
  type Project,
  type ProjectCategory,
  projects,
  statusLabel,
} from '@/data/portfolio';
import {
  ensureGsapRegistered,
  gsap,
  ScrollTrigger,
  SplitText,
  useGSAP,
} from '@/lib/gsap';

interface WorkSectionProps {
  onSelectProject: (project: Project) => void;
}

const CATEGORIES: Array<'All' | ProjectCategory> = [
  'All',
  'Product',
  'AI System',
  'Web Showcase',
  'Computer Vision',
  'Infrastructure',
];

const STONE_BY_PROJECT: Record<string, (typeof STONE_SPECS)[number]> =
  Object.fromEntries(STONE_SPECS.map((s) => [s.projectId, s]));

const ORBIT_TICKS = Array.from({ length: 72 }, (_, idx) => {
  const deg = idx * 5;
  const rad = (deg * Math.PI) / 180;
  const isMajor = deg % 30 === 0;
  const rOuter = 448;
  const rInner = isMajor ? 430 : 440;
  return {
    deg,
    isMajor,
    x1: 500 + Math.cos(rad) * rInner,
    y1: 500 + Math.sin(rad) * rInner,
    x2: 500 + Math.cos(rad) * rOuter,
    y2: 500 + Math.sin(rad) * rOuter,
  };
});

/** Cosmic starry-night CSS token overrides so text & cards stay razor-sharp even in Light Mode */
const COSMIC_DARK_TOKENS = {
  '--ink': '#F4F2EC',
  '--ink-secondary': '#B8BDCB',
  '--ink-muted': '#8E95A8',
  '--ink-invert': '#0E1015',
  '--surface': '#020305',
  '--surface-card': '#10131A',
  '--surface-elevated': '#141822',
  '--surface-invert': '#F4F2EC',
  '--hairline': 'rgba(244, 242, 236, 0.14)',
  '--hairline-subtle': 'rgba(244, 242, 236, 0.08)',
  '--hairline-strong': 'rgba(244, 242, 236, 0.25)',
  '--chip-bg': '#0C0F16',
} as CSSProperties;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};
const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;

type ChoreographyPhase =
  | 'blackout'
  | 'arrive'
  | 'spin'
  | 'combine'
  | 'showcase'
  | 'restack';

const SHOWCASE_START = 0.4;
const SHOWCASE_END = 0.9;

/** Wraps signed card offset into (-N/2, N/2] for continuous circular 3D ring motion */
function wrapRingDelta(raw: number, n: number): number {
  if (n <= 1) return 0;
  let d = ((raw % n) + n) % n;
  if (d > n / 2) d -= n;
  return d;
}

/** Wraps radians cleanly into (-PI, PI] */
function wrapRadians(rad: number): number {
  const twoPi = Math.PI * 2;
  let r = ((rad % twoPi) + twoPi) % twoPi;
  if (r > Math.PI) r -= twoPi;
  return r;
}

/** Gentle stepping curve: responsive to scroll while letting each project breathe near center */
function stepFloatIndex(ringT: number, count: number): number {
  if (count <= 1) return 0;
  const raw = ringT * (count - 1);
  const base = Math.floor(raw);
  const frac = raw - base;
  const smooth = frac * frac * (3 - 2 * frac);
  return Math.min(count - 1, base + lerp(frac, smooth, 0.4));
}

function subscribeReducedMotion(cb: () => void) {
  if (typeof window === 'undefined') return () => {};
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
}

function getReducedMotionSnapshot() {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getReducedMotionServerSnapshot() {
  return false;
}

function subscribeDesktopViewport(cb: () => void) {
  if (typeof window === 'undefined') return () => {};
  const mq = window.matchMedia('(min-width: 768px)');
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
}

function getDesktopViewportSnapshot(): boolean | null {
  if (typeof window === 'undefined') return null;
  return window.matchMedia('(min-width: 768px)').matches;
}

function getDesktopViewportServerSnapshot(): boolean | null {
  return null;
}

export default function WorkSection({ onSelectProject }: WorkSectionProps) {
  const { scrollTo } = useSmoothScroll();
  const { theme, isDark } = useTheme();
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  );
  const isDesktopViewport = useSyncExternalStore(
    subscribeDesktopViewport,
    getDesktopViewportSnapshot,
    getDesktopViewportServerSnapshot
  );

  const sectionRef = useRef<HTMLElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const archGridRef = useRef<HTMLDivElement>(null);
  const blackoutRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const ringRigRef = useRef<HTMLDivElement>(null);
  const orbitTrackRef = useRef<SVGSVGElement>(null);
  const auraRef = useRef<HTMLDivElement>(null);
  const bottomHudRef = useRef<HTMLDivElement>(null);
  const desktopCardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const desktopTiltRefs = useRef<Array<HTMLDivElement | null>>([]);
  const desktopTriggerRef = useRef<ScrollTrigger | null>(null);
  const progressRef = useRef(0);
  const floatIndexRef = useRef(0);
  const pendingFilterResetRef = useRef(false);

  const [activeCategory, setActiveCategory] = useState<'All' | ProjectCategory>(
    'All'
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const [choreoPhase, setChoreoPhase] = useState<ChoreographyPhase>('blackout');
  const [chromeDimmed, setChromeDimmed] = useState(false);
  const [chromeHovered, setChromeHovered] = useState(false);
  const [cosmicBlackout, setCosmicBlackout] = useState(false);

  const filteredProjects = useMemo(
    () =>
      activeCategory === 'All'
        ? projects
        : projects.filter((p) => p.category === activeCategory),
    [activeCategory]
  );

  const visibleProjectIds = useMemo(
    () => filteredProjects.map((p) => p.id),
    [filteredProjects]
  );

  const projectCount = filteredProjects.length;
  const safeActiveIndex = Math.min(activeIndex, Math.max(0, projectCount - 1));
  const activeProject = filteredProjects[safeActiveIndex] ?? filteredProjects[0];
  const activeProjectId = activeProject?.id ?? 'start-up';
  const activeAuraColor = PROJECT_STONE_COLOR[activeProjectId] ?? '#FF4D1C';
  const activeStone = STONE_BY_PROJECT[activeProjectId];

  // Deterministic masked character-rise entrance for "ENGINEERED SYSTEMS"
  useGSAP(
    () => {
      ensureGsapRegistered();
      const section = sectionRef.current;
      const headline = headlineRef.current;
      if (!section || !headline || reducedMotion) return;

      const split = SplitText.create(headline, {
        type: 'words,chars',
        mask: 'chars',
        aria: 'none',
      });

      gsap.from(split.chars as HTMLElement[], {
        yPercent: 108,
        duration: 0.62,
        stagger: 0.018,
        ease: 'power4.out',
        scrollTrigger: {
          trigger: section,
          start: 'top 84%',
          once: true,
        },
      });

      return () => {
        split.revert();
      };
    },
    { dependencies: [reducedMotion], scope: sectionRef }
  );

  /**
   * Pure DOM 6-phase 3D orbital transform engine (zero React state mutations inside):
   * - Phase 1 (0.00 -> 0.07): Starry Night Blackout shift (#020305), hide arch grid, hide cards
   * - Phase 2 (0.07 -> 0.22): 6 3D Infinity Stones enter sequentially into tilted ring (cards hidden)
   * - Phase 3 (0.22 -> 0.32): Full 360deg stone circle spin + orbital trails (cards hidden)
   * - Phase 4 (0.32 -> 0.40): Stones combine -> radial shockwave burst -> 6 cards blast onto orbit into Card 01
   * - Phase 5 (0.40 -> 0.90): Zoomed 1-by-1 tilted 3D orbital project showcase synced with 6 orbiting stones
   * - Phase 6 (0.90 -> 1.00): Spin cards shut into Google Wallet stack, fade starry night back to active theme
   */
  const applyDesktopTransforms = useCallback(
    (
      p: number,
      overrideFloatIndex?: number
    ): {
      phase: ChoreographyPhase;
      nearestIdx: number;
      dimChrome: boolean;
      inBlackout: boolean;
    } => {
      const stage = stageRef.current;
      const rig = ringRigRef.current;
      const trackSvg = orbitTrackRef.current;
      const blackoutEl = blackoutRef.current;
      const archGrid = archGridRef.current;
      const aura = auraRef.current;
      const bottomHud = bottomHudRef.current;
      const n = filteredProjects.length;
      if (!stage || n === 0) {
        return {
          phase: 'blackout',
          nearestIdx: 0,
          dimChrome: false,
          inBlackout: false,
        };
      }

      const isStaticOverride = overrideFloatIndex !== undefined;
      const stageW = stage.clientWidth || 1280;
      const isPortrait = stageW < 768;
      const cardW = isPortrait
        ? Math.min(stageW * 0.88, 380)
        : Math.min(stageW * 0.56, 740);
      const ringRadiusX = isPortrait
        ? Math.max(stageW * 0.62, cardW * 0.72)
        : Math.min(stageW * 0.5, cardW * 0.95);

      // Blackout envelope: enters immediately on scroll into section (0.00 -> 0.07), lifts cleanly on exit (0.92 -> 1.00)
      const blackout = isStaticOverride
        ? 1
        : smoothstep(0.0, 0.068, p) * (1 - smoothstep(0.92, 0.995, p));

      // Phase 4b card emergence from radial shockwave (0.36 -> 0.40)
      const emergeT = isStaticOverride
        ? 1
        : easeOutCubic(clamp01((p - 0.36) / 0.04));
      const cardsVisible = isStaticOverride || p >= 0.36;

      // Phase 6 spin-shut restack into Google Wallet stack (0.90 -> 0.975)
      const collapseOut = isStaticOverride ? 0 : smoothstep(0.9, 0.972, p);
      const ringOpen = 1 - collapseOut;

      // Camera overview & exit lift
      const outroOverview = isStaticOverride
        ? 0
        : smoothstep(0.895, 0.935, p) * (1 - smoothstep(0.95, 0.985, p));
      const rigScale =
        lerp(0.86, 1.0, emergeT) * lerp(1, 0.85, outroOverview);
      const rigZ = (1 - emergeT) * -220 - outroOverview * 110;
      const rigRotateX = (1 - emergeT) * -10 - outroOverview * 11;
      const exitLiftY = isStaticOverride ? 0 : -smoothstep(0.96, 1.0, p) * 34;

      // Spin-shut angular momentum in Phase 6
      const outroSpinRad = isStaticOverride
        ? 0
        : smoothstep(0.9, 0.97, p) *
          (1 - smoothstep(0.965, 0.99, p)) *
          -(Math.PI * 0.62);

      // Phase 5 float index [0 .. n-1]
      const ringT = clamp01(
        (p - SHOWCASE_START) / (SHOWCASE_END - SHOWCASE_START)
      );
      const floatIdx = isStaticOverride
        ? overrideFloatIndex
        : stepFloatIndex(ringT, n);
      floatIndexRef.current = floatIdx;

      const phase: ChoreographyPhase = isStaticOverride
        ? 'showcase'
        : p < 0.07
          ? 'blackout'
          : p < 0.22
            ? 'arrive'
            : p < 0.32
              ? 'spin'
              : p < 0.4
                ? 'combine'
                : p < 0.9
                  ? 'showcase'
                  : 'restack';

      const dimChrome = !isStaticOverride && p >= 0.025 && p <= 0.92;
      const inBlackout = isStaticOverride || blackout > 0.32;
      const nearestIdx = Math.max(0, Math.min(n - 1, Math.round(floatIdx)));

      // Update starry blackout & architectural grid visibility
      if (blackoutEl) {
        gsap.set(blackoutEl, { opacity: blackout });
      }
      if (archGrid) {
        gsap.set(archGrid, { opacity: 0.45 * (1 - blackout) });
      }
      if (aura) {
        const auraEnv = isStaticOverride
          ? 0.95
          : blackout * lerp(0.52, 1.0, emergeT);
        gsap.set(aura, {
          opacity: auraEnv,
          scale: lerp(0.84, 1.06, emergeT * ringOpen),
        });
      }

      // Bottom HUD appears cleanly once cards materialize (Phase 4b -> Phase 5)
      if (bottomHud) {
        const hudAlpha = isStaticOverride
          ? 1
          : smoothstep(0.375, 0.408, p) * (1 - smoothstep(0.905, 0.955, p));
        gsap.set(bottomHud, { opacity: hudAlpha });
        bottomHud.style.pointerEvents = hudAlpha > 0.35 ? 'auto' : 'none';
      }

      // Apply camera rig transform
      if (rig) {
        gsap.set(rig, {
          scale: rigScale,
          z: rigZ,
          y: exitLiftY,
          rotateX: rigRotateX,
          force3D: true,
        });
      }

      // Sync visible 3D tilted elliptical orbital track with scroll angle
      if (trackSvg) {
        const orbitDeg =
          -(n > 1 ? (floatIdx / n) * 360 : 0) + (outroSpinRad * 180) / Math.PI;
        const trackAlpha = isStaticOverride
          ? 0.85
          : smoothstep(0.368, 0.405, p) * ringOpen * blackout;
        gsap.set(trackSvg, {
          rotateX: lerp(78, 72, emergeT * ringOpen),
          rotateZ: orbitDeg,
          scale: lerp(0.45, 1.0, emergeT) * lerp(0.76, 1.0, ringOpen),
          opacity: trackAlpha,
          force3D: true,
        });
      }

      // Position every project card along Blast-In -> Tilted 3D Orbital Ring -> Wallet Stack
      for (let i = 0; i < n; i++) {
        const el = desktopCardRefs.current[i];
        if (!el) continue;

        // Completely hidden during Phases 1-3 so ONLY starry sky & 3D stones own the screen
        if (!cardsVisible) {
          gsap.set(el, {
            x: 0,
            y: 26,
            z: -240,
            rotateX: 0,
            rotateY: 0,
            scale: 0.16,
            opacity: 0,
            zIndex: 1,
            force3D: true,
          });
          el.style.filter = '';
          el.style.pointerEvents = 'none';
          continue;
        }

        // Pose A (Phase 6 exit): Tight Google Wallet Stack
        const stackRank = n - 1 - i;
        const stackX = 0;
        const stackY = -stackRank * 22 + (n > 1 ? (n - 1) * 8 : 0);
        const stackZ = -stackRank * 40;
        const stackScale = Math.max(0.78, 1 - stackRank * 0.042);
        const stackRotateX = stackRank * 1.4;
        const stackRotateY = 0;
        const stackOpacity = Math.max(0.4, 1 - stackRank * 0.11);
        const stackZIndex = 45 - stackRank * 5;

        // Pose B (Phase 5): Tilted 3D Circular Orbit
        // Front card sits slightly lower (+28px desktop / +42px portrait) so its active 3D stone hovers clearly above its upper rim
        const frontY = isPortrait ? 42 : 28;
        let ringX = 0;
        let ringY = frontY;
        let ringZ = 0;
        let ringRotateX = 0;
        let ringRotateY = 0;
        let ringScale = 1;
        let ringOpacity = 1;
        let ringBlur = 0;
        let ringZIndex = 50;
        let isBackSilhouette = false;

        if (n > 1) {
          const delta = wrapRingDelta(i - floatIdx, n);
          const rawTheta = (delta / n) * Math.PI * 2 + outroSpinRad;
          const theta = wrapRadians(rawTheta);
          const sinT = Math.sin(theta);
          const cosT = Math.cos(theta);
          const depthNorm = (1 - cosT) * 0.5;

          if (n === 2) {
            const side = Math.sin(delta * Math.PI * 0.5);
            const absD = Math.min(1, Math.abs(delta));
            ringX = side * ringRadiusX * 0.9;
            ringY = lerp(frontY, -28, absD);
            ringZ = -absD * 240;
            ringRotateY = -side * (isPortrait ? 26 : 34);
            ringRotateX = absD * 5;
            ringScale = 1 - absD * 0.16;
            ringOpacity = lerp(1, 0.45, absD);
            ringZIndex = Math.round((1 - absD) * 50);
          } else {
            ringX = sinT * ringRadiusX;
            ringY = lerp(frontY, isPortrait ? -54 : -104, Math.pow(depthNorm, 0.92));
            ringZ = -depthNorm * (isPortrait ? 480 : 650);
            ringRotateY = -sinT * (isPortrait ? 26 : 35.8);
            ringRotateX = depthNorm * 8.5;
            ringScale = 1 - depthNorm * (isPortrait ? 0.34 : 0.42);

            if (depthNorm <= 0.36) {
              ringOpacity = lerp(1, 0.45, depthNorm / 0.36);
            } else {
              ringOpacity = lerp(
                0.45,
                0.14,
                smoothstep(0.36, 0.78, depthNorm)
              );
            }

            // Back-of-ring silhouettes get soft blur & pointer-events: none to eliminate ghost-text clutter
            const backBlurFactor = smoothstep(0.46, 0.76, depthNorm);
            ringBlur = backBlurFactor * 2.5;
            isBackSilhouette = depthNorm > 0.56;
            ringZIndex = Math.round((1 - depthNorm) * 50);
          }
        }

        // Phase 4b radial blast-out from center -> Phase 5 orbit -> Phase 6 stack
        const blastX = lerp(0, ringX, emergeT);
        const blastY = lerp(10, ringY, emergeT);
        const blastZ = lerp(-260, ringZ, emergeT);
        const blastScale = lerp(0.18, ringScale, emergeT);
        const blastOpacity = ringOpacity * clamp01(emergeT * 1.25);

        const x = lerp(stackX, blastX, ringOpen);
        const y = lerp(stackY, blastY, ringOpen);
        const z = lerp(stackZ, blastZ, ringOpen);
        const rotateX = lerp(stackRotateX, ringRotateX * emergeT, ringOpen);
        const rotateY = lerp(stackRotateY, ringRotateY * emergeT, ringOpen);
        const scale = lerp(stackScale, blastScale, ringOpen);
        const opacity = lerp(stackOpacity, blastOpacity, ringOpen);
        const blurPx = ringOpen * emergeT * ringBlur;
        const zIndex = ringOpen < 0.32 ? stackZIndex : ringZIndex;

        gsap.set(el, {
          x,
          y,
          z,
          rotateX,
          rotateY,
          scale,
          opacity,
          zIndex,
          force3D: true,
        });

        el.style.filter = blurPx > 0.1 ? `blur(${blurPx.toFixed(2)}px)` : '';
        el.style.pointerEvents =
          emergeT < 0.75 || (ringOpen > 0.45 && isBackSilhouette)
            ? 'none'
            : 'auto';

        // Reset inner cursor tilt whenever card is not active focal center
        if (i !== nearestIdx || ringOpen < 0.7 || emergeT < 0.95) {
          const tiltEl = desktopTiltRefs.current[i];
          if (tiltEl) {
            gsap.to(tiltEl, {
              rotateX: 0,
              rotateY: 0,
              duration: 0.3,
              ease: 'power2.out',
              overwrite: 'auto',
            });
          }
        }
      }

      return { phase, nearestIdx, dimChrome, inBlackout };
    },
    [filteredProjects.length]
  );

  // Navigate to a specific project index on Desktop (scrolls ScrollTrigger smoothly into Phase 5)
  const navigateDesktopTo = useCallback(
    (targetIdx: number) => {
      const n = filteredProjects.length;
      if (n <= 1) return;
      const wrapped = ((targetIdx % n) + n) % n;

      if (reducedMotion || !desktopTriggerRef.current) {
        setActiveIndex(wrapped);
        setChoreoPhase('showcase');
        applyDesktopTransforms(0.55, wrapped);
        return;
      }

      const st = desktopTriggerRef.current;
      const ringFraction = n > 1 ? wrapped / (n - 1) : 0;
      const targetProgress =
        SHOWCASE_START + ringFraction * (SHOWCASE_END - SHOWCASE_START);
      const targetY = st.start + (st.end - st.start) * targetProgress;
      scrollTo(targetY, 0);
    },
    [filteredProjects.length, reducedMotion, applyDesktopTransforms, scrollTo]
  );

  // Unified Pinned 6-Phase ScrollTrigger Setup:
  // - Desktop (>=768px): Exact original timings (scrub: 0.75, +=560% for 6 projects)
  // - Mobile (<768px): Full parity pinned 6-phase cosmic sequence (snappier scrub: 0.45, +=360%)
  useEffect(() => {
    ensureGsapRegistered();
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return;

    desktopCardRefs.current.length = filteredProjects.length;
    desktopTiltRefs.current.length = filteredProjects.length;

    const mm = gsap.matchMedia();

    const setupPinnedOrbit = (scrollDistancePct: number, scrubVal: number) => {
      if (reducedMotion) {
        desktopTriggerRef.current = null;
        progressRef.current = 0.55;
        applyDesktopTransforms(0.55, 0);
        const onResize = () =>
          applyDesktopTransforms(0.55, floatIndexRef.current);
        window.addEventListener('resize', onResize, { passive: true });
        return () => {
          window.removeEventListener('resize', onResize);
        };
      }

      progressRef.current = 0;
      applyDesktopTransforms(0);

      const proxy = { p: 0 };

      const tween = gsap.to(proxy, {
        p: 1,
        ease: 'none',
        onUpdate: () => {
          progressRef.current = proxy.p;
          const { phase, nearestIdx, dimChrome, inBlackout } =
            applyDesktopTransforms(proxy.p);
          setChoreoPhase((prev) => (prev === phase ? prev : phase));
          setActiveIndex((prev) => (prev === nearestIdx ? prev : nearestIdx));
          setChromeDimmed((prev) => (prev === dimChrome ? prev : dimChrome));
          setCosmicBlackout((prev) =>
            prev === inBlackout ? prev : inBlackout
          );
        },
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: () => `+=${scrollDistancePct}%`,
          pin: true,
          scrub: scrubVal,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          refreshPriority: 4,
        },
      });

      desktopTriggerRef.current = tween.scrollTrigger ?? null;

      const refreshId = window.requestAnimationFrame(() => {
        ScrollTrigger.refresh();
        if (pendingFilterResetRef.current && desktopTriggerRef.current) {
          pendingFilterResetRef.current = false;
          const st = desktopTriggerRef.current;
          const landingP = SHOWCASE_START + 0.015;
          const targetY = st.start + (st.end - st.start) * landingP;
          scrollTo(targetY, 0);
        } else {
          applyDesktopTransforms(proxy.p);
        }
      });

      const ro = new ResizeObserver(() => {
        applyDesktopTransforms(progressRef.current);
      });
      ro.observe(stage);

      return () => {
        window.cancelAnimationFrame(refreshId);
        ro.disconnect();
        tween.scrollTrigger?.kill();
        tween.kill();
        desktopTriggerRef.current = null;
      };
    };

    const n = filteredProjects.length;
    const desktopDist =
      n >= 6 ? 560 : n > 1 ? Math.max(400, 260 + n * 52) : 280;
    const mobileDist =
      n >= 6 ? 360 : n > 1 ? Math.max(250, 170 + n * 32) : 200;

    mm.add('(min-width: 768px)', () => setupPinnedOrbit(desktopDist, 0.75));
    mm.add('(max-width: 767px)', () => setupPinnedOrbit(mobileDist, 0.45));

    return () => {
      mm.revert();
    };
  }, [
    activeCategory,
    filteredProjects.length,
    reducedMotion,
    applyDesktopTransforms,
    scrollTo,
  ]);

  // Category filter switch handler (resets cleanly to index 0)
  const handleCategoryChange = (nextCategory: 'All' | ProjectCategory) => {
    if (nextCategory === activeCategory) return;
    pendingFilterResetRef.current = true;
    setActiveIndex(0);
    setActiveCategory(nextCategory);
  };

  // Active card interactive 3D cursor tilt (isolated inner wrapper)
  const handleActiveCardMouseMove = (
    idx: number,
    e: React.MouseEvent<HTMLDivElement>
  ) => {
    if (reducedMotion || idx !== safeActiveIndex || choreoPhase !== 'showcase')
      return;
    const tiltEl = desktopTiltRefs.current[idx];
    if (!tiltEl) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;

    gsap.to(tiltEl, {
      rotateY: nx * 5.2,
      rotateX: -ny * 4.2,
      duration: 0.32,
      ease: 'power2.out',
      overwrite: 'auto',
    });
  };

  const handleActiveCardMouseLeave = (idx: number) => {
    const tiltEl = desktopTiltRefs.current[idx];
    if (!tiltEl) return;
    gsap.to(tiltEl, {
      rotateX: 0,
      rotateY: 0,
      duration: 0.48,
      ease: 'power3.out',
      overwrite: 'auto',
    });
  };

  const phaseLabel =
    choreoPhase === 'blackout'
      ? 'PHASE I · DEEP SPACE VOID'
      : choreoPhase === 'arrive'
        ? 'PHASE II · SIX STONES EMERGE'
        : choreoPhase === 'spin'
          ? 'PHASE III · 360° COSMIC ORBIT'
          : choreoPhase === 'combine'
            ? 'PHASE IV · CONVERGENCE'
            : choreoPhase === 'restack'
              ? 'PHASE VI · RESTACK & EXIT'
              : 'PHASE V · ORBITAL SHOWCASE';

  // Header dims gently to opacity 0.16 during starry cinema & orbit, restoring to 1.0 on hover/focus
  const headerOpacityClass =
    chromeDimmed && !chromeHovered ? 'opacity-[0.18] md:opacity-[0.16]' : 'opacity-100';

  const isCosmicSurface = cosmicBlackout || reducedMotion;
  const effectiveCardTheme: 'dark' | 'light' = isCosmicSurface ? 'dark' : theme;

  return (
    <section
      id="work"
      ref={sectionRef}
      data-theme-surface={effectiveCardTheme}
      style={isCosmicSurface ? COSMIC_DARK_TOKENS : undefined}
      className="relative h-[100svh] min-h-[600px] md:min-h-[690px] w-full scroll-mt-20 bg-[var(--surface)] text-[var(--ink)] border-t border-[var(--hairline)] overflow-x-clip transition-colors duration-500"
    >
      {/* Subtle base architectural grid (fades to 0 during pitch-black starry night takeover) */}
      <div
        ref={archGridRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 bg-arch-grid opacity-45 will-change-[opacity]"
      />

      {/* PHASE 1 PITCH-BLACK STARRY NIGHT BLACKOUT LAYER (Overrides even Light Mode cleanly) */}
      <div
        ref={blackoutRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] bg-[#020305] opacity-0 will-change-[opacity]"
      />

      {/* DYNAMIC PER-PROJECT COSMIC NEBULA SPOTLIGHT (Desktop & Mobile) */}
      <div
        ref={auraRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] flex items-center justify-center opacity-0 will-change-[opacity,transform]"
      >
        <div
          className="h-[540px] w-[min(90vw,980px)] rounded-full blur-[110px] transition-[background-color,opacity] duration-700 ease-out"
          style={{
            backgroundColor: activeAuraColor,
            opacity: 0.16,
          }}
        />
      </div>

      {/* UNIFIED THREE.JS WEBGL LAYER: 500 Desktop / 200 Mobile Stars + Nebula + 6 Infinity Stones + Trails + Shockwave */}
      {isDesktopViewport !== null ? (
        <OrbitalStonesCanvas
          mode={isDesktopViewport ? 'desktop' : 'mobile'}
          progressRef={progressRef}
          floatIndexRef={floatIndexRef}
          activeProjectId={activeProjectId}
          visibleProjectIds={visibleProjectIds}
          reducedMotion={reducedMotion}
          className="absolute inset-0 z-[2]"
        />
      ) : null}

      <div className="relative z-10 mx-auto flex h-full w-full max-w-[1440px] flex-col justify-between px-4 pt-18 pb-4 sm:px-10 md:pt-20 md:pb-6">
        {/* TOP CHROME: Deterministic Heading + Category Filter Pills (dims to 0.16, restores on hover) */}
        <div
          onMouseEnter={() => setChromeHovered(true)}
          onMouseLeave={() => setChromeHovered(false)}
          onFocus={() => setChromeHovered(true)}
          onBlur={() => setChromeHovered(false)}
          className={`flex flex-col gap-4 border-b border-[var(--hairline)] pb-3.5 transition-opacity duration-500 ease-out lg:flex-row lg:items-end lg:justify-between ${headerOpacityClass}`}
        >
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5 font-mono-tabular text-[11px] tracking-[0.18em] uppercase text-[var(--ink-muted)]">
              <span className="font-semibold text-[#FF4D1C]">04</span>
              <span>/</span>
              <span>ENGINEERED SYSTEMS</span>
              <span className="opacity-35">·</span>
              <span>
                {String(projectCount).padStart(2, '0')}{' '}
                {projectCount === 1 ? 'SYSTEM' : 'SYSTEMS'}
              </span>
              <span className="hidden md:inline opacity-35">·</span>
              <span
                className="hidden md:inline font-medium transition-colors duration-500"
                style={{ color: activeAuraColor }}
              >
                {phaseLabel}
              </span>
            </div>

            <h2
              ref={headlineRef}
              aria-label="Engineered Systems"
              className="font-display split-display text-[clamp(2.3rem,4.5vw,3.9rem)] uppercase leading-[0.92] text-[var(--ink)]"
            >
              ENGINEERED SYSTEMS
            </h2>
          </div>

          {/* Category Filter Pills (Desktop & Mobile) */}
          <div
            role="tablist"
            aria-label="Filter projects by category"
            className="flex flex-wrap items-center gap-1.5 sm:gap-2"
          >
            {CATEGORIES.map((category) => {
              const isSelected = activeCategory === category;
              return (
                <Magnet
                  key={category}
                  padding={14}
                  magnetStrength={5}
                  maxOffset={5}
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => handleCategoryChange(category)}
                    data-cursor="FILTER"
                    className={`rounded-full px-3 py-1.5 font-mono-tabular text-[10px] sm:text-[11px] tracking-[0.12em] uppercase transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#FF4D1C] text-[#F4F2EC]'
                        : 'border border-[var(--hairline)] bg-[var(--surface-card)]/90 text-[var(--ink-muted)] hover:border-[var(--hairline-strong)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {category}
                  </button>
                </Magnet>
              );
            })}
          </div>
        </div>

        {/* ====================================================================
            UNIFIED 3D ORBITAL STAGE (Desktop >=768px & Mobile <768px Parity)
           ==================================================================== */}
        <div
          ref={stageRef}
          className="relative flex flex-1 items-center justify-center w-full"
          style={{ perspective: '1600px' }}
        >
          {/* VISIBLE 3D ROTATING ELLIPTICAL ORBITAL TRACK (physically rotates with card orbit) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
            style={{ transformStyle: 'preserve-3d' }}
          >
            <svg
              ref={orbitTrackRef}
              viewBox="0 0 1000 1000"
              className="h-[min(86vw,1060px)] w-[min(86vw,1060px)] translate-y-14 will-change-transform opacity-0"
              style={{ transformStyle: 'preserve-3d' }}
            >
              <defs>
                <linearGradient
                  id="orbital-rim-glow"
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="100%"
                >
                  <stop
                    offset="0%"
                    stopColor={activeAuraColor}
                    stopOpacity="0.95"
                  />
                  <stop
                    offset="45%"
                    stopColor={activeAuraColor}
                    stopOpacity="0.22"
                  />
                  <stop
                    offset="100%"
                    stopColor={activeAuraColor}
                    stopOpacity="0"
                  />
                </linearGradient>
              </defs>

              <circle
                cx="500"
                cy="500"
                r="448"
                fill="none"
                stroke="#F4F2EC"
                strokeOpacity={0.14}
                strokeWidth="1.2"
              />
              <circle
                cx="500"
                cy="500"
                r="406"
                fill="none"
                stroke="#F4F2EC"
                strokeOpacity={0.09}
                strokeWidth="1"
                strokeDasharray="4 10"
              />
              <circle
                cx="500"
                cy="500"
                r="312"
                fill="none"
                stroke="#F4F2EC"
                strokeOpacity={0.05}
                strokeWidth="1"
              />

              <path
                d="M 240 866 A 448 448 0 0 0 760 866"
                fill="none"
                stroke="url(#orbital-rim-glow)"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              <path
                d="M 278 134 A 448 448 0 0 1 722 134"
                fill="none"
                stroke={activeAuraColor}
                strokeOpacity="0.28"
                strokeWidth="2"
                strokeLinecap="round"
              />

              {ORBIT_TICKS.map((t) => (
                <line
                  key={t.deg}
                  x1={t.x1}
                  y1={t.y1}
                  x2={t.x2}
                  y2={t.y2}
                  stroke={t.isMajor ? activeAuraColor : '#F4F2EC'}
                  strokeOpacity={t.isMajor ? 0.58 : 0.14}
                  strokeWidth={t.isMajor ? 1.8 : 1}
                />
              ))}
            </svg>
          </div>

          {/* 3D Orbital Camera Rig */}
          <div
            ref={ringRigRef}
            className="relative flex h-[min(56vh,460px)] w-full items-center justify-center will-change-transform"
            style={{ transformStyle: 'preserve-3d' }}
          >
            {filteredProjects.map((project, idx) => {
              const isActive = idx === safeActiveIndex;
              const delta = wrapRingDelta(idx - safeActiveIndex, projectCount);
              const isLeftPeek = delta < 0 && Math.abs(delta) <= 1.2;
              const isRightPeek = delta > 0 && Math.abs(delta) <= 1.2;
              const isPeek =
                (isLeftPeek || isRightPeek) && choreoPhase === 'showcase';
              const cardAura = PROJECT_STONE_COLOR[project.id] ?? '#FF4D1C';

              const cardCursor = isActive
                ? 'VIEW CASE ↗'
                : isLeftPeek
                  ? 'PREV ←'
                  : isRightPeek
                    ? 'NEXT →'
                    : undefined;

              const handleCardClick = () => {
                if (isActive || choreoPhase !== 'showcase') {
                  onSelectProject(project);
                } else {
                  navigateDesktopTo(idx);
                }
              };

              return (
                <div
                  key={project.id}
                  ref={(el) => {
                    desktopCardRefs.current[idx] = el;
                  }}
                  onMouseMove={(e) => handleActiveCardMouseMove(idx, e)}
                  onMouseLeave={() => handleActiveCardMouseLeave(idx)}
                  onClick={handleCardClick}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleCardClick();
                    }
                  }}
                  role="button"
                  tabIndex={
                    choreoPhase === 'showcase' && (isActive || isPeek) ? 0 : -1
                  }
                  aria-label={
                    isActive
                      ? `Open ${project.title} case study`
                      : `Focus ${project.title}`
                  }
                  data-cursor={cardCursor}
                  className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[88vw] max-w-[380px] h-[min(56svh,420px)] md:w-[min(56vw,740px)] md:max-w-none md:h-[min(52vh,432px)] opacity-0 pointer-events-none will-change-transform cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF4D1C]"
                  style={{ transformStyle: 'preserve-3d' }}
                >
                  {/* Inner 3D cursor-tilt wrapper (isolated from orbital ScrollTrigger transforms) */}
                  <div
                    ref={(el) => {
                      desktopTiltRefs.current[idx] = el;
                    }}
                    className="h-full w-full will-change-transform"
                    style={{ transformStyle: 'preserve-3d' }}
                  >
                    <SpotlightCard
                      theme={effectiveCardTheme}
                      spotlightColor={cardAura}
                      intensity={isActive ? 0.16 : 0.05}
                      borderGlow={isActive ? 0.9 : 0.24}
                      spotlightSize={400}
                      shape="circle"
                      className={`group flex h-full w-full flex-col justify-between overflow-hidden rounded-2xl transition-shadow duration-300 ${
                        effectiveCardTheme === 'dark'
                          ? 'shadow-[0_38px_84px_-22px_rgba(0,0,0,0.95)]'
                          : 'shadow-[0_28px_64px_-24px_rgba(14,16,21,0.24)]'
                      }`}
                    >
                      {/* Google Wallet / Editorial Pass Top Header Strip */}
                      <div className="flex items-center justify-between gap-3 border-b border-[var(--hairline)] bg-[var(--surface-elevated)]/92 px-5 py-3">
                        <div className="flex items-center gap-3 font-mono-tabular text-[11px] tracking-[0.16em] uppercase">
                          <span
                            className="inline-flex items-center gap-2 font-semibold"
                            style={{ color: cardAura }}
                          >
                            <span
                              className="h-1.5 w-1.5 rounded-full"
                              style={{ backgroundColor: cardAura }}
                            />
                            {project.index}
                          </span>
                          <span className="text-[var(--ink-muted)]">/</span>
                          <span className="font-semibold text-[var(--ink)]">
                            {project.title}
                          </span>
                          <span className="hidden lg:inline text-[var(--ink-muted)]">
                            · {project.category}
                          </span>
                        </div>

                        <div className="flex items-center gap-2.5 font-mono-tabular text-[10px] tracking-[0.14em] uppercase">
                          <span className="rounded-full border border-[var(--hairline)] bg-[var(--surface)] px-2.5 py-0.5 text-[var(--ink-secondary)]">
                            {statusLabel(project)}
                          </span>
                          <span className="text-[var(--ink-muted)]">
                            {project.year}
                          </span>
                        </div>
                      </div>

                      {/* Card Body: Portrait Stacked (<md) -> Editorial 12-Col Split (>=md) */}
                      <div className="flex flex-1 flex-col justify-between gap-3 px-4 py-3 md:grid md:grid-cols-12 md:items-center md:gap-5 md:px-6 md:py-4 lg:px-7 overflow-hidden">
                        {/* Left Details */}
                        <div className="order-2 md:order-1 md:col-span-6 flex md:h-full flex-col justify-between gap-2 md:gap-3">
                          <div className="space-y-1 md:space-y-2">
                            <h3 className="font-display text-2xl sm:text-3xl lg:text-[2.55rem] uppercase leading-[0.93] text-[var(--ink)] transition-colors group-hover:text-[#FF4D1C]">
                              {project.title}
                            </h3>
                            <p className="text-[11px] sm:text-xs lg:text-sm font-medium text-[var(--ink-muted)]">
                              {project.subtitle}
                            </p>
                            <p className="pt-0.5 md:pt-1 text-[11px] sm:text-xs lg:text-[13px] leading-relaxed text-[var(--ink-secondary)] line-clamp-2 md:line-clamp-3">
                              {project.summary}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
                            {project.stack.slice(0, 4).map((tech) => (
                              <span
                                key={tech}
                                className="rounded-md border border-[var(--hairline)] bg-[var(--chip-bg)] px-2 py-0.5 font-mono-tabular text-[9.5px] sm:text-[10px] text-[var(--ink-secondary)]"
                              >
                                {tech}
                              </span>
                            ))}
                          </div>
                        </div>

                        {/* Right Interactive Schematic Viewport */}
                        <div className="order-1 md:order-2 md:col-span-6 flex md:h-full flex-col justify-between gap-2 md:gap-3">
                          {project.image ? (
                            <div className="relative h-[126px] sm:h-[148px] md:h-auto md:aspect-[16/10] w-full overflow-hidden rounded-xl border border-[var(--hairline)] bg-[#0C0E13]">
                              <Image
                                src={project.image}
                                alt={`${project.title} architecture schematic`}
                                fill
                                sizes="(max-width: 768px) 84vw, (max-width: 1280px) 32vw, 380px"
                                className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.045]"
                              />
                              <div className="pointer-events-none absolute inset-0 flex items-end justify-between bg-gradient-to-t from-[#0A0B0E]/82 via-transparent to-transparent p-3 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                                <span className="inline-flex items-center gap-1.5 font-mono-tabular text-[10px] tracking-[0.14em] uppercase text-[#F4F2EC]">
                                  <Layers
                                    className="h-3 w-3"
                                    style={{ color: cardAura }}
                                    aria-hidden="true"
                                  />
                                  <span>Schematic Brief</span>
                                </span>
                                <span
                                  className="font-mono-tabular text-[10px] font-semibold tracking-[0.14em] uppercase"
                                  style={{ color: cardAura }}
                                >
                                  Inspect ↗
                                </span>
                              </div>
                            </div>
                          ) : null}

                          {project.metric ? (
                            <div className="hidden md:flex items-center justify-between rounded-lg border border-[var(--hairline-subtle)] bg-[var(--surface-elevated)]/65 px-3 py-2">
                              <span className="font-mono-tabular text-[10px] uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                                {project.metric.label}
                              </span>
                              <span
                                className="font-display text-xl leading-none"
                                style={{ color: cardAura }}
                              >
                                {project.metric.value}
                              </span>
                            </div>
                          ) : null}
                        </div>
                      </div>

                      {/* Card Footer Action Bar */}
                      <div className="flex items-center justify-between gap-3 border-t border-[var(--hairline)] bg-[var(--surface-elevated)]/50 px-6 py-3 lg:px-7">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectProject(project);
                          }}
                          data-cursor="VIEW CASE ↗"
                          className="inline-flex items-center gap-2 rounded-full bg-[var(--surface-invert)] px-4 py-1.5 font-mono-tabular text-[10px] font-semibold tracking-[0.14em] uppercase text-[var(--ink-invert)] transition-colors hover:bg-[#FF4D1C] hover:text-[#F4F2EC] cursor-pointer"
                        >
                          <span>Case Study</span>
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>

                        <div className="flex items-center gap-2">
                          {project.liveUrl ? (
                            <a
                              href={project.liveUrl}
                              target="_blank"
                              rel="noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              data-cursor="VISIT ↗"
                              className="inline-flex items-center gap-1.5 rounded-full bg-[#FF4D1C] px-3.5 py-1.5 font-mono-tabular text-[10px] font-medium tracking-[0.14em] uppercase text-[#F4F2EC] transition-opacity hover:opacity-90"
                            >
                              <span>Live</span>
                              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                            </a>
                          ) : null}

                          {project.githubUrl ? (
                            <a
                              href={project.githubUrl}
                              target="_blank"
                              rel="noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              data-cursor="VISIT ↗"
                              aria-label={`${project.title} GitHub repository`}
                              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hairline-strong)] bg-[var(--surface)] px-3.5 py-1.5 font-mono-tabular text-[10px] font-medium tracking-[0.14em] uppercase text-[var(--ink)] transition-colors hover:border-[#FF4D1C] hover:text-[#FF4D1C]"
                            >
                              <GitHubIcon className="h-3.5 w-3.5" />
                              <span>GitHub</span>
                              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                            </a>
                          ) : null}
                        </div>
                      </div>
                    </SpotlightCard>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* UNIFIED BOTTOM CONTROL HUD (Desktop & Mobile): 01 / 06 + Stone + Stepper + Prev/Next */}
        <div
          ref={bottomHudRef}
          className="flex items-center justify-between gap-3 border-t border-[var(--hairline)] pt-3 opacity-0 pointer-events-none will-change-[opacity]"
        >
          <div className="flex items-center gap-2 sm:gap-3 font-mono-tabular text-[10px] sm:text-[11px] tracking-[0.14em] uppercase min-w-0">
            <span
              className="font-semibold transition-colors duration-500"
              style={{ color: activeAuraColor }}
            >
              {String(safeActiveIndex + 1).padStart(2, '0')}
            </span>
            <span className="opacity-35">/</span>
            <span className="text-[var(--ink-muted)]">
              {String(projectCount).padStart(2, '0')}
            </span>
            <span className="opacity-25">·</span>
            <span className="truncate text-[var(--ink)] font-medium">
              {activeProject?.title}
            </span>
            {activeStone ? (
              <>
                <span className="hidden lg:inline opacity-25">·</span>
                <span
                  className="hidden lg:inline text-[10px] opacity-85 transition-colors duration-500"
                  style={{ color: activeAuraColor }}
                >
                  {activeStone.label}
                </span>
              </>
            ) : null}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {filteredProjects.map((p, idx) => {
              const isCurrent = idx === safeActiveIndex;
              return (
                <button
                  key={`step-${p.id}`}
                  type="button"
                  onClick={() => navigateDesktopTo(idx)}
                  aria-label={`Jump to ${p.title}`}
                  data-cursor={p.index}
                  className="h-1.5 rounded-full transition-all duration-300 cursor-pointer"
                  style={{
                    width: isCurrent ? '1.75rem' : '0.5rem',
                    backgroundColor: isCurrent
                      ? activeAuraColor
                      : isDark || isCosmicSurface
                        ? 'rgba(244,242,236,0.24)'
                        : 'rgba(14,16,21,0.22)',
                  }}
                />
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <Magnet padding={16} magnetStrength={4} maxOffset={5}>
              <button
                type="button"
                onClick={() => navigateDesktopTo(safeActiveIndex - 1)}
                disabled={projectCount <= 1}
                aria-label="Previous project"
                data-cursor="PREV"
                className="inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full border border-[var(--hairline-strong)] bg-[var(--surface-card)]/90 text-[var(--ink)] transition-colors hover:border-[#FF4D1C] hover:text-[#FF4D1C] disabled:opacity-30 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
              </button>
            </Magnet>
            <Magnet padding={16} magnetStrength={4} maxOffset={5}>
              <button
                type="button"
                onClick={() => navigateDesktopTo(safeActiveIndex + 1)}
                disabled={projectCount <= 1}
                aria-label="Next project"
                data-cursor="NEXT"
                className="inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full border border-[var(--hairline-strong)] bg-[var(--surface-card)]/90 text-[var(--ink)] transition-colors hover:border-[#FF4D1C] hover:text-[#FF4D1C] disabled:opacity-30 cursor-pointer"
              >
                <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
              </button>
            </Magnet>
          </div>
        </div>
      </div>
    </section>
  );
}

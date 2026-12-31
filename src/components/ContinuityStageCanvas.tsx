'use client';

/*
 * Panoramic 3D Continuity Stage for Section 05 / PRODUCT SURFACES (Stage 01: START-UP).
 * Loads & normalizes laptop.glb + smartphone.glb over a dark glass CAD pedestal with
 * rotating telemetry rings, connects them via 3 curved 3D transport conduits (WI-FI LAN,
 * BT RFCOMM, USB ADB), and drives a 3-phase ScrollTrigger choreography + cursor orbit.
 *
 * 3D Model Attributions:
 * - Laptop 3D model by senthil123 (CC-BY-4.0)
 * - Prototype of unnamed smartphone by plzok (CC-BY-4.0)
 */

import { useEffect, useRef, useState } from 'react';
import type * as ThreeNS from 'three';
import { ensureGsapRegistered, gsap } from '@/lib/gsap';

export type TransportTier = 'wifi' | 'bt' | 'usb';
type HudMode = TransportTier | 'sync';

interface TransportSpec {
  id: TransportTier;
  tierNum: string;
  label: string;
  hudDetail: string;
  arcLift: number;
  arcBowZ: number;
  activeSpeed: number;
  idleSpeed: number;
  igniteStart: number;
  igniteEnd: number;
}

const TRANSPORTS: TransportSpec[] = [
  {
    id: 'wifi',
    tierNum: 'TIER 01',
    label: 'WI-FI LAN',
    hudDetail: 'TIER 01: WI-FI LAN · AES-256-GCM',
    arcLift: 1.12,
    arcBowZ: 0.36,
    activeSpeed: 0.74,
    idleSpeed: 0.28,
    igniteStart: 0.3,
    igniteEnd: 0.42,
  },
  {
    id: 'bt',
    tierNum: 'TIER 02',
    label: 'BT RFCOMM',
    hudDetail: 'TIER 02: BT RFCOMM · PROXIMITY FALLBACK',
    arcLift: 0.58,
    arcBowZ: 0.72,
    activeSpeed: 0.58,
    idleSpeed: 0.22,
    igniteStart: 0.42,
    igniteEnd: 0.54,
  },
  {
    id: 'usb',
    tierNum: 'TIER 03',
    label: 'USB ADB',
    hudDetail: 'TIER 03: USB ADB · LOW-LATENCY TETHER',
    arcLift: -0.02,
    arcBowZ: 0.54,
    activeSpeed: 0.88,
    idleSpeed: 0.26,
    igniteStart: 0.54,
    igniteEnd: 0.65,
  },
];

interface ContinuityStageCanvasProps {
  theme: 'light' | 'dark';
  className?: string;
}

const clamp = (v: number, min: number, max: number) =>
  v < min ? min : v > max ? max : v;
const clamp01 = (v: number) => clamp(v, 0, 1);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

/** Procedural architectural dark desktop display texture with subtle top-pill Ember aura */
function createLaptopScreenTexture(
  THREE: typeof ThreeNS
): ThreeNS.CanvasTexture {
  const w = 512;
  const h = 320;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#090C14');
    bg.addColorStop(0.55, '#101727');
    bg.addColorStop(1, '#090C13');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const coolWash = ctx.createRadialGradient(
      w * 0.25,
      h * 0.72,
      10,
      w * 0.25,
      h * 0.72,
      w * 0.58
    );
    coolWash.addColorStop(0, 'rgba(110, 155, 255, 0.16)');
    coolWash.addColorStop(1, 'rgba(110, 155, 255, 0)');
    ctx.fillStyle = coolWash;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(244, 242, 236, 0.045)';
    ctx.lineWidth = 1;
    for (let x = 32; x < w; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 32; y < h; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const pillGlow = ctx.createRadialGradient(
      w * 0.5,
      26,
      4,
      w * 0.5,
      26,
      136
    );
    pillGlow.addColorStop(0, 'rgba(255, 77, 28, 0.48)');
    pillGlow.addColorStop(0.45, 'rgba(255, 77, 28, 0.14)');
    pillGlow.addColorStop(1, 'rgba(255, 77, 28, 0)');
    ctx.fillStyle = pillGlow;
    ctx.fillRect(0, 0, w, 148);

    const drawCard = (
      x: number,
      y: number,
      cw: number,
      ch: number,
      accent = false
    ) => {
      ctx.fillStyle = 'rgba(20, 25, 36, 0.88)';
      ctx.strokeStyle = accent
        ? 'rgba(255, 77, 28, 0.58)'
        : 'rgba(244, 242, 236, 0.12)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.roundRect(x, y, cw, ch, 8);
      ctx.fill();
      ctx.stroke();
    };

    drawCard(36, 84, 212, 134, false);
    drawCard(264, 84, 212, 62, true);
    drawCard(264, 158, 212, 60, false);

    ctx.fillStyle = 'rgba(244, 242, 236, 0.24)';
    ctx.fillRect(54, 106, 94, 6);
    ctx.fillStyle = 'rgba(244, 242, 236, 0.11)';
    ctx.fillRect(54, 122, 168, 4);
    ctx.fillRect(54, 134, 142, 4);
    ctx.fillRect(54, 146, 156, 4);

    ctx.fillStyle = '#FF4D1C';
    ctx.beginPath();
    ctx.arc(284, 115, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(244, 242, 236, 0.58)';
    ctx.fillRect(298, 112, 112, 5);

    ctx.fillStyle = 'rgba(14, 17, 25, 0.92)';
    ctx.strokeStyle = 'rgba(244, 242, 236, 0.14)';
    ctx.beginPath();
    ctx.roundRect(w * 0.5 - 92, h - 34, 184, 18, 9);
    ctx.fill();
    ctx.stroke();

    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i === 2 ? '#FF4D1C' : 'rgba(244, 242, 236, 0.28)';
      ctx.beginPath();
      ctx.roundRect(w * 0.5 - 66 + i * 28, h - 29, 18, 8, 4);
      ctx.fill();
    }

    ctx.strokeStyle = 'rgba(244, 242, 236, 0.14)';
    ctx.lineWidth = 2;
    ctx.strokeRect(2, 2, w - 4, h - 4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Procedural sleek smartphone screen display paired with laptop HUD */
function createPhoneScreenTexture(
  THREE: typeof ThreeNS
): ThreeNS.CanvasTexture {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#0C0F18');
    bg.addColorStop(0.5, '#121828');
    bg.addColorStop(1, '#090B12');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const glow = ctx.createRadialGradient(54, 128, 6, 54, 128, 125);
    glow.addColorStop(0, 'rgba(255, 77, 28, 0.48)');
    glow.addColorStop(0.5, 'rgba(255, 77, 28, 0.14)');
    glow.addColorStop(1, 'rgba(255, 77, 28, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#07090E';
    ctx.beginPath();
    ctx.roundRect(w * 0.5 - 38, 22, 76, 16, 8);
    ctx.fill();
    ctx.fillStyle = '#FF4D1C';
    ctx.beginPath();
    ctx.arc(w * 0.5 - 22, 30, 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(22, 27, 40, 0.92)';
    ctx.strokeStyle = 'rgba(255, 77, 28, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(24, 78, w - 48, 118, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FF4D1C';
    for (let i = 0; i < 4; i++) {
      const bh = 12 + i * 8;
      ctx.beginPath();
      ctx.roundRect(44 + i * 16, 138 - bh, 8, bh, 3);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(244, 242, 236, 0.68)';
    ctx.fillRect(122, 108, 86, 8);
    ctx.fillStyle = 'rgba(244, 242, 236, 0.28)';
    ctx.fillRect(122, 126, 62, 6);

    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 2; c++) {
        ctx.fillStyle = 'rgba(20, 24, 35, 0.9)';
        ctx.strokeStyle = 'rgba(244, 242, 236, 0.14)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(24 + c * 108, 222 + r * 92, 98, 76, 12);
        ctx.fill();
        ctx.stroke();
      }
    }

    ctx.fillStyle = 'rgba(244, 242, 236, 0.35)';
    ctx.beginPath();
    ctx.roundRect(w * 0.5 - 42, h - 26, 84, 5, 2.5);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Procedural soft radial Ember glow texture for packet sprites & pill aura */
function createGlowSpriteTexture(
  THREE: typeof ThreeNS,
  colorHex: string,
  size = 64
): ThreeNS.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const c = size / 2;
    const grad = ctx.createRadialGradient(c, c, 0, c, c, c);
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(0.24, colorHex);
    grad.addColorStop(0.58, `${colorHex}55`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** Build a precision circular CAD ring with optional dashed segments */
function createStageRingGeometry(
  THREE: typeof ThreeNS,
  radius: number,
  segments = 84,
  dashed = false
): ThreeNS.BufferGeometry {
  const pts: number[] = [];
  if (!dashed) {
    for (let i = 0; i < segments; i++) {
      const a0 = (i / segments) * Math.PI * 2;
      const a1 = ((i + 1) / segments) * Math.PI * 2;
      pts.push(
        Math.cos(a0) * radius,
        0,
        Math.sin(a0) * radius,
        Math.cos(a1) * radius,
        0,
        Math.sin(a1) * radius
      );
    }
  } else {
    const dashes = 32;
    const step = (Math.PI * 2) / dashes;
    for (let i = 0; i < dashes; i++) {
      const a0 = i * step;
      const a1 = a0 + step * 0.55;
      pts.push(
        Math.cos(a0) * radius,
        0,
        Math.sin(a0) * radius,
        Math.cos(a1) * radius,
        0,
        Math.sin(a1) * radius
      );
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  return geo;
}

/** Build crisp radial degree ticks & orthogonal grid lines on top of the obsidian pedestal */
function createPedestalGridGeometry(
  THREE: typeof ThreeNS,
  halfSpan = 2.05,
  divisions = 10
): ThreeNS.BufferGeometry {
  const pts: number[] = [];
  const step = (halfSpan * 2) / divisions;
  for (let i = 0; i <= divisions; i++) {
    const pos = -halfSpan + i * step;
    const chord = Math.sqrt(Math.max(0, halfSpan * halfSpan - pos * pos));
    if (chord > 0.05) {
      pts.push(-chord, 0, pos, chord, 0, pos);
      pts.push(pos, 0, -chord, pos, 0, chord);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  return geo;
}

/** Dispose all GPU resources inside a loaded GLTF scene */
function disposeObjectTree(root: ThreeNS.Object3D) {
  root.traverse((obj) => {
    const mesh = obj as ThreeNS.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      const mats = Array.isArray(mesh.material)
        ? mesh.material
        : [mesh.material];
      mats.forEach((m) => {
        const std = m as ThreeNS.MeshStandardMaterial;
        std.map?.dispose();
        std.normalMap?.dispose();
        std.roughnessMap?.dispose();
        std.metalnessMap?.dispose();
        std.emissiveMap?.dispose();
        std.aoMap?.dispose();
        m.dispose();
      });
    }
  });
}

export default function ContinuityStageCanvas({
  theme,
  className = '',
}: ContinuityStageCanvasProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);

  // null = scroll-driven choreography; TransportTier = user manually isolated a tier
  const [manualTier, setManualTier] = useState<TransportTier | null>(null);
  const [scrollHudMode, setScrollHudMode] = useState<HudMode>('wifi');
  const [isLoaded, setIsLoaded] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const manualTierRef = useRef<TransportTier | null>(null);
  const scrollProgressRef = useRef<number>(1);
  const themeRef = useRef(theme);
  const wakeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    manualTierRef.current = manualTier;
    wakeRef.current?.();
  }, [manualTier]);

  useEffect(() => {
    themeRef.current = theme;
    wakeRef.current?.();
  }, [theme]);

  // 3-Phase ScrollTrigger Choreography (unpinned, scrub: 0.65)
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return undefined;

    ensureGsapRegistered();
    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    if (reduced) {
      scrollProgressRef.current = 1;
      return undefined;
    }

    scrollProgressRef.current = 0;
    const proxy = { progress: 0 };
    let lastMode: HudMode | null = null;

    const syncHud = (p: number) => {
      const next: HudMode =
        p < 0.42 ? 'wifi' : p < 0.54 ? 'bt' : p < 0.65 ? 'usb' : 'sync';
      if (next !== lastMode) {
        lastMode = next;
        setScrollHudMode(next);
      }
    };

    const isMobileScroll = window.innerWidth < 768;
    const tween = gsap.to(proxy, {
      progress: 1,
      ease: 'none',
      scrollTrigger: {
        trigger: el,
        start: 'top 86%',
        end: 'bottom 34%',
        scrub: isMobileScroll ? 0.45 : 0.65,
        onUpdate: () => {
          scrollProgressRef.current = proxy.progress;
          syncHud(proxy.progress);
        },
      },
    });

    if (tween.scrollTrigger) {
      scrollProgressRef.current = tween.scrollTrigger.progress;
      syncHud(tween.scrollTrigger.progress);
    }

    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
    };
  }, []);

  // Vanilla Three.js + GLTFLoader Panoramic 3D Continuity Stage
  useEffect(() => {
    const host = canvasHostRef.current;
    const root = rootRef.current;
    if (!host || !root) return undefined;

    let cancelled = false;
    let rafId = 0;
    let isInView = false;
    let isTabVisible = typeof document !== 'undefined' ? !document.hidden : true;
    let cleanupScene: (() => void) | null = null;

    const init = async () => {
      const [THREE, { GLTFLoader }] = await Promise.all([
        import('three'),
        import('three/examples/jsm/loaders/GLTFLoader.js'),
      ]);
      if (cancelled || !host) return;

      const reducedQuery = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      );
      let prefersReduced = reducedQuery.matches;
      let isMobile = window.innerWidth < 768;

      const getDprCap = () => (isMobile ? 1.25 : 1.5);

      let renderer: ThreeNS.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: !isMobile,
          alpha: true,
          powerPreference: 'high-performance',
        });
      } catch {
        return;
      }

      renderer.setPixelRatio(
        Math.min(window.devicePixelRatio || 1, getDprCap())
      );
      renderer.setClearColor(0x000000, 0);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.24;
      renderer.outputColorSpace = THREE.SRGBColorSpace;

      const canvas = renderer.domElement;
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.style.display = 'block';
      host.innerHTML = '';
      host.appendChild(canvas);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(
        33,
        Math.max(1, host.clientWidth) / Math.max(1, host.clientHeight),
        0.1,
        55
      );
      camera.position.set(0.18, 0.85, 5.7);
      camera.lookAt(0.18, -0.02, 0);

      // ===================================================================
      // ARCHITECTURAL STUDIO LIGHTING RIG
      // ===================================================================
      const ambientLight = new THREE.AmbientLight(0xdce6ff, 0.82);
      scene.add(ambientLight);

      const keyLight = new THREE.DirectionalLight(0xf6f8ff, 2.0);
      keyLight.position.set(4.0, 5.5, 5.6);
      scene.add(keyLight);

      const fillLight = new THREE.DirectionalLight(0xc2d8ff, 0.8);
      fillLight.position.set(-4.5, 2.2, 3.2);
      scene.add(fillLight);

      const coolRimLight = new THREE.PointLight(0xa4c8ff, 6.4, 20, 1.15);
      coolRimLight.position.set(-3.8, 2.6, -2.8);
      scene.add(coolRimLight);

      const rightRimLight = new THREE.PointLight(0xd6e6ff, 4.8, 16, 1.2);
      rightRimLight.position.set(3.9, 2.0, -1.9);
      scene.add(rightRimLight);

      const emberAccentLight = new THREE.PointLight(0xff4d1c, 4.6, 12, 1.25);
      emberAccentLight.position.set(0.15, 0.95, 0.85);
      scene.add(emberAccentLight);

      // ===================================================================
      // STAGE RIG + DARK GLASS CAD PEDESTAL & ROTATING TELEMETRY RINGS
      // ===================================================================
      const stageRig = new THREE.Group();
      scene.add(stageRig);

      const pedestalY = -0.88;
      const pedestalGeo = new THREE.CylinderGeometry(2.38, 2.5, 0.08, 64);
      const pedestalMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#0E121B'),
        metalness: 0.35,
        roughness: 0.18,
        clearcoat: 1.0,
        clearcoatRoughness: 0.14,
        transparent: true,
        opacity: 0.62,
      });
      const pedestalMesh = new THREE.Mesh(pedestalGeo, pedestalMat);
      pedestalMesh.position.set(0.15, pedestalY - 0.05, 0);
      stageRig.add(pedestalMesh);

      const pedestalGridGeo = createPedestalGridGeometry(THREE, 2.25, 10);
      const pedestalGridMat = new THREE.LineBasicMaterial({
        color: 0xf4f2ec,
        transparent: true,
        opacity: 0.075,
      });
      const pedestalGrid = new THREE.LineSegments(
        pedestalGridGeo,
        pedestalGridMat
      );
      pedestalGrid.position.set(0.15, pedestalY - 0.005, 0);
      stageRig.add(pedestalGrid);

      const outerRingGeo = createStageRingGeometry(THREE, 2.52, 88, true);
      const innerRingGeo = createStageRingGeometry(THREE, 1.85, 72, false);
      const outerRingMat = new THREE.LineBasicMaterial({
        color: 0xf4f2ec,
        transparent: true,
        opacity: 0.16,
      });
      const innerRingMat = new THREE.LineBasicMaterial({
        color: 0xff4d1c,
        transparent: true,
        opacity: 0.32,
      });
      const outerRing = new THREE.LineSegments(outerRingGeo, outerRingMat);
      outerRing.position.set(0.15, pedestalY + 0.005, 0);
      stageRig.add(outerRing);

      const innerRing = new THREE.LineSegments(innerRingGeo, innerRingMat);
      innerRing.position.set(0.15, pedestalY + 0.01, 0);
      stageRig.add(innerRing);

      const laptopGroup = new THREE.Group();
      const phoneGroup = new THREE.Group();
      stageRig.add(laptopGroup);
      stageRig.add(phoneGroup);

      const pillAnchor = new THREE.Object3D();
      pillAnchor.position.set(0, 0.56, -0.92);
      laptopGroup.add(pillAnchor);

      const phoneEmitterAnchor = new THREE.Object3D();
      phoneEmitterAnchor.position.set(-0.22, 0.36, 0.06);
      phoneGroup.add(phoneEmitterAnchor);

      const disposableGeos: ThreeNS.BufferGeometry[] = [
        pedestalGeo,
        pedestalGridGeo,
        outerRingGeo,
        innerRingGeo,
      ];
      const disposableMats: ThreeNS.Material[] = [
        pedestalMat,
        pedestalGridMat,
        outerRingMat,
        innerRingMat,
      ];
      const disposableTexs: ThreeNS.Texture[] = [];

      const laptopScreenTex = createLaptopScreenTexture(THREE);
      const phoneScreenTex = createPhoneScreenTexture(THREE);
      const emberGlowTex = createGlowSpriteTexture(THREE, '#FF4D1C', 64);
      disposableTexs.push(laptopScreenTex, phoneScreenTex, emberGlowTex);

      let pillMeshMat: ThreeNS.MeshStandardMaterial | null = null;
      let pillAuraSprite: ThreeNS.Sprite | null = null;
      let phoneStatusMat: ThreeNS.MeshStandardMaterial | null = null;

      // ===================================================================
      // 3 CURVED 3D TRANSPORT CONDUITS (WI-FI LAN / BT RFCOMM / USB ADB)
      // ===================================================================
      const CURVE_SEGMENTS = 50;
      interface ConduitVisual {
        spec: TransportSpec;
        curve: ThreeNS.QuadraticBezierCurve3;
        lineGeo: ThreeNS.BufferGeometry;
        lineMat: ThreeNS.LineBasicMaterial;
        line: ThreeNS.Line;
        glowGeo: ThreeNS.BufferGeometry;
        glowMat: ThreeNS.LineBasicMaterial;
        glowLine: ThreeNS.Line;
      }

      const conduits: ConduitVisual[] = TRANSPORTS.map((spec) => {
        const curve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(1.2, 0.35, 0.2),
          new THREE.Vector3(0.2, 0.95, 0.5),
          new THREE.Vector3(-0.8, 0.55, -0.7)
        );

        const lineGeo = new THREE.BufferGeometry();
        lineGeo.setAttribute(
          'position',
          new THREE.BufferAttribute(
            new Float32Array((CURVE_SEGMENTS + 1) * 3),
            3
          )
        );
        const lineMat = new THREE.LineBasicMaterial({
          color: 0xff4d1c,
          transparent: true,
          opacity: 0.9,
        });
        const line = new THREE.Line(lineGeo, lineMat);
        stageRig.add(line);

        const glowGeo = new THREE.BufferGeometry();
        glowGeo.setAttribute(
          'position',
          new THREE.BufferAttribute(
            new Float32Array((CURVE_SEGMENTS + 1) * 3),
            3
          )
        );
        const glowMat = new THREE.LineBasicMaterial({
          color: 0xff7547,
          transparent: true,
          opacity: 0.42,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const glowLine = new THREE.Line(glowGeo, glowMat);
        stageRig.add(glowLine);

        disposableGeos.push(lineGeo, glowGeo);
        disposableMats.push(lineMat, glowMat);

        return {
          spec,
          curve,
          lineGeo,
          lineMat,
          line,
          glowGeo,
          glowMat,
          glowLine,
        };
      });

      // ===================================================================
      // LIVE ENERGY PACKETS (INSTANCED MICRO-SPHERES + ADDITIVE GLOW POINTS)
      // ===================================================================
      const packetsPerTier = isMobile ? 6 : 13;
      const totalPackets = packetsPerTier * TRANSPORTS.length;

      interface PacketState {
        tierIdx: number;
        t: number;
        size: number;
        isWhite: boolean;
        speedJitter: number;
      }

      const packets: PacketState[] = [];
      for (let ti = 0; ti < TRANSPORTS.length; ti++) {
        for (let pi = 0; pi < packetsPerTier; pi++) {
          packets.push({
            tierIdx: ti,
            t: pi / packetsPerTier,
            size: pi % 3 === 0 ? 1.2 : 0.86,
            isWhite: pi % 3 === 0,
            speedJitter: 0.92 + ((pi * 37) % 17) * 0.01,
          });
        }
      }

      const packetSphereGeo = new THREE.SphereGeometry(0.029, 10, 10);
      const packetSphereMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.95,
      });
      const packetMesh = new THREE.InstancedMesh(
        packetSphereGeo,
        packetSphereMat,
        totalPackets
      );
      packetMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

      const emberColor = new THREE.Color('#FF4D1C');
      const brightEmberColor = new THREE.Color('#FF7A4A');
      const coolWhiteColor = new THREE.Color('#F2F6FF');
      const dimSlateColor = new THREE.Color('#9AA7C0');

      for (let i = 0; i < totalPackets; i++) {
        packetMesh.setColorAt(
          i,
          packets[i].isWhite ? coolWhiteColor : emberColor
        );
      }
      if (packetMesh.instanceColor) {
        packetMesh.instanceColor.needsUpdate = true;
      }
      stageRig.add(packetMesh);

      const haloPositions = new Float32Array(totalPackets * 3);
      const haloColors = new Float32Array(totalPackets * 3);
      const haloGeo = new THREE.BufferGeometry();
      haloGeo.setAttribute(
        'position',
        new THREE.BufferAttribute(haloPositions, 3)
      );
      haloGeo.setAttribute('color', new THREE.BufferAttribute(haloColors, 3));
      const haloMat = new THREE.PointsMaterial({
        size: isMobile ? 0.22 : 0.28,
        map: emberGlowTex,
        transparent: true,
        opacity: 0.9,
        vertexColors: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        sizeAttenuation: true,
      });
      const packetHalos = new THREE.Points(haloGeo, haloMat);
      stageRig.add(packetHalos);

      disposableGeos.push(packetSphereGeo, haloGeo);
      disposableMats.push(packetSphereMat, haloMat);

      // ===================================================================
      // LOAD & NORMALIZE LAPTOP.GLB + SMARTPHONE.GLB
      // ===================================================================
      const loader = new GLTFLoader();
      const loadedRoots: ThreeNS.Object3D[] = [];

      const loadLaptop = async () => {
        const gltf = await loader.loadAsync('/models/laptop.glb');
        if (cancelled) {
          disposeObjectTree(gltf.scene);
          return;
        }
        loadedRoots.push(gltf.scene);
        gltf.scene.updateMatrixWorld(true);

        let laptopMesh: ThreeNS.Mesh | null = null;
        gltf.scene.traverse((obj) => {
          if ((obj as ThreeNS.Mesh).isMesh) {
            if (obj.name === 'Laptop_Laptop1_0' || !laptopMesh) {
              laptopMesh = obj as ThreeNS.Mesh;
            }
          }
        });
        if (!laptopMesh) return;

        const srcMesh = laptopMesh as ThreeNS.Mesh;
        const srcMat = (
          Array.isArray(srcMesh.material)
            ? srcMesh.material[0]
            : srcMesh.material
        ) as ThreeNS.MeshStandardMaterial | undefined;

        const geo = srcMesh.geometry.clone();
        geo.applyMatrix4(srcMesh.matrixWorld);
        geo.center();
        // Raw laptop.glb faces -Z; rotate 180° around Y so display & keyboard face +Z
        geo.rotateY(Math.PI);
        geo.computeBoundingBox();

        const size = new THREE.Vector3();
        geo.boundingBox?.getSize(size);
        const normScale = 2.38 / Math.max(size.x, 0.0001);
        geo.scale(normScale, normScale, normScale);
        geo.center();
        geo.computeVertexNormals();

        const chassisMat = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#191D27'),
          metalness: 0.62,
          roughness: 0.3,
          clearcoat: 0.55,
          clearcoatRoughness: 0.2,
          reflectivity: 0.92,
          normalMap: srcMat?.normalMap ?? null,
          normalScale: new THREE.Vector2(0.65, 0.65),
        });
        const mesh = new THREE.Mesh(geo, chassisMat);
        laptopGroup.add(mesh);

        // Flush glowing dark display overlay locked onto tilted laptop lid
        const lidTiltX = -0.322;
        const screenGroup = new THREE.Group();
        screenGroup.position.set(0, 0.062, -0.778);
        screenGroup.rotation.x = lidTiltX;
        laptopGroup.add(screenGroup);

        const screenGeo = new THREE.PlaneGeometry(2.11, 1.34);
        const screenMat = new THREE.MeshStandardMaterial({
          map: laptopScreenTex,
          emissiveMap: laptopScreenTex,
          emissive: new THREE.Color('#BBD4FF'),
          emissiveIntensity: 0.76,
          roughness: 0.16,
          metalness: 0.12,
        });
        screenGroup.add(new THREE.Mesh(screenGeo, screenMat));

        // Bright Ember (#FF4D1C) Living Top-Edge Pill near top-center of display
        const pillGeo = new THREE.CapsuleGeometry(0.033, 0.36, 6, 12);
        pillGeo.rotateZ(Math.PI / 2);
        pillMeshMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color('#12151D'),
          emissive: new THREE.Color('#FF4D1C'),
          emissiveIntensity: 1.6,
          roughness: 0.2,
          metalness: 0.4,
        });
        const pillMesh = new THREE.Mesh(pillGeo, pillMeshMat);
        pillMesh.position.set(0, 0.58, 0.022);
        screenGroup.add(pillMesh);

        const pillDotGeo = new THREE.SphereGeometry(0.02, 10, 10);
        const pillDotMat = new THREE.MeshBasicMaterial({ color: 0xff6b3d });
        const pillDot = new THREE.Mesh(pillDotGeo, pillDotMat);
        pillDot.position.set(-0.125, 0.58, 0.046);
        screenGroup.add(pillDot);

        const pillAuraMat = new THREE.SpriteMaterial({
          map: emberGlowTex,
          color: 0xff4d1c,
          transparent: true,
          opacity: 0.75,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        pillAuraSprite = new THREE.Sprite(pillAuraMat);
        pillAuraSprite.position.set(0, 0.58, 0.04);
        pillAuraSprite.scale.set(0.78, 0.34, 1);
        screenGroup.add(pillAuraSprite);

        pillAnchor.position.set(0, 0.58, 0.052);
        screenGroup.add(pillAnchor);

        disposableGeos.push(geo, screenGeo, pillGeo, pillDotGeo);
        disposableMats.push(
          chassisMat,
          screenMat,
          pillMeshMat,
          pillDotMat,
          pillAuraMat
        );
      };

      const loadSmartphone = async () => {
        const gltf = await loader.loadAsync('/models/smartphone.glb');
        if (cancelled) {
          disposeObjectTree(gltf.scene);
          return;
        }
        loadedRoots.push(gltf.scene);
        gltf.scene.updateMatrixWorld(true);

        let phoneMesh: ThreeNS.Mesh | null = null;
        gltf.scene.traverse((obj) => {
          if ((obj as ThreeNS.Mesh).isMesh) {
            if (obj.name === 'defaultMaterial' || !phoneMesh) {
              phoneMesh = obj as ThreeNS.Mesh;
            }
          }
        });
        if (!phoneMesh) return;

        const srcMesh = phoneMesh as ThreeNS.Mesh;
        const srcMat = (
          Array.isArray(srcMesh.material)
            ? srcMesh.material[0]
            : srcMesh.material
        ) as ThreeNS.MeshStandardMaterial | undefined;

        const geo = srcMesh.geometry.clone();
        geo.applyMatrix4(srcMesh.matrixWorld);
        // Un-rotate baked +24.77° yaw so the front display face points cleanly along +Z
        geo.rotateY((24.77 * Math.PI) / 180);
        geo.center();
        geo.computeBoundingBox();

        const size = new THREE.Vector3();
        geo.boundingBox?.getSize(size);
        const normScale = 1.38 / Math.max(size.y, 0.0001);
        geo.scale(normScale, normScale, normScale);
        geo.center();
        geo.computeVertexNormals();

        const phoneMat = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#1B202C'),
          roughness: 0.32,
          metalness: 0.45,
          clearcoat: 0.46,
          clearcoatRoughness: 0.22,
          normalMap: srcMat?.normalMap ?? null,
          normalScale: new THREE.Vector2(0.85, 0.85),
          emissiveMap: srcMat?.emissiveMap ?? null,
          emissive: new THREE.Color('#FF4D1C'),
          emissiveIntensity: srcMat?.emissiveMap ? 0.55 : 0.14,
        });

        const mesh = new THREE.Mesh(geo, phoneMat);
        // Slim Z profile after alignment so it reads as a sleek modern flagship
        mesh.scale.set(1, 1, 0.62);
        phoneGroup.add(mesh);

        // Crisp front OLED screen face aligned squarely on +Z facing camera/laptop
        const phoneScreenGeo = new THREE.PlaneGeometry(0.62, 1.2);
        const phoneScreenMat = new THREE.MeshStandardMaterial({
          map: phoneScreenTex,
          emissiveMap: phoneScreenTex,
          emissive: new THREE.Color('#D5E4FF'),
          emissiveIntensity: 0.72,
          roughness: 0.14,
          metalness: 0.15,
        });
        const phoneScreen = new THREE.Mesh(phoneScreenGeo, phoneScreenMat);
        phoneScreen.position.set(0, 0.015, 0.036);
        phoneGroup.add(phoneScreen);

        const beaconGeo = new THREE.SphereGeometry(0.023, 10, 10);
        phoneStatusMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color('#FF4D1C'),
          emissive: new THREE.Color('#FF4D1C'),
          emissiveIntensity: 2.0,
        });
        const beacon = new THREE.Mesh(beaconGeo, phoneStatusMat);
        beacon.position.set(-0.22, 0.37, 0.048);
        phoneGroup.add(beacon);

        phoneEmitterAnchor.position.set(-0.22, 0.37, 0.056);

        disposableGeos.push(geo, phoneScreenGeo, beaconGeo);
        disposableMats.push(phoneMat, phoneScreenMat, phoneStatusMat);
      };

      Promise.all([loadLaptop(), loadSmartphone()])
        .then(() => {
          if (!cancelled) {
            setIsLoaded(true);
            if (isInView) renderFrame(0.016);
          }
        })
        .catch(() => {});

      // ===================================================================
      // POINTER HOVER TILT + BOUNDED DRAG-INSPECT
      // ===================================================================
      const pointer = {
        hoverX: 0,
        hoverY: 0,
        smoothHoverX: 0,
        smoothHoverY: 0,
        dragging: false,
        lastClientX: 0,
        lastClientY: 0,
        dragYaw: 0,
        dragPitch: 0,
        targetDragYaw: 0,
        targetDragPitch: 0,
      };

      const onPointerEnter = () => wake();

      const onPointerMove = (e: PointerEvent) => {
        const rect = host.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;

        if (pointer.dragging) {
          const dx = e.clientX - pointer.lastClientX;
          const dy = e.clientY - pointer.lastClientY;
          pointer.lastClientX = e.clientX;
          pointer.lastClientY = e.clientY;
          pointer.targetDragYaw = clamp(
            pointer.targetDragYaw + dx * 0.0075,
            -0.68,
            0.68
          );
          pointer.targetDragPitch = clamp(
            pointer.targetDragPitch + dy * 0.005,
            -0.28,
            0.3
          );
          wake();
          return;
        }

        if (e.pointerType !== 'mouse' || isMobile) return;
        pointer.hoverX = clamp(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -1,
          1
        );
        pointer.hoverY = clamp(
          ((e.clientY - rect.top) / rect.height) * 2 - 1,
          -1,
          1
        );
        wake();
      };

      const onPointerDown = (e: PointerEvent) => {
        if ((e.target as HTMLElement)?.closest('[data-tier-chip]')) return;
        pointer.dragging = true;
        pointer.lastClientX = e.clientX;
        pointer.lastClientY = e.clientY;
        setIsDragging(true);
        try {
          host.setPointerCapture(e.pointerId);
        } catch {
          // Ignore capture errors
        }
        wake();
      };

      const endDrag = (e?: PointerEvent) => {
        if (!pointer.dragging) return;
        pointer.dragging = false;
        setIsDragging(false);
        if (e) {
          try {
            host.releasePointerCapture(e.pointerId);
          } catch {
            // Ignore release errors
          }
        }
      };

      const onPointerLeave = () => {
        pointer.hoverX = 0;
        pointer.hoverY = 0;
      };

      // ===================================================================
      // ZERO-GC PER-FRAME 3-PHASE CONTINUITY CHOREOGRAPHY
      // ===================================================================
      const tmpStart = new THREE.Vector3();
      const tmpEnd = new THREE.Vector3();
      const tmpMid = new THREE.Vector3();
      const tmpPt = new THREE.Vector3();
      const tmpMat = new THREE.Matrix4();
      const tmpScale = new THREE.Vector3();
      const tmpQuat = new THREE.Quaternion();
      const invStageMat = new THREE.Matrix4();

      let elapsed = 0;
      let pillPulse = 0;
      let lastTime = performance.now();

      const updateScene = (dt: number) => {
        if (!prefersReduced) {
          elapsed += dt;
        }

        const p = prefersReduced ? 1 : clamp01(scrollProgressRef.current);
        // Phase 1 [0.00 -> 0.30]: Devices glide in from split positions into 3/4 workstation pose
        const glide = prefersReduced ? 1 : smoothstep(0.0, 0.3, p);
        const pillIgnite = prefersReduced ? 1 : smoothstep(0.14, 0.34, p);
        const allSynced = prefersReduced || p >= 0.65;

        const floatA = prefersReduced ? 0 : Math.sin(elapsed * 1.45) * 0.03;
        const floatB = prefersReduced
          ? 0
          : Math.sin(elapsed * 1.65 + 1.4) * 0.038;

        // Wide panoramic workstation framing (desktop) + clean slightly diagonal pairing (portrait mobile)
        const isPortraitStage = host.clientWidth < 540 || camera.aspect < 1.05;
        const lapTargetX = isPortraitStage ? -0.68 : -0.88;
        const lapTargetY = isPortraitStage ? 0.14 : -0.02;
        const phoneTargetX = isPortraitStage ? 1.18 : 1.46;
        const phoneTargetY = isPortraitStage ? -0.14 : 0.04;

        laptopGroup.position.set(
          lerp(-2.35, lapTargetX, glide),
          lerp(-0.22, lapTargetY, glide) + floatA,
          lerp(-0.55, 0.06, glide)
        );
        laptopGroup.rotation.set(
          lerp(0.18, 0.09, glide),
          lerp(-0.62, isPortraitStage ? 0.24 : 0.3, glide),
          lerp(-0.08, -0.015, glide)
        );

        phoneGroup.position.set(
          lerp(2.6, phoneTargetX, glide),
          lerp(0.28, phoneTargetY, glide) + floatB,
          lerp(-0.48, 0.34, glide)
        );
        phoneGroup.rotation.set(
          lerp(-0.14, 0.04, glide),
          lerp(0.66, isPortraitStage ? -0.26 : -0.32, glide),
          lerp(0.12, 0.03, glide)
        );

        // Damped cursor orbit-tilt + gentle drag-inspect
        const hoverDecay = 1 - Math.exp(-dt * 6.5);
        pointer.smoothHoverX +=
          (pointer.hoverX - pointer.smoothHoverX) * hoverDecay;
        pointer.smoothHoverY +=
          (pointer.hoverY - pointer.smoothHoverY) * hoverDecay;

        if (!pointer.dragging) {
          const returnDecay = 1 - Math.exp(-dt * 3.2);
          pointer.targetDragYaw += (0 - pointer.targetDragYaw) * returnDecay;
          pointer.targetDragPitch +=
            (0 - pointer.targetDragPitch) * returnDecay;
        }
        const dragLerp = 1 - Math.exp(-dt * 11);
        pointer.dragYaw += (pointer.targetDragYaw - pointer.dragYaw) * dragLerp;
        pointer.dragPitch +=
          (pointer.targetDragPitch - pointer.dragPitch) * dragLerp;

        stageRig.rotation.y = pointer.smoothHoverX * 0.2 + pointer.dragYaw;
        stageRig.rotation.x = pointer.smoothHoverY * 0.1 + pointer.dragPitch;

        // Rotating CAD pedestal telemetry rings
        if (!prefersReduced) {
          outerRing.rotation.y = elapsed * 0.09;
          innerRing.rotation.y = -elapsed * 0.16;
        }

        stageRig.updateMatrixWorld(true);
        invStageMat.copy(stageRig.matrixWorld).invert();

        phoneEmitterAnchor.getWorldPosition(tmpStart).applyMatrix4(invStageMat);
        pillAnchor.getWorldPosition(tmpEnd).applyMatrix4(invStageMat);

        const manual = manualTierRef.current;

        // Determine per-conduit charge & highlight state
        const conduitCharges = conduits.map((c) => {
          if (prefersReduced || manual !== null) return 1;
          return smoothstep(c.spec.igniteStart, c.spec.igniteEnd, p);
        });

        const conduitHighlighted = conduits.map((c) => {
          if (manual !== null) return c.spec.id === manual;
          if (allSynced) return true;
          return p >= c.spec.igniteStart && p < c.spec.igniteEnd + 0.06;
        });

        for (let ci = 0; ci < conduits.length; ci++) {
          const c = conduits[ci];
          const charge = conduitCharges[ci];
          const highlighted = conduitHighlighted[ci];

          c.curve.v0.copy(tmpStart);
          c.curve.v2.copy(tmpEnd);

          tmpMid.copy(tmpStart).add(tmpEnd).multiplyScalar(0.5);
          tmpMid.y += c.spec.arcLift;
          tmpMid.z += c.spec.arcBowZ;
          c.curve.v1.copy(tmpMid);

          const posAttr = c.lineGeo.getAttribute(
            'position'
          ) as ThreeNS.BufferAttribute;
          const posArr = posAttr.array as Float32Array;
          const glowAttr = c.glowGeo.getAttribute(
            'position'
          ) as ThreeNS.BufferAttribute;
          const glowArr = glowAttr.array as Float32Array;

          for (let s = 0; s <= CURVE_SEGMENTS; s++) {
            const u = s / CURVE_SEGMENTS;
            c.curve.getPoint(u, tmpPt);
            const idx = s * 3;
            posArr[idx] = tmpPt.x;
            posArr[idx + 1] = tmpPt.y;
            posArr[idx + 2] = tmpPt.z;

            glowArr[idx] = tmpPt.x;
            glowArr[idx + 1] = tmpPt.y + 0.012;
            glowArr[idx + 2] = tmpPt.z + 0.012;
          }
          posAttr.needsUpdate = true;
          glowAttr.needsUpdate = true;

          const drawCount = Math.max(
            0,
            Math.round((CURVE_SEGMENTS + 1) * charge)
          );
          c.lineGeo.setDrawRange(0, drawCount);
          c.glowGeo.setDrawRange(0, highlighted ? drawCount : 0);

          const targetOpacity = (highlighted ? 0.94 : 0.24) * charge;
          c.lineMat.opacity += (targetOpacity - c.lineMat.opacity) * 0.16;
          c.lineMat.color.lerp(highlighted ? emberColor : dimSlateColor, 0.16);

          const targetGlow = (highlighted ? 0.54 : 0) * charge;
          c.glowMat.opacity += (targetGlow - c.glowMat.opacity) * 0.16;
        }

        pillPulse = Math.max(0, pillPulse - dt * 3.4);

        const haloPosAttr = haloGeo.getAttribute(
          'position'
        ) as ThreeNS.BufferAttribute;
        const haloPosArr = haloPosAttr.array as Float32Array;
        const haloColAttr = haloGeo.getAttribute(
          'color'
        ) as ThreeNS.BufferAttribute;
        const haloColArr = haloColAttr.array as Float32Array;

        for (let i = 0; i < totalPackets; i++) {
          const pk = packets[i];
          const c = conduits[pk.tierIdx];
          const charge = conduitCharges[pk.tierIdx];
          const highlighted = conduitHighlighted[pk.tierIdx];

          if (!prefersReduced && charge > 0.05) {
            const speed =
              (highlighted ? c.spec.activeSpeed : c.spec.idleSpeed) *
              pk.speedJitter;
            const prevT = pk.t;
            pk.t = (pk.t + dt * speed) % 1;
            if (highlighted && pk.t < prevT && charge > 0.65) {
              pillPulse = Math.min(1, pillPulse + 0.42);
            }
          }

          c.curve.getPoint(pk.t, tmpPt);
          const edgeEnvelope = Math.sin(pk.t * Math.PI);
          const vis =
            charge * (highlighted ? 1.0 : 0.34) * clamp01(edgeEnvelope * 2.4);

          const radiusScale = pk.size * (highlighted ? 1.16 : 0.62) * vis;
          tmpScale.setScalar(Math.max(0.0001, radiusScale));
          tmpMat.compose(tmpPt, tmpQuat, tmpScale);
          packetMesh.setMatrixAt(i, tmpMat);

          const col = highlighted
            ? pk.isWhite
              ? coolWhiteColor
              : brightEmberColor
            : dimSlateColor;
          packetMesh.setColorAt(i, col);

          const hi = i * 3;
          haloPosArr[hi] = tmpPt.x;
          haloPosArr[hi + 1] = tmpPt.y;
          haloPosArr[hi + 2] = tmpPt.z;

          const haloGain = highlighted ? vis * 0.96 : vis * 0.24;
          haloColArr[hi] = col.r * haloGain;
          haloColArr[hi + 1] = col.g * haloGain;
          haloColArr[hi + 2] = col.b * haloGain;
        }

        packetMesh.instanceMatrix.needsUpdate = true;
        if (packetMesh.instanceColor) {
          packetMesh.instanceColor.needsUpdate = true;
        }
        haloPosAttr.needsUpdate = true;
        haloColAttr.needsUpdate = true;

        const maxCharge = Math.max(...conduitCharges);
        haloMat.opacity = 0.88 * maxCharge;

        // Laptop living Ember pill ignition + packet arrival pulse
        if (pillMeshMat) {
          pillMeshMat.emissiveIntensity =
            lerp(0.25, 1.55, pillIgnite) + pillPulse * 1.15;
        }
        if (pillAuraSprite) {
          const s = 1 + pillPulse * 0.25;
          pillAuraSprite.scale.set(0.78 * s, 0.34 * s, 1);
          pillAuraSprite.material.opacity =
            (0.58 + pillPulse * 0.35) * pillIgnite;
        }
        if (phoneStatusMat) {
          phoneStatusMat.emissiveIntensity =
            (1.6 + Math.sin(elapsed * 4.2) * 0.45) * pillIgnite;
        }

        emberAccentLight.intensity = 3.2 + pillIgnite * 1.4 + pillPulse * 1.8;
      };

      const renderFrame = (dt: number) => {
        updateScene(dt);
        renderer.render(scene, camera);
      };

      const tick = (now: number) => {
        if (cancelled || !isInView || !isTabVisible) {
          rafId = 0;
          return;
        }
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;
        renderFrame(dt);

        if (prefersReduced) {
          rafId = 0;
          return;
        }
        rafId = requestAnimationFrame(tick);
      };

      const startLoop = () => {
        if (cancelled || !isInView || !isTabVisible) return;
        if (prefersReduced) {
          renderFrame(0.016);
          return;
        }
        if (rafId !== 0) return;
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      };

      const stopLoop = () => {
        if (rafId !== 0) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      };

      const wake = () => {
        if (prefersReduced) {
          if (isInView && isTabVisible) renderFrame(0.016);
          return;
        }
        startLoop();
      };
      wakeRef.current = wake;

      const handleResize = () => {
        const w = Math.max(1, host.clientWidth);
        const h = Math.max(1, host.clientHeight);
        isMobile = window.innerWidth < 768;
        renderer.setPixelRatio(
          Math.min(window.devicePixelRatio || 1, getDprCap())
        );
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.position.z = w < 420 ? 7.6 : w < 560 ? 6.65 : w < 700 ? 6.15 : 5.45;
        camera.updateProjectionMatrix();
        if (isInView) renderFrame(0.016);
      };

      const ro = new ResizeObserver(handleResize);
      ro.observe(host);

      const io = new IntersectionObserver(
        (entries) => {
          const visible = entries.some((entry) => entry.isIntersecting);
          if (visible === isInView) return;
          isInView = visible;
          if (isInView) {
            renderFrame(0.016);
            startLoop();
          } else {
            stopLoop();
          }
        },
        { threshold: 0.02 }
      );
      io.observe(root);

      const onVisibilityChange = () => {
        isTabVisible = !document.hidden;
        if (isTabVisible && isInView) startLoop();
        else stopLoop();
      };

      const onReducedChange = (e: MediaQueryListEvent) => {
        prefersReduced = e.matches;
        if (prefersReduced) {
          stopLoop();
          if (isInView) renderFrame(0.016);
        } else {
          startLoop();
        }
      };

      host.addEventListener('pointerenter', onPointerEnter);
      host.addEventListener('pointermove', onPointerMove);
      host.addEventListener('pointerdown', onPointerDown);
      host.addEventListener('pointerup', endDrag);
      host.addEventListener('pointercancel', endDrag);
      host.addEventListener('pointerleave', onPointerLeave);
      document.addEventListener('visibilitychange', onVisibilityChange);
      reducedQuery.addEventListener('change', onReducedChange);

      handleResize();

      cleanupScene = () => {
        stopLoop();
        wakeRef.current = null;
        ro.disconnect();
        io.disconnect();
        host.removeEventListener('pointerenter', onPointerEnter);
        host.removeEventListener('pointermove', onPointerMove);
        host.removeEventListener('pointerdown', onPointerDown);
        host.removeEventListener('pointerup', endDrag);
        host.removeEventListener('pointercancel', endDrag);
        host.removeEventListener('pointerleave', onPointerLeave);
        document.removeEventListener('visibilitychange', onVisibilityChange);
        reducedQuery.removeEventListener('change', onReducedChange);

        loadedRoots.forEach((r) => disposeObjectTree(r));
        disposableGeos.forEach((g) => g.dispose());
        disposableMats.forEach((m) => m.dispose());
        disposableTexs.forEach((t) => t.dispose());
        packetMesh.dispose();
        renderer.dispose();
        if (canvas.parentNode === host) {
          host.removeChild(canvas);
        }
      };
    };

    init();

    return () => {
      cancelled = true;
      cleanupScene?.();
    };
  }, []);

  const resolvedHud: HudMode = manualTier ?? scrollHudMode;
  const hudStatusLine =
    resolvedHud === 'sync'
      ? 'ALL 03 TIERS SYNCHRONIZED · AES-256-GCM'
      : TRANSPORTS.find((t) => t.id === resolvedHud)?.hudDetail ??
        TRANSPORTS[0].hudDetail;

  return (
    <div
      ref={rootRef}
      className={`relative flex h-full w-full flex-col overflow-hidden bg-[#0A0C12] select-none ${className}`}
    >
      {/* Subtle architectural grid + atmospheric stage wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-35"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(244,242,236,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(244,242,236,0.06) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 68% 58% at 52% 46%, rgba(255, 77, 28, 0.14) 0%, rgba(120, 155, 255, 0.06) 44%, rgba(10, 12, 18, 0.88) 100%)',
        }}
      />

      {/* Top HUD Telemetry Strip */}
      <div className="pointer-events-none absolute inset-x-4 top-3.5 z-10 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 rounded-full border border-[#F4F2EC]/14 bg-[#0D1018]/84 px-3 py-1 font-mono-tabular text-[9.5px] tracking-[0.14em] uppercase text-[#CFD5E2] backdrop-blur-md">
          <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D1C] animate-pulse" />
          <span className="truncate">{hudStatusLine}</span>
        </span>

        <span className="hidden sm:inline-flex items-center rounded-full border border-[#F4F2EC]/10 bg-[#0D1018]/72 px-2.5 py-1 font-mono-tabular text-[9px] tracking-[0.14em] uppercase text-[#8A92A6] backdrop-blur-md">
          {isDragging ? 'ORBITING STAGE' : 'DRAG TO ORBIT'}
        </span>
      </div>

      {/* Live Panoramic WebGL Canvas Mount */}
      <div
        ref={canvasHostRef}
        data-cursor={isDragging ? 'ORBIT' : 'DRAG'}
        aria-label="Interactive panoramic 3D PC and Android continuity stage"
        className={`relative z-[2] flex-1 w-full touch-pan-y ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      />

      {!isLoaded && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[3] flex items-center justify-center bg-[#0A0C12]/70"
        >
          <span className="font-mono-tabular text-[10px] tracking-[0.18em] uppercase text-[#9AA0B0]">
            INITIALIZING 3D WORKSTATION…
          </span>
        </div>
      )}

      {/* Bottom Interactive Transport Selector & Live HUD Strip */}
      <div
        className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-t border-[#F4F2EC]/10 bg-[#0E1118]/92 px-3.5 py-2.5 backdrop-blur-md"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          role="tablist"
          aria-label="Continuity transport tiers"
          className="flex flex-wrap items-center gap-1.5"
        >
          {TRANSPORTS.map((tier) => {
            const isHighlighted =
              manualTier !== null
                ? manualTier === tier.id
                : scrollHudMode === 'sync' || scrollHudMode === tier.id;
            const isIsolated = manualTier === tier.id;

            return (
              <button
                key={tier.id}
                type="button"
                role="tab"
                data-tier-chip
                aria-selected={isHighlighted}
                onClick={(e) => {
                  e.stopPropagation();
                  setManualTier((prev) => (prev === tier.id ? null : tier.id));
                }}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono-tabular text-[10px] tracking-[0.12em] uppercase transition-all duration-200 cursor-pointer ${
                  isIsolated
                    ? 'border-[#FF4D1C] bg-[#FF4D1C] text-[#F4F2EC] shadow-[0_0_18px_-4px_rgba(255,77,28,0.8)]'
                    : isHighlighted
                      ? 'border-[#FF4D1C]/75 bg-[#FF4D1C]/18 text-[#F4F2EC] shadow-[0_0_14px_-4px_rgba(255,77,28,0.55)]'
                      : 'border-[#F4F2EC]/12 bg-[#141822]/85 text-[#9AA0B0] hover:border-[#F4F2EC]/28 hover:text-[#F4F2EC]'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full transition-colors ${
                    isIsolated
                      ? 'bg-[#F4F2EC]'
                      : isHighlighted
                        ? 'bg-[#FF4D1C]'
                        : 'bg-[#F4F2EC]/25'
                  }`}
                />
                <span>{tier.label}</span>
              </button>
            );
          })}

          {manualTier !== null && (
            <button
              type="button"
              data-tier-chip
              onClick={(e) => {
                e.stopPropagation();
                setManualTier(null);
              }}
              className="rounded-full border border-[#F4F2EC]/16 px-2.5 py-1 font-mono-tabular text-[9.5px] tracking-[0.12em] uppercase text-[#B8BDCB] hover:border-[#F4F2EC]/35 hover:text-[#F4F2EC] transition-colors cursor-pointer"
            >
              SYNC ALL
            </button>
          )}
        </div>

        <span className="hidden md:inline-block font-mono-tabular text-[9.5px] tracking-[0.14em] uppercase text-[#868FA4]">
          {manualTier !== null ? 'MANUAL ISOLATION' : 'SCROLL CHOREOGRAPHED'}
        </span>
      </div>
    </div>
  );
}

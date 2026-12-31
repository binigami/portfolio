'use client';

/*
 * Interactive 3D Continuity Stage for Section 05 / PRODUCT SURFACES (Card 01: START-UP).
 * Loads and normalizes laptop.glb + smartphone.glb, connects them with three live 3D
 * transport conduits (WI-FI LAN, BT RFCOMM, USB ADB), and binds ScrollTrigger + cursor
 * inertia / drag-inspect choreography.
 *
 * 3D Model Attributions:
 * - Laptop 3D model by senthil123 (CC-BY-4.0)
 * - Prototype of unnamed smartphone by plzok (CC-BY-4.0)
 */

import { useEffect, useRef, useState } from 'react';
import type * as ThreeNS from 'three';
import { ensureGsapRegistered, gsap } from '@/lib/gsap';

export type TransportTier = 'wifi' | 'bt' | 'usb';

interface TransportSpec {
  id: TransportTier;
  label: string;
  tag: string;
  /** Quadratic Bezier control-point vertical lift & Z bow */
  arcLift: number;
  arcBowZ: number;
  /** Packet speed multiplier when selected */
  activeSpeed: number;
  idleSpeed: number;
}

const TRANSPORTS: TransportSpec[] = [
  {
    id: 'wifi',
    label: 'WI-FI LAN',
    tag: 'PRIMARY',
    arcLift: 1.06,
    arcBowZ: 0.34,
    activeSpeed: 0.72,
    idleSpeed: 0.24,
  },
  {
    id: 'bt',
    label: 'BT RFCOMM',
    tag: 'FALLBACK',
    arcLift: 0.56,
    arcBowZ: 0.68,
    activeSpeed: 0.56,
    idleSpeed: 0.18,
  },
  {
    id: 'usb',
    label: 'USB ADB',
    tag: 'TETHERED',
    arcLift: -0.04,
    arcBowZ: 0.52,
    activeSpeed: 0.88,
    idleSpeed: 0.22,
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
    // Deep architectural obsidian panel gradient
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#090C14');
    bg.addColorStop(0.55, '#0F1524');
    bg.addColorStop(1, '#090C13');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle cool screen ambient wash
    const coolWash = ctx.createRadialGradient(
      w * 0.25,
      h * 0.72,
      10,
      w * 0.25,
      h * 0.72,
      w * 0.55
    );
    coolWash.addColorStop(0, 'rgba(110, 155, 255, 0.14)');
    coolWash.addColorStop(1, 'rgba(110, 155, 255, 0)');
    ctx.fillStyle = coolWash;
    ctx.fillRect(0, 0, w, h);

    // Subtle fine technical grid
    ctx.strokeStyle = 'rgba(244, 242, 236, 0.045)';
    ctx.lineWidth = 1;
    const step = 32;
    for (let x = step; x < w; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = step; y < h; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Soft Ember bloom behind the top-edge living pill
    const pillGlow = ctx.createRadialGradient(
      w * 0.5,
      26,
      4,
      w * 0.5,
      26,
      128
    );
    pillGlow.addColorStop(0, 'rgba(255, 77, 28, 0.42)');
    pillGlow.addColorStop(0.45, 'rgba(255, 77, 28, 0.12)');
    pillGlow.addColorStop(1, 'rgba(255, 77, 28, 0)');
    ctx.fillStyle = pillGlow;
    ctx.fillRect(0, 0, w, 140);

    // Crisp minimal desktop HUD cards
    const drawCard = (
      x: number,
      y: number,
      cw: number,
      ch: number,
      accent = false
    ) => {
      ctx.fillStyle = 'rgba(20, 25, 36, 0.85)';
      ctx.strokeStyle = accent
        ? 'rgba(255, 77, 28, 0.55)'
        : 'rgba(244, 242, 236, 0.11)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.roundRect(x, y, cw, ch, 8);
      ctx.fill();
      ctx.stroke();
    };

    drawCard(36, 84, 212, 134, false);
    drawCard(264, 84, 212, 62, true);
    drawCard(264, 158, 212, 60, false);

    // Minimalist horizontal telemetry bars inside cards
    ctx.fillStyle = 'rgba(244, 242, 236, 0.22)';
    ctx.fillRect(54, 106, 94, 6);
    ctx.fillStyle = 'rgba(244, 242, 236, 0.10)';
    ctx.fillRect(54, 122, 168, 4);
    ctx.fillRect(54, 134, 142, 4);
    ctx.fillRect(54, 146, 156, 4);

    // Ember active indicator inside right card
    ctx.fillStyle = '#FF4D1C';
    ctx.beginPath();
    ctx.arc(284, 115, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(244, 242, 236, 0.55)';
    ctx.fillRect(298, 112, 112, 5);

    // Subtle floating dock at bottom
    ctx.fillStyle = 'rgba(14, 17, 25, 0.9)';
    ctx.strokeStyle = 'rgba(244, 242, 236, 0.12)';
    ctx.beginPath();
    ctx.roundRect(w * 0.5 - 92, h - 34, 184, 18, 9);
    ctx.fill();
    ctx.stroke();

    for (let i = 0; i < 5; i++) {
      ctx.fillStyle =
        i === 2 ? '#FF4D1C' : 'rgba(244, 242, 236, 0.28)';
      ctx.beginPath();
      ctx.roundRect(w * 0.5 - 66 + i * 28, h - 29, 18, 8, 4);
      ctx.fill();
    }

    // Crisp outer display inner border
    ctx.strokeStyle = 'rgba(244, 242, 236, 0.12)';
    ctx.lineWidth = 2;
    ctx.strokeRect(2, 2, w - 4, h - 4);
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
    bg.addColorStop(0.5, '#111624');
    bg.addColorStop(1, '#090B12');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle Ember emitter glow near upper-left edge
    const glow = ctx.createRadialGradient(54, 128, 6, 54, 128, 120);
    glow.addColorStop(0, 'rgba(255, 77, 28, 0.44)');
    glow.addColorStop(0.5, 'rgba(255, 77, 28, 0.12)');
    glow.addColorStop(1, 'rgba(255, 77, 28, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Top status pill on phone
    ctx.fillStyle = '#07090E';
    ctx.beginPath();
    ctx.roundRect(w * 0.5 - 38, 22, 76, 16, 8);
    ctx.fill();
    ctx.fillStyle = '#FF4D1C';
    ctx.beginPath();
    ctx.arc(w * 0.5 - 22, 30, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Continuity companion module cards
    ctx.fillStyle = 'rgba(22, 27, 40, 0.9)';
    ctx.strokeStyle = 'rgba(255, 77, 28, 0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(24, 78, w - 48, 118, 14);
    ctx.fill();
    ctx.stroke();

    // Signal bars inside companion card
    ctx.fillStyle = '#FF4D1C';
    for (let i = 0; i < 4; i++) {
      const bh = 12 + i * 8;
      ctx.beginPath();
      ctx.roundRect(44 + i * 16, 138 - bh, 8, bh, 3);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(244, 242, 236, 0.65)';
    ctx.fillRect(122, 108, 86, 8);
    ctx.fillStyle = 'rgba(244, 242, 236, 0.25)';
    ctx.fillRect(122, 126, 62, 6);

    // Lower quick-actions tiles
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 2; c++) {
        ctx.fillStyle = 'rgba(20, 24, 35, 0.88)';
        ctx.strokeStyle = 'rgba(244, 242, 236, 0.12)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(24 + c * 108, 222 + r * 92, 98, 76, 12);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Bottom home indicator bar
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

/** Build subtle architectural floor ring geometry under the workstation */
function createStageRingGeometry(
  THREE: typeof ThreeNS,
  radius: number,
  segments = 72
): ThreeNS.BufferGeometry {
  const pts: number[] = [];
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
  const [activeTier, setActiveTier] = useState<TransportTier>('wifi');
  const [isLoaded, setIsLoaded] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const activeTierRef = useRef<TransportTier>('wifi');
  const scrollProgressRef = useRef<number>(1);
  const themeRef = useRef(theme);
  const wakeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    activeTierRef.current = activeTier;
    wakeRef.current?.();
  }, [activeTier]);

  useEffect(() => {
    themeRef.current = theme;
    wakeRef.current?.();
  }, [theme]);

  // Smooth GSAP ScrollTrigger (no pinning) driving split -> 3/4 workstation glide & conduit ignition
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

    const tween = gsap.to(proxy, {
      progress: 1,
      ease: 'none',
      scrollTrigger: {
        trigger: el,
        start: 'top 82%',
        end: 'center 48%',
        scrub: 0.6,
        onUpdate: () => {
          scrollProgressRef.current = proxy.progress;
        },
      },
    });

    // If card is already scrolled past or near center on mount, sync immediately
    if (tween.scrollTrigger) {
      scrollProgressRef.current = tween.scrollTrigger.progress;
    }

    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
    };
  }, []);

  // Vanilla Three.js + GLTFLoader 3D Continuity Stage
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

      const getDprCap = () => (isMobile ? 1.0 : 1.5);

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
      renderer.toneMappingExposure = 1.2;
      renderer.outputColorSpace = THREE.SRGBColorSpace;

      const canvas = renderer.domElement;
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.style.display = 'block';
      host.innerHTML = '';
      host.appendChild(canvas);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(
        34,
        Math.max(1, host.clientWidth) / Math.max(1, host.clientHeight),
        0.1,
        50
      );
      camera.position.set(0.12, 0.72, 6.2);
      camera.lookAt(0.12, 0.02, 0);

      // ===================================================================
      // ARCHITECTURAL STUDIO LIGHTING RIG
      // ===================================================================
      const ambientLight = new THREE.AmbientLight(0xdce6ff, 0.78);
      scene.add(ambientLight);

      const keyLight = new THREE.DirectionalLight(0xf6f8ff, 1.9);
      keyLight.position.set(3.8, 5.2, 5.4);
      scene.add(keyLight);

      const fillLight = new THREE.DirectionalLight(0xc2d8ff, 0.75);
      fillLight.position.set(-4.5, 2.2, 3.0);
      scene.add(fillLight);

      const coolRimLight = new THREE.PointLight(0xa4c8ff, 6.2, 18, 1.15);
      coolRimLight.position.set(-3.4, 2.4, -2.6);
      scene.add(coolRimLight);

      const rightRimLight = new THREE.PointLight(0xd6e6ff, 4.4, 15, 1.2);
      rightRimLight.position.set(3.6, 1.8, -1.8);
      scene.add(rightRimLight);

      const emberAccentLight = new THREE.PointLight(0xff4d1c, 4.2, 11, 1.25);
      emberAccentLight.position.set(0.15, 0.95, 0.75);
      scene.add(emberAccentLight);

      // ===================================================================
      // STAGE HIERARCHY (ORBIT RIG + DEVICES + CONDUITS)
      // ===================================================================
      const stageRig = new THREE.Group();
      scene.add(stageRig);

      // Subtle architectural CAD floor rings beneath devices
      const floorRingGeo1 = createStageRingGeometry(THREE, 2.25, 84);
      const floorRingGeo2 = createStageRingGeometry(THREE, 1.55, 64);
      const floorRingMat1 = new THREE.LineBasicMaterial({
        color: 0xf4f2ec,
        transparent: true,
        opacity: 0.08,
      });
      const floorRingMat2 = new THREE.LineBasicMaterial({
        color: 0xff4d1c,
        transparent: true,
        opacity: 0.18,
      });
      const floorRing1 = new THREE.LineSegments(floorRingGeo1, floorRingMat1);
      floorRing1.position.set(0.08, -0.92, -0.05);
      stageRig.add(floorRing1);

      const floorRing2 = new THREE.LineSegments(floorRingGeo2, floorRingMat2);
      floorRing2.position.set(0.08, -0.91, -0.05);
      stageRig.add(floorRing2);

      // Device parent groups (animated by ScrollTrigger progress)
      const laptopGroup = new THREE.Group();
      const phoneGroup = new THREE.Group();
      stageRig.add(laptopGroup);
      stageRig.add(phoneGroup);

      // Dynamic world-space anchors for exact 3D Bezier conduit attachment
      const pillAnchor = new THREE.Object3D();
      // Computed directly from normalized laptop.glb screen top-edge coordinates
      pillAnchor.position.set(0, 0.61, -0.92);
      laptopGroup.add(pillAnchor);

      const phoneEmitterAnchor = new THREE.Object3D();
      // Upper-left front edge of normalized smartphone (height 1.35, width ~0.71)
      phoneEmitterAnchor.position.set(-0.24, 0.36, 0.06);
      phoneGroup.add(phoneEmitterAnchor);

      // Track disposable procedural resources
      const disposableGeos: ThreeNS.BufferGeometry[] = [
        floorRingGeo1,
        floorRingGeo2,
      ];
      const disposableMats: ThreeNS.Material[] = [
        floorRingMat1,
        floorRingMat2,
      ];
      const disposableTexs: ThreeNS.Texture[] = [];

      // Screen & glow procedural textures
      const laptopScreenTex = createLaptopScreenTexture(THREE);
      const phoneScreenTex = createPhoneScreenTexture(THREE);
      const emberGlowTex = createGlowSpriteTexture(THREE, '#FF4D1C', 64);
      disposableTexs.push(laptopScreenTex, phoneScreenTex, emberGlowTex);

      // Ember top-edge pill glow pulse mesh ref
      let pillMeshMat: ThreeNS.MeshStandardMaterial | null = null;
      let pillAuraSprite: ThreeNS.Sprite | null = null;
      let phoneStatusMat: ThreeNS.MeshStandardMaterial | null = null;

      // ===================================================================
      // 3 CURVED 3D TRANSPORT CONDUITS (WI-FI LAN / BT RFCOMM / USB ADB)
      // ===================================================================
      const CURVE_SEGMENTS = 48;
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
          new THREE.Vector3(1.1, 0.35, 0.2),
          new THREE.Vector3(0.2, 0.9, 0.5),
          new THREE.Vector3(-0.7, 0.55, -0.7)
        );

        const positions = new Float32Array((CURVE_SEGMENTS + 1) * 3);
        const lineGeo = new THREE.BufferGeometry();
        lineGeo.setAttribute(
          'position',
          new THREE.BufferAttribute(positions, 3)
        );
        const lineMat = new THREE.LineBasicMaterial({
          color: spec.id === 'wifi' ? 0xff4d1c : 0xc8d3e8,
          transparent: true,
          opacity: spec.id === 'wifi' ? 0.92 : 0.22,
        });
        const line = new THREE.Line(lineGeo, lineMat);
        stageRig.add(line);

        const glowPositions = new Float32Array((CURVE_SEGMENTS + 1) * 3);
        const glowGeo = new THREE.BufferGeometry();
        glowGeo.setAttribute(
          'position',
          new THREE.BufferAttribute(glowPositions, 3)
        );
        const glowMat = new THREE.LineBasicMaterial({
          color: 0xff7547,
          transparent: true,
          opacity: 0.35,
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
      const packetsPerTier = isMobile ? 5 : 12;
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
            size: pi % 3 === 0 ? 1.18 : 0.85,
            isWhite: pi % 3 === 0,
            speedJitter: 0.92 + ((pi * 37) % 17) * 0.01,
          });
        }
      }

      const packetSphereGeo = new THREE.SphereGeometry(0.028, 10, 10);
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

      // Matching additive soft glow halo Points around packets
      const haloPositions = new Float32Array(totalPackets * 3);
      const haloColors = new Float32Array(totalPackets * 3);
      const haloGeo = new THREE.BufferGeometry();
      haloGeo.setAttribute(
        'position',
        new THREE.BufferAttribute(haloPositions, 3)
      );
      haloGeo.setAttribute(
        'color',
        new THREE.BufferAttribute(haloColors, 3)
      );
      const haloMat = new THREE.PointsMaterial({
        size: isMobile ? 0.2 : 0.26,
        map: emberGlowTex,
        transparent: true,
        opacity: 0.88,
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
        const normScale = 2.3 / Math.max(size.x, 0.0001);
        geo.scale(normScale, normScale, normScale);
        geo.center();
        geo.computeVertexNormals();

        // Sleek anodized dark-graphite chassis preserving built-in normal detail
        const chassisMat = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#191D27'),
          metalness: 0.62,
          roughness: 0.3,
          clearcoat: 0.52,
          clearcoatRoughness: 0.22,
          reflectivity: 0.9,
          normalMap: srcMat?.normalMap ?? null,
          normalScale: new THREE.Vector2(0.65, 0.65),
        });

        const mesh = new THREE.Mesh(geo, chassisMat);
        laptopGroup.add(mesh);

        // Crisp glowing dark display overlay locked flush onto the tilted screen plane
        // Screen tilt of laptop.glb lid is atan2(7.75, 23.20) = 0.322 rad
        const lidTiltX = -0.322;
        const screenGroup = new THREE.Group();
        screenGroup.position.set(0, 0.06, -0.752);
        screenGroup.rotation.x = lidTiltX;
        laptopGroup.add(screenGroup);

        const screenGeo = new THREE.PlaneGeometry(2.04, 1.3);
        const screenMat = new THREE.MeshStandardMaterial({
          map: laptopScreenTex,
          emissiveMap: laptopScreenTex,
          emissive: new THREE.Color('#BBD4FF'),
          emissiveIntensity: 0.72,
          roughness: 0.16,
          metalness: 0.12,
        });
        const screenPlane = new THREE.Mesh(screenGeo, screenMat);
        screenGroup.add(screenPlane);

        // Bright Ember (#FF4D1C) Living Top-Edge Pill near top-center of display
        const pillGeo = new THREE.CapsuleGeometry(0.032, 0.34, 6, 12);
        pillGeo.rotateZ(Math.PI / 2);
        pillMeshMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color('#12151D'),
          emissive: new THREE.Color('#FF4D1C'),
          emissiveIntensity: 1.55,
          roughness: 0.2,
          metalness: 0.4,
        });
        const pillMesh = new THREE.Mesh(pillGeo, pillMeshMat);
        pillMesh.position.set(0, 0.56, 0.022);
        screenGroup.add(pillMesh);

        // Subtle glowing Ember rim dot inside pill
        const pillDotGeo = new THREE.SphereGeometry(0.02, 10, 10);
        const pillDotMat = new THREE.MeshBasicMaterial({ color: 0xff6b3d });
        const pillDot = new THREE.Mesh(pillDotGeo, pillDotMat);
        pillDot.position.set(-0.12, 0.56, 0.045);
        screenGroup.add(pillDot);

        // Soft additive Ember halo behind top-edge pill
        const pillAuraMat = new THREE.SpriteMaterial({
          map: emberGlowTex,
          color: 0xff4d1c,
          transparent: true,
          opacity: 0.75,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        pillAuraSprite = new THREE.Sprite(pillAuraMat);
        pillAuraSprite.position.set(0, 0.56, 0.04);
        pillAuraSprite.scale.set(0.72, 0.32, 1);
        screenGroup.add(pillAuraSprite);

        // Sync world-space conduit landing anchor to exact top-edge pill center
        pillAnchor.position.set(0, 0.56, 0.05);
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
        // Raw smartphone.glb vertices have a baked ~24.77° yaw causing a thick AABB along Z;
        // un-rotate into clean local axes first, then subtly slim Z so it reads as a sleek modern flagship.
        geo.rotateY((24.77 * Math.PI) / 180);
        geo.center();
        geo.computeBoundingBox();

        const size = new THREE.Vector3();
        geo.boundingBox?.getSize(size);
        const normScale = 1.35 / Math.max(size.y, 0.0001);
        geo.scale(normScale, normScale, normScale);
        geo.center();
        geo.computeVertexNormals();

        // Darkened matte obsidian / anodized graphite preserving normalMap & emissiveMap
        const phoneMat = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#1B202C'),
          roughness: 0.32,
          metalness: 0.45,
          clearcoat: 0.42,
          clearcoatRoughness: 0.24,
          normalMap: srcMat?.normalMap ?? null,
          normalScale: new THREE.Vector2(0.85, 0.85),
          emissiveMap: srcMat?.emissiveMap ?? null,
          emissive: new THREE.Color('#FF4D1C'),
          emissiveIntensity: srcMat?.emissiveMap ? 0.55 : 0.12,
        });

        const mesh = new THREE.Mesh(geo, phoneMat);
        // Subtle sleek Z slimming after alignment (0.64x depth) for razor-modern flagship profile
        mesh.scale.set(1, 1, 0.64);
        phoneGroup.add(mesh);

        // Paired architectural OLED glass face on +Z so the smartphone visually mirrors the laptop HUD
        const phoneScreenGeo = new THREE.PlaneGeometry(0.61, 1.18);
        const phoneScreenMat = new THREE.MeshStandardMaterial({
          map: phoneScreenTex,
          emissiveMap: phoneScreenTex,
          emissive: new THREE.Color('#D5E4FF'),
          emissiveIntensity: 0.68,
          roughness: 0.14,
          metalness: 0.15,
        });
        const phoneScreen = new THREE.Mesh(phoneScreenGeo, phoneScreenMat);
        phoneScreen.position.set(0, 0.015, 0.036);
        phoneGroup.add(phoneScreen);

        // Tiny glowing Ember continuity beacon on upper-left phone bezel
        const beaconGeo = new THREE.SphereGeometry(0.022, 10, 10);
        phoneStatusMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color('#FF4D1C'),
          emissive: new THREE.Color('#FF4D1C'),
          emissiveIntensity: 2.0,
        });
        const beacon = new THREE.Mesh(beaconGeo, phoneStatusMat);
        beacon.position.set(-0.22, 0.36, 0.048);
        phoneGroup.add(beacon);

        phoneEmitterAnchor.position.set(-0.22, 0.36, 0.055);

        disposableGeos.push(geo, phoneScreenGeo, beaconGeo);
        disposableMats.push(phoneMat, phoneScreenMat, phoneStatusMat);
      };

      Promise.all([loadLaptop(), loadSmartphone()])
        .then(() => {
          if (!cancelled) {
            setIsLoaded(true);
            renderFrame(0.016);
          }
        })
        .catch(() => {
          // Graceful degradation if assets fail to load
        });

      // ===================================================================
      // POINTER HOVER TILT + GENTLE DRAG-INSPECT STATE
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

      const onPointerEnter = () => {
        wake();
      };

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
        const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
        pointer.hoverX = clamp(nx, -1, 1);
        pointer.hoverY = clamp(ny, -1, 1);
        wake();
      };

      const onPointerDown = (e: PointerEvent) => {
        // Ignore clicks on tier selector buttons
        if ((e.target as HTMLElement)?.closest('[data-tier-chip]')) return;
        pointer.dragging = true;
        pointer.lastClientX = e.clientX;
        pointer.lastClientY = e.clientY;
        setIsDragging(true);
        try {
          host.setPointerCapture(e.pointerId);
        } catch {
          // Ignore capture errors on synthetic events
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
      // ZERO-GC PER-FRAME ANIMATION & CONDUIT UPDATE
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
        const glide = smoothstep(0.0, 0.85, p);
        const conduitIgnite = prefersReduced ? 1 : smoothstep(0.32, 0.96, p);

        // Smooth gentle float once settled
        const floatA = prefersReduced ? 0 : Math.sin(elapsed * 1.45) * 0.032;
        const floatB = prefersReduced
          ? 0
          : Math.sin(elapsed * 1.65 + 1.4) * 0.04;

        // Laptop glides from split left into 3/4 workstation pose
        laptopGroup.position.set(
          lerp(-2.05, -0.78, glide),
          lerp(-0.24, -0.06, glide) + floatA,
          lerp(-0.5, 0.04, glide)
        );
        laptopGroup.rotation.set(
          lerp(0.18, 0.1, glide),
          lerp(-0.58, 0.34, glide),
          lerp(-0.08, -0.015, glide)
        );

        // Smartphone glides from split right into paired 3/4 workstation pose
        phoneGroup.position.set(
          lerp(2.35, 1.38, glide),
          lerp(0.28, 0.02, glide) + floatB,
          lerp(-0.42, 0.28, glide)
        );
        phoneGroup.rotation.set(
          lerp(-0.14, 0.05, glide),
          lerp(0.65, -0.36, glide),
          lerp(0.12, 0.035, glide)
        );

        // Damped cursor inertia + spring-back drag orbit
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

        stageRig.rotation.y =
          pointer.smoothHoverX * 0.22 + pointer.dragYaw;
        stageRig.rotation.x =
          pointer.smoothHoverY * 0.11 + pointer.dragPitch;

        // Subtle CAD floor ring drift
        floorRing1.rotation.y = elapsed * 0.08;
        floorRing2.rotation.y = -elapsed * 0.14;

        // Update transforms to extract exact live anchor positions in stageRig local space
        stageRig.updateMatrixWorld(true);
        invStageMat.copy(stageRig.matrixWorld).invert();

        phoneEmitterAnchor.getWorldPosition(tmpStart).applyMatrix4(invStageMat);
        pillAnchor.getWorldPosition(tmpEnd).applyMatrix4(invStageMat);

        const selectedTier = activeTierRef.current;

        // Update all 3 Bezier conduit curves
        for (let ci = 0; ci < conduits.length; ci++) {
          const c = conduits[ci];
          const isSelected = c.spec.id === selectedTier;

          c.curve.v0.copy(tmpStart);
          c.curve.v2.copy(tmpEnd);

          tmpMid
            .copy(tmpStart)
            .add(tmpEnd)
            .multiplyScalar(0.5);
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
            Math.round((CURVE_SEGMENTS + 1) * conduitIgnite)
          );
          c.lineGeo.setDrawRange(0, drawCount);
          c.glowGeo.setDrawRange(0, isSelected ? drawCount : 0);

          const targetOpacity = (isSelected ? 0.94 : 0.22) * conduitIgnite;
          c.lineMat.opacity += (targetOpacity - c.lineMat.opacity) * 0.16;
          c.lineMat.color.lerp(
            isSelected ? emberColor : dimSlateColor,
            0.16
          );

          const targetGlow = (isSelected ? 0.52 : 0) * conduitIgnite;
          c.glowMat.opacity += (targetGlow - c.glowMat.opacity) * 0.16;
        }

        // Decay pill arrival pulse
        pillPulse = Math.max(0, pillPulse - dt * 3.4);

        // Advance and place energy packets along the 3 curves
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
          const isSelected = c.spec.id === selectedTier;

          if (!prefersReduced) {
            const speed =
              (isSelected ? c.spec.activeSpeed : c.spec.idleSpeed) *
              pk.speedJitter;
            const prevT = pk.t;
            pk.t = (pk.t + dt * speed) % 1;
            if (isSelected && pk.t < prevT && conduitIgnite > 0.7) {
              pillPulse = Math.min(1, pillPulse + 0.45);
            }
          }

          c.curve.getPoint(pk.t, tmpPt);

          // Fade cleanly at emitter & pill endpoints
          const edgeEnvelope = Math.sin(pk.t * Math.PI);
          const vis =
            conduitIgnite *
            (isSelected ? 1.0 : 0.36) *
            clamp01(edgeEnvelope * 2.4);

          const radiusScale = pk.size * (isSelected ? 1.15 : 0.62) * vis;
          tmpScale.setScalar(Math.max(0.0001, radiusScale));
          tmpMat.compose(tmpPt, tmpQuat, tmpScale);
          packetMesh.setMatrixAt(i, tmpMat);

          const col = isSelected
            ? pk.isWhite
              ? coolWhiteColor
              : brightEmberColor
            : dimSlateColor;
          packetMesh.setColorAt(i, col);

          const hi = i * 3;
          haloPosArr[hi] = tmpPt.x;
          haloPosArr[hi + 1] = tmpPt.y;
          haloPosArr[hi + 2] = tmpPt.z;

          const haloGain = isSelected ? vis * 0.95 : vis * 0.25;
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
        haloMat.opacity = 0.85 * conduitIgnite;

        // Subtle pulse on the laptop's living top-edge pill + phone emitter beacon
        const pulseGlow = 1.45 + pillPulse * 1.15;
        if (pillMeshMat) {
          pillMeshMat.emissiveIntensity = pulseGlow;
        }
        if (pillAuraSprite) {
          const s = 1 + pillPulse * 0.25;
          pillAuraSprite.scale.set(0.74 * s, 0.34 * s, 1);
          pillAuraSprite.material.opacity =
            (0.55 + pillPulse * 0.35) * conduitIgnite;
        }
        if (phoneStatusMat) {
          phoneStatusMat.emissiveIntensity =
            1.6 + Math.sin(elapsed * 4.2) * 0.45;
        }

        emberAccentLight.intensity = 3.6 + pillPulse * 1.8;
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
        // Slightly widen distance on narrow mobile viewports so both devices frame cleanly
        camera.position.z = w < 420 ? 7.15 : 6.15;
        camera.updateProjectionMatrix();
        renderFrame(0.016);
      };

      const ro = new ResizeObserver(handleResize);
      ro.observe(host);

      const io = new IntersectionObserver(
        (entries) => {
          const visible = entries.some((entry) => entry.isIntersecting);
          if (visible === isInView) return;
          isInView = visible;
          if (isInView) {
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
          renderFrame(0.016);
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

  const activeSpec =
    TRANSPORTS.find((t) => t.id === activeTier) ?? TRANSPORTS[0];

  return (
    <div
      ref={rootRef}
      className={`relative flex h-full w-full flex-col overflow-hidden bg-[#0B0D13] select-none ${className}`}
    >
      {/* Subtle architectural stage grid + atmospheric glow */}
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
            'radial-gradient(ellipse 68% 54% at 52% 44%, rgba(255, 77, 28, 0.12) 0%, rgba(120, 155, 255, 0.06) 44%, rgba(11, 13, 19, 0.85) 100%)',
        }}
      />

      {/* Top HUD Telemetry Strip */}
      <div className="pointer-events-none absolute inset-x-3.5 top-3 z-10 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F4F2EC]/12 bg-[#0E1119]/80 px-2.5 py-1 font-mono-tabular text-[9px] tracking-[0.14em] uppercase text-[#C7CDD9] backdrop-blur-md">
          <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D1C] animate-pulse" />
          <span>{activeSpec.label}</span>
          <span className="opacity-35">·</span>
          <span className="text-[#FF4D1C]">{activeSpec.tag}</span>
        </span>

        <span className="hidden sm:inline-flex items-center rounded-full border border-[#F4F2EC]/10 bg-[#0E1119]/70 px-2.5 py-1 font-mono-tabular text-[9px] tracking-[0.14em] uppercase text-[#8A92A6] backdrop-blur-md">
          {isDragging ? 'ORBITING STAGE' : 'DRAG TO INSPECT'}
        </span>
      </div>

      {/* Live WebGL Canvas Mount */}
      <div
        ref={canvasHostRef}
        data-cursor={isDragging ? 'ORBIT' : 'DRAG'}
        aria-label="Interactive 3D PC and Android continuity stage"
        className={`relative z-[2] h-full w-full touch-pan-y ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      />

      {/* Lightweight loading shimmer while GLBs stream */}
      {!isLoaded && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[3] flex items-center justify-center bg-[#0B0D13]/65"
        >
          <span className="font-mono-tabular text-[10px] tracking-[0.18em] uppercase text-[#9AA0B0]">
            INITIALIZING 3D STAGE…
          </span>
        </div>
      )}

      {/* Bottom Interactive Transport Selector Bezel */}
      <div
        className="relative z-10 flex items-center justify-between gap-2 border-t border-[#F4F2EC]/10 bg-[#0E1118]/92 px-3 py-2 backdrop-blur-md"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          role="tablist"
          aria-label="Continuity transport tiers"
          className="flex flex-1 flex-wrap items-center gap-1.5"
        >
          {TRANSPORTS.map((tier) => {
            const selected = tier.id === activeTier;
            return (
              <button
                key={tier.id}
                type="button"
                role="tab"
                data-tier-chip
                aria-selected={selected}
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveTier(tier.id);
                }}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono-tabular text-[10px] tracking-[0.12em] uppercase transition-all duration-200 cursor-pointer ${
                  selected
                    ? 'border-[#FF4D1C]/80 bg-[#FF4D1C]/18 text-[#F4F2EC] shadow-[0_0_16px_-4px_rgba(255,77,28,0.65)]'
                    : 'border-[#F4F2EC]/12 bg-[#141822]/85 text-[#9AA0B0] hover:border-[#F4F2EC]/28 hover:text-[#F4F2EC]'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full transition-colors ${
                    selected ? 'bg-[#FF4D1C]' : 'bg-[#F4F2EC]/25'
                  }`}
                />
                <span>{tier.label}</span>
              </button>
            );
          })}
        </div>

        <span className="hidden xl:inline-block font-mono-tabular text-[9px] tracking-[0.14em] uppercase text-[#7E8598]">
          AES-256-GCM
        </span>
      </div>
    </div>
  );
}

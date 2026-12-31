'use client';

/*
 * Procedural 3D Exploded-View System Monolith for Section 03 / ARCHITECTURE.
 * Zero external models: 4 beveled translucent obsidian-glass slabs with procedural
 * PCB wafer textures, glowing perimeter edges, and 4 vertical fiber-optic data conduits.
 * Driven deterministically by a single progressRef [0..1] across 3 cinematic acts.
 */

import { useEffect, useRef, type RefObject } from 'react';
import type * as ThreeNS from 'three';

export interface ArchLayerSpec {
  id: string;
  index: string;
  code: string;
  name: string;
  subtitle: string;
  description: string;
  techs: string[];
  accentHex: string;
  rimHex: string;
  /** Scroll progress center in Act II [0.16..0.82] */
  scrollTarget: number;
}

export const ARCH_LAYERS: ArchLayerSpec[] = [
  {
    id: 'surface',
    index: '01',
    code: 'L01',
    name: 'SURFACE',
    subtitle: 'Native shells, HUDs & isolated web islands',
    description:
      'Hardware-accelerated desktop top-edge pills, native-minded Tauri & Kotlin shells, and static-first interfaces built for zero-latency everyday velocity.',
    techs: ['Next.js', 'Tauri', 'React', 'Kotlin'],
    accentHex: '#F4F2EC',
    rimHex: '#FF4D1C',
    scrollTarget: 0.24,
  },
  {
    id: 'transport',
    index: '02',
    code: 'L02',
    name: 'TRANSPORT',
    subtitle: 'Deterministic local-first failover & encryption',
    description:
      'Three-tier PC ↔ Android continuity across Wi-Fi LAN, Bluetooth RFCOMM, and USB ADB — secured end-to-end with AES-256-GCM and zero cloud coupling.',
    techs: ['Wi-Fi LAN', 'Bluetooth RFCOMM', 'USB ADB', 'AES-256-GCM'],
    accentHex: '#FF4D1C',
    rimHex: '#FF4D1C',
    scrollTarget: 0.41,
  },
  {
    id: 'local-ai-vision',
    index: '03',
    code: 'L03',
    name: 'LOCAL AI & VISION',
    subtitle: 'Fault-tolerant routing, recall & vision ensembles',
    description:
      'Multi-tier resilient LLM routing with local recall via SQLite FTS5, paired with real-time computer vision ensembles combining EfficientNetV2-S and MobileNetV2.',
    techs: [
      'Multi-LLM Router',
      'SQLite FTS5',
      'EfficientNetV2-S + MobileNetV2',
      'OpenCV',
    ],
    accentHex: '#38BDF8',
    rimHex: '#38BDF8',
    scrollTarget: 0.57,
  },
  {
    id: 'infrastructure',
    index: '04',
    code: 'L04',
    name: 'INFRASTRUCTURE',
    subtitle: 'Isolated Linux tiers, TLS edges & strict firewalling',
    description:
      'Self-hosted three-tier architecture on headless Ubuntu VMs orchestrated with Docker Compose, fronted by Nginx TLS termination and segmented by strict UFW rules.',
    techs: ['Headless Ubuntu VMs', 'Docker Compose', 'Nginx + TLS', 'UFW'],
    accentHex: '#A855F7',
    rimHex: '#A855F7',
    scrollTarget: 0.74,
  },
];

export interface ArchitectureStackCanvasProps {
  /** Single deterministic choreography progress [0..1] driven by desktop ScrollTrigger */
  progressRef: RefObject<number>;
  /** Currently focused layer index [0..3], or null in unified monolith / dive states */
  activeLayerIndex: number | null;
  /** Optional hovered layer index from the left ledger for instant desktop preview */
  hoveredLayerIndex: number | null;
  /** Parent section ref for full-stage magnetic cursor tracking */
  sectionRef: RefObject<HTMLElement | null>;
  /** Global theme ('light' | 'dark') */
  theme: 'light' | 'dark';
  /** Compact non-pinned interactive mode (mobile <768px or prefers-reduced-motion) */
  compactMode: boolean;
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

/** Create beveled rounded-square architectural wafer slab (~2.6 x 0.14 x 2.6) */
function createBeveledSlabGeometry(
  THREE: typeof ThreeNS,
  width = 2.52,
  depth = 2.52,
  thickness = 0.1,
  cornerRadius = 0.22
): ThreeNS.BufferGeometry {
  const hw = width * 0.5;
  const hd = depth * 0.5;
  const r = Math.min(cornerRadius, hw * 0.4, hd * 0.4);

  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hd);
  shape.lineTo(hw - r, -hd);
  shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
  shape.lineTo(hw, hd - r);
  shape.quadraticCurveTo(hw, hd, hw - r, hd);
  shape.lineTo(-hw + r, hd);
  shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
  shape.lineTo(-hw, -hd + r);
  shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 3,
    curveSegments: 8,
  });

  // Orient flat in XZ plane and center on origin
  geo.rotateX(-Math.PI / 2);
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

/** Generate bespoke 2D Canvas PCB circuit-trace & architectural wafer texture for each layer */
function createWaferTexture(
  THREE: typeof ThreeNS,
  layer: ArchLayerSpec,
  layerIdx: number
): ThreeNS.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Deep translucent obsidian wafer surface
    const bg = ctx.createRadialGradient(
      size * 0.5,
      size * 0.5,
      20,
      size * 0.5,
      size * 0.5,
      size * 0.65
    );
    bg.addColorStop(0, '#161B28');
    bg.addColorStop(0.62, '#0E121B');
    bg.addColorStop(1, '#090C12');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    // Subtle accent aura at wafer core
    const coreGlow = ctx.createRadialGradient(
      size * 0.5,
      size * 0.5,
      8,
      size * 0.5,
      size * 0.5,
      size * 0.34
    );
    coreGlow.addColorStop(0, `${layer.rimHex}38`);
    coreGlow.addColorStop(0.6, `${layer.accentHex}10`);
    coreGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = coreGlow;
    ctx.fillRect(0, 0, size, size);

    // Fine orthogonal CAD grid
    ctx.strokeStyle = 'rgba(244, 242, 236, 0.055)';
    ctx.lineWidth = 1;
    const step = 32;
    for (let i = step; i < size; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 20);
      ctx.lineTo(i, size - 20);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(20, i);
      ctx.lineTo(size - 20, i);
      ctx.stroke();
    }

    // Outer technical bezel frame
    ctx.strokeStyle = `${layer.rimHex}66`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(18, 18, size - 36, size - 36, 28);
    ctx.stroke();

    // Inner registration hairline
    ctx.strokeStyle = 'rgba(244, 242, 236, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(32, 32, size - 64, size - 64, 18);
    ctx.stroke();

    // Orthogonal PCB traces radiating from central silicon die to the 4 conduit nodes
    const drawTrace = (
      pts: Array<[number, number]>,
      color: string,
      width = 2
    ) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i][0], pts[i][1]);
      }
      ctx.stroke();

      // Solder via pads at ends
      const last = pts[pts.length - 1];
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(last[0], last[1], width * 1.9, 0, Math.PI * 2);
      ctx.fill();
    };

    const traceMain = `${layer.accentHex}CC`;
    const traceSub = 'rgba(244, 242, 236, 0.32)';
    const traceRim = `${layer.rimHex}DD`;

    // 4 Corner fiber-optic conduit alignment pads (matching world (±0.92, ±0.92))
    const nodePos = [
      [78, 78],
      [size - 78, 78],
      [78, size - 78],
      [size - 78, size - 78],
    ];

    nodePos.forEach(([nx, ny]) => {
      // Routing traces from center die to each corner conduit port
      const cx = size * 0.5;
      const cy = size * 0.5;
      const mx = nx < cx ? cx - 72 : cx + 72;
      const my = ny < cy ? cy - 72 : cy + 72;
      drawTrace(
        [
          [cx, cy],
          [mx, cy],
          [mx, my],
          [nx, ny],
        ],
        traceMain,
        2.2
      );
      drawTrace(
        [
          [cx, ny < cy ? cy - 28 : cy + 28],
          [nx < cx ? cx - 104 : cx + 104, ny < cy ? cy - 28 : cy + 28],
          [nx, ny],
        ],
        traceSub,
        1.4
      );

      // Machined conduit node collar ring
      ctx.strokeStyle = traceRim;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(nx, ny, 16, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#090C12';
      ctx.beginPath();
      ctx.arc(nx, ny, 9, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = layer.rimHex;
      ctx.beginPath();
      ctx.arc(nx, ny, 4, 0, Math.PI * 2);
      ctx.fill();
    });

    // Layer-specific central silicon architecture motif
    const cx = size * 0.5;
    const cy = size * 0.5;

    ctx.fillStyle = 'rgba(13, 17, 26, 0.94)';
    ctx.strokeStyle = layer.accentHex;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(cx - 76, cy - 76, 152, 152, 14);
    ctx.fill();
    ctx.stroke();

    if (layerIdx === 0) {
      // L01 SURFACE: Top-edge living pill + dual isolated UI islands
      ctx.fillStyle = '#FF4D1C';
      ctx.beginPath();
      ctx.roundRect(cx - 34, cy - 56, 68, 14, 7);
      ctx.fill();

      ctx.strokeStyle = 'rgba(244, 242, 236, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(cx - 56, cy - 26, 48, 72);
      ctx.strokeRect(cx + 8, cy - 26, 48, 32);
      ctx.strokeRect(cx + 8, cy + 14, 48, 32);
    } else if (layerIdx === 1) {
      // L02 TRANSPORT: 3 parallel encrypted bus channels + cipher core
      for (let b = -1; b <= 1; b++) {
        ctx.strokeStyle = b === 0 ? '#FF4D1C' : 'rgba(255, 77, 28, 0.55)';
        ctx.lineWidth = b === 0 ? 3.5 : 2;
        ctx.beginPath();
        ctx.moveTo(cx - 58, cy + b * 24);
        ctx.lineTo(cx + 58, cy + b * 24);
        ctx.stroke();
      }
      ctx.strokeStyle = '#F4F2EC';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 30, 0, Math.PI * 2);
      ctx.stroke();
    } else if (layerIdx === 2) {
      // L03 LOCAL AI & VISION: 4x4 neural tensor matrix
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          const px = cx - 42 + c * 28;
          const py = cy - 42 + r * 28;
          ctx.fillStyle =
            (r + c) % 3 === 0 ? '#38BDF8' : 'rgba(56, 189, 248, 0.25)';
          ctx.beginPath();
          ctx.roundRect(px - 8, py - 8, 16, 16, 3);
          ctx.fill();
        }
      }
    } else {
      // L04 INFRASTRUCTURE: 3 isolated horizontal tier bars + firewall ring
      for (let t = 0; t < 3; t++) {
        const ty = cy - 48 + t * 36;
        ctx.fillStyle = 'rgba(168, 85, 247, 0.22)';
        ctx.strokeStyle = '#A855F7';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(cx - 54, ty, 108, 24, 5);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Additional subtle bus lines along mid-edges
    for (let k = -2; k <= 2; k++) {
      const offset = k * 14;
      ctx.strokeStyle = 'rgba(244, 242, 236, 0.16)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(cx + offset, 36);
      ctx.lineTo(cx + offset, cy - 76);
      ctx.moveTo(cx + offset, cy + 76);
      ctx.lineTo(cx + offset, size - 36);
      ctx.moveTo(36, cy + offset);
      ctx.lineTo(cx - 76, cy + offset);
      ctx.moveTo(cx + 76, cy + offset);
      ctx.lineTo(size - 36, cy + offset);
      ctx.stroke();
    }

    // Corner CAD registration ticks
    const tick = (x: number, y: number, dx: number, dy: number) => {
      ctx.strokeStyle = layer.rimHex;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y + dy * 14);
      ctx.lineTo(x, y);
      ctx.lineTo(x + dx * 14, y);
      ctx.stroke();
    };
    tick(42, 42, 1, 1);
    tick(size - 42, 42, -1, 1);
    tick(42, size - 42, 1, -1);
    tick(size - 42, size - 42, -1, -1);

    // Crisp layer index & nomenclature stamps
    ctx.font = '700 22px ui-monospace, SFMono-Regular, monospace';
    ctx.fillStyle = layer.accentHex;
    ctx.fillText(layer.code, 46, size - 48);

    ctx.font = '600 13px ui-monospace, SFMono-Regular, monospace';
    ctx.fillStyle = 'rgba(244, 242, 236, 0.62)';
    ctx.fillText(layer.name, 102, size - 51);

    ctx.textAlign = 'right';
    ctx.fillStyle = layer.rimHex;
    ctx.fillText(`TIER ${layer.index}`, size - 46, 62);
    ctx.textAlign = 'left';
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** Procedural soft radial glow texture for fiber-optic data pulses */
function createPulseGlowTexture(
  THREE: typeof ThreeNS,
  size = 64
): ThreeNS.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const c = size / 2;
    const grad = ctx.createRadialGradient(c, c, 0, c, c, c);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.28, 'rgba(255, 77, 28, 0.92)');
    grad.addColorStop(0.62, 'rgba(255, 77, 28, 0.25)');
    grad.addColorStop(1, 'rgba(255, 77, 28, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export default function ArchitectureStackCanvas({
  progressRef,
  activeLayerIndex,
  hoveredLayerIndex,
  sectionRef,
  theme,
  compactMode,
  className = '',
}: ArchitectureStackCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const activeLayerRef = useRef<number | null>(activeLayerIndex);
  const hoveredLayerRef = useRef<number | null>(hoveredLayerIndex);
  const themeRef = useRef(theme);
  const compactRef = useRef(compactMode);
  const wakeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    activeLayerRef.current = activeLayerIndex;
    wakeRef.current?.();
  }, [activeLayerIndex]);

  useEffect(() => {
    hoveredLayerRef.current = hoveredLayerIndex;
    wakeRef.current?.();
  }, [hoveredLayerIndex]);

  useEffect(() => {
    themeRef.current = theme;
    wakeRef.current?.();
  }, [theme]);

  useEffect(() => {
    compactRef.current = compactMode;
    wakeRef.current?.();
  }, [compactMode]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    let cancelled = false;
    let rafId = 0;
    let isInView = false;
    let isTabVisible = typeof document !== 'undefined' ? !document.hidden : true;
    let cleanupResources: (() => void) | null = null;

    const init = async () => {
      const THREE = await import('three');
      if (cancelled || !container) return;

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
      renderer.toneMappingExposure = 1.22;
      renderer.outputColorSpace = THREE.SRGBColorSpace;

      const canvas = renderer.domElement;
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.style.display = 'block';
      container.innerHTML = '';
      container.appendChild(canvas);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(
        34,
        Math.max(1, container.clientWidth) /
          Math.max(1, container.clientHeight),
        0.1,
        60
      );
      camera.position.set(0, 2.35, 7.6);
      camera.lookAt(0, 0, 0);

      // ===================================================================
      // ARCHITECTURAL STUDIO & DYNAMIC LAYER-ACCENT LIGHTING RIG
      // ===================================================================
      const ambientLight = new THREE.AmbientLight(0xdce6ff, 0.72);
      scene.add(ambientLight);

      const keyLight = new THREE.DirectionalLight(0xf8faff, 1.85);
      keyLight.position.set(4.5, 6.2, 5.2);
      scene.add(keyLight);

      const coolRimLight = new THREE.PointLight(0x9dc2ff, 5.6, 22, 1.15);
      coolRimLight.position.set(-4.6, 3.0, -3.2);
      scene.add(coolRimLight);

      const activeAccentLight = new THREE.PointLight(0xff4d1c, 5.8, 14, 1.2);
      activeAccentLight.position.set(2.4, 0.4, 2.5);
      scene.add(activeAccentLight);

      const coreGlowLight = new THREE.PointLight(0xff4d1c, 3.2, 12, 1.3);
      coreGlowLight.position.set(0, 0, 0);
      scene.add(coreGlowLight);

      // ===================================================================
      // TRACK DISPOSABLE GPU RESOURCES
      // ===================================================================
      const disposableGeos: ThreeNS.BufferGeometry[] = [];
      const disposableMats: ThreeNS.Material[] = [];
      const disposableTexs: ThreeNS.Texture[] = [];

      // ===================================================================
      // STACK HIERARCHY: ROOT STAGE + 4 BEVELED GLASS WAFER SLABS
      // ===================================================================
      const stackRig = new THREE.Group();
      scene.add(stackRig);

      const sharedSlabGeo = createBeveledSlabGeometry(
        THREE,
        2.56,
        2.56,
        0.1,
        0.22
      );
      const sharedEdgeGeo = new THREE.EdgesGeometry(sharedSlabGeo, 26);
      const sharedWaferPlaneGeo = new THREE.PlaneGeometry(2.34, 2.34);
      sharedWaferPlaneGeo.rotateX(-Math.PI / 2);

      const collarGeo = new THREE.TorusGeometry(0.068, 0.014, 8, 18);
      collarGeo.rotateX(Math.PI / 2);

      disposableGeos.push(
        sharedSlabGeo,
        sharedEdgeGeo,
        sharedWaferPlaneGeo,
        collarGeo
      );

      const CONDUIT_CORNERS: Array<[number, number]> = [
        [-0.89, -0.89],
        [0.89, -0.89],
        [-0.89, 0.89],
        [0.89, 0.89],
      ];

      interface SlabVisual {
        group: ThreeNS.Group;
        bodyMat: ThreeNS.MeshPhysicalMaterial;
        edgeMat: ThreeNS.LineBasicMaterial;
        waferMat: ThreeNS.MeshStandardMaterial;
        collarMat: ThreeNS.MeshStandardMaterial;
        accentColor: ThreeNS.Color;
        rimColor: ThreeNS.Color;
        currentZ: number;
        currentScale: number;
      }

      const slabs: SlabVisual[] = ARCH_LAYERS.map((layer, idx) => {
        const group = new THREE.Group();
        const accentColor = new THREE.Color(layer.accentHex);
        const rimColor = new THREE.Color(layer.rimHex);

        // High-craft obsidian-glass physical slab
        const bodyMat = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#10141E'),
          emissive: rimColor.clone(),
          emissiveIntensity: 0.05,
          metalness: 0.35,
          roughness: 0.18,
          clearcoat: 1.0,
          clearcoatRoughness: 0.12,
          reflectivity: 0.95,
          transparent: true,
          opacity: 0.88,
          depthWrite: true,
        });
        const bodyMesh = new THREE.Mesh(sharedSlabGeo, bodyMat);
        group.add(bodyMesh);

        // Crisp glowing perimeter CAD edge lines
        const edgeMat = new THREE.LineBasicMaterial({
          color: rimColor.clone(),
          transparent: true,
          opacity: 0.65,
        });
        const edgeLines = new THREE.LineSegments(sharedEdgeGeo, edgeMat);
        edgeLines.scale.setScalar(1.003);
        group.add(edgeLines);

        // Procedural 2D Canvas PCB circuit-trace / schematic wafer top face
        const waferTex = createWaferTexture(THREE, layer, idx);
        const waferMat = new THREE.MeshStandardMaterial({
          map: waferTex,
          emissiveMap: waferTex,
          emissive: accentColor.clone(),
          emissiveIntensity: 0.42,
          roughness: 0.24,
          metalness: 0.22,
          transparent: true,
          opacity: 0.94,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        });
        const waferPlane = new THREE.Mesh(sharedWaferPlaneGeo, waferMat);
        waferPlane.position.y = 0.073;
        group.add(waferPlane);

        // 4 machined conduit alignment collars piercing the wafer corners
        const collarMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color('#23293A'),
          emissive: rimColor.clone(),
          emissiveIntensity: 0.55,
          metalness: 0.72,
          roughness: 0.22,
          transparent: true,
          opacity: 0.9,
        });
        CONDUIT_CORNERS.forEach(([cx, cz]) => {
          const collar = new THREE.Mesh(collarGeo, collarMat);
          collar.position.set(cx, 0.074, cz);
          group.add(collar);
        });

        stackRig.add(group);
        disposableMats.push(bodyMat, edgeMat, waferMat, collarMat);
        disposableTexs.push(waferTex);

        return {
          group,
          bodyMat,
          edgeMat,
          waferMat,
          collarMat,
          accentColor,
          rimColor,
          currentZ: 0,
          currentScale: 1,
        };
      });

      // ===================================================================
      // 4 VERTICAL FIBER-OPTIC DATA CONDUITS + ANIMATED ENERGY PULSES
      // ===================================================================
      const conduitCoreGeo = new THREE.CylinderGeometry(0.011, 0.011, 1, 8);
      const conduitHaloGeo = new THREE.CylinderGeometry(0.028, 0.028, 1, 8);
      const conduitCoreMat = new THREE.MeshBasicMaterial({
        color: 0xff6a3d,
        transparent: true,
        opacity: 0.55,
      });
      const conduitHaloMat = new THREE.MeshBasicMaterial({
        color: 0xff4d1c,
        transparent: true,
        opacity: 0.16,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      disposableGeos.push(conduitCoreGeo, conduitHaloGeo);
      disposableMats.push(conduitCoreMat, conduitHaloMat);

      const conduitBeams: Array<{
        core: ThreeNS.Mesh;
        halo: ThreeNS.Mesh;
        x: number;
        z: number;
      }> = CONDUIT_CORNERS.map(([cx, cz]) => {
        const core = new THREE.Mesh(conduitCoreGeo, conduitCoreMat);
        core.position.set(cx, 0, cz);
        stackRig.add(core);

        const halo = new THREE.Mesh(conduitHaloGeo, conduitHaloMat);
        halo.position.set(cx, 0, cz);
        stackRig.add(halo);

        return { core, halo, x: cx, z: cz };
      });

      // Animated rising & falling energy micro-pulses along all 4 vertical conduits
      const pulsesPerConduit = isMobile ? 3 : 6;
      const totalPulses = pulsesPerConduit * CONDUIT_CORNERS.length;

      interface FiberPulse {
        conduitIdx: number;
        t: number;
        dir: 1 | -1;
        speed: number;
        isAccent: boolean;
      }

      const pulses: FiberPulse[] = [];
      for (let ci = 0; ci < CONDUIT_CORNERS.length; ci++) {
        for (let pi = 0; pi < pulsesPerConduit; pi++) {
          pulses.push({
            conduitIdx: ci,
            t: pi / pulsesPerConduit,
            dir: (ci + pi) % 2 === 0 ? 1 : -1,
            speed: 0.28 + ((pi * 19 + ci * 7) % 11) * 0.022,
            isAccent: pi % 2 === 0,
          });
        }
      }

      const pulseMeshGeo = new THREE.CapsuleGeometry(0.02, 0.08, 4, 8);
      const pulseMeshMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.96,
      });
      const pulseInstanced = new THREE.InstancedMesh(
        pulseMeshGeo,
        pulseMeshMat,
        totalPulses
      );
      pulseInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      stackRig.add(pulseInstanced);

      const pulseGlowTex = createPulseGlowTexture(THREE, 64);
      const sparkPositions = new Float32Array(totalPulses * 3);
      const sparkColors = new Float32Array(totalPulses * 3);
      const sparkGeo = new THREE.BufferGeometry();
      sparkGeo.setAttribute(
        'position',
        new THREE.BufferAttribute(sparkPositions, 3)
      );
      sparkGeo.setAttribute(
        'color',
        new THREE.BufferAttribute(sparkColors, 3)
      );
      const sparkMat = new THREE.PointsMaterial({
        size: isMobile ? 0.24 : 0.3,
        map: pulseGlowTex,
        transparent: true,
        opacity: 0.9,
        vertexColors: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        sizeAttenuation: true,
      });
      const pulseSparks = new THREE.Points(sparkGeo, sparkMat);
      stackRig.add(pulseSparks);

      disposableGeos.push(pulseMeshGeo, sparkGeo);
      disposableMats.push(pulseMeshMat, sparkMat);
      disposableTexs.push(pulseGlowTex);

      // Subtle glowing core beacon revealed during Act III Core Dive
      const coreBeaconGeo = new THREE.OctahedronGeometry(0.22, 1);
      const coreBeaconMat = new THREE.MeshBasicMaterial({
        color: 0xff4d1c,
        wireframe: true,
        transparent: true,
        opacity: 0.25,
      });
      const coreBeacon = new THREE.Mesh(coreBeaconGeo, coreBeaconMat);
      stackRig.add(coreBeacon);
      disposableGeos.push(coreBeaconGeo);
      disposableMats.push(coreBeaconMat);

      // ===================================================================
      // POINTER MAGNETIC TILT STATE (±0.12 rad)
      // ===================================================================
      const pointer = {
        tx: 0,
        ty: 0,
        sx: 0,
        sy: 0,
      };

      const onPointerMove = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse' || isMobile || prefersReduced) return;
        const targetEl = sectionRef.current ?? container;
        const rect = targetEl.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
        if (Math.abs(nx) <= 1.05 && Math.abs(ny) <= 1.05) {
          pointer.tx = clamp(nx, -1, 1);
          pointer.ty = clamp(ny, -1, 1);
        } else {
          pointer.tx = 0;
          pointer.ty = 0;
        }
      };

      const onPointerLeave = () => {
        pointer.tx = 0;
        pointer.ty = 0;
      };

      // ===================================================================
      // ZERO-GC PER-FRAME 3-ACT DETERMINISTIC CHOREOGRAPHY
      // ===================================================================
      const emberCol = new THREE.Color('#FF4D1C');
      const whiteCol = new THREE.Color('#F4F2EC');
      const targetLightColor = new THREE.Color('#FF4D1C');
      const darkBodyColor = new THREE.Color('#0E121B');
      const lightBodyColor = new THREE.Color('#161C29');

      const tmpPos = new THREE.Vector3();
      const tmpScale = new THREE.Vector3();
      const tmpQuat = new THREE.Quaternion();
      const tmpMat = new THREE.Matrix4();

      let elapsed = 0;
      let lastTime = performance.now();

      const updateScene = (dt: number) => {
        if (!prefersReduced) {
          elapsed += dt;
        }

        const isStaticCompact = compactRef.current || prefersReduced;
        const isPortrait = camera.aspect < 1;
        const isDark = themeRef.current === 'dark';
        const p = isStaticCompact ? 0.5 : clamp01(progressRef.current);

        // Act I [0..0.16]: Tight monolith (gap 0.18)
        // Act II [0.16..0.82]: Exploded inspection (gap 0.92 desktop / 0.74 portrait, +38deg Y rotation)
        // Act III [0.82..1.00]: Core dive handoff to 04 / WORK
        const explodeT = isStaticCompact ? 1 : smoothstep(0.14, 0.28, p);
        const inspectSweepT = isStaticCompact
          ? 0.45
          : smoothstep(0.16, 0.82, p);
        const diveT = isStaticCompact ? 0 : smoothstep(0.82, 1.0, p);

        // Vertical slab gap: 0.18 -> exploded -> 0.34 in dive
        const baseExplodedGap = isPortrait ? 0.74 : 0.92;
        const gap = lerp(lerp(0.18, baseExplodedGap, explodeT), 0.34, diveT);

        // Determine currently focused slab (hover preview overrides scroll layer on desktop)
        const hoverIdx = hoveredLayerRef.current;
        let focusedIdx: number | null = activeLayerRef.current;
        if (hoverIdx !== null) {
          focusedIdx = hoverIdx;
        } else if (!isStaticCompact) {
          if (p < 0.16 || p > 0.84) {
            focusedIdx = null;
          }
        }

        // Smooth damped cursor magnetic tilt (±0.12 rad)
        const damp = 1 - Math.exp(-dt * 6.5);
        pointer.sx += (pointer.tx - pointer.sx) * damp;
        pointer.sy += (pointer.ty - pointer.sy) * damp;

        // Horizontal/vertical framing:
        // - Desktop (>=768px): right/center-right -> centered in Act III dive
        // - Portrait (<768px): centered in upper ~52% above bottom readout card -> dead-center in Act III dive
        const desktopOffsetX = container.clientWidth >= 1024 ? 1.32 : 0.88;
        const targetRigX = isPortrait ? 0 : lerp(desktopOffsetX, 0, diveT);
        const targetRigY = isPortrait
          ? lerp(0.92, 0.08, diveT)
          : lerp(-0.08, 0.04, diveT);
        stackRig.position.set(targetRigX, targetRigY, 0);
        stackRig.scale.setScalar(isPortrait ? 0.86 : 1.0);

        // Isometric 3/4 rotation + 38deg (+0.663 rad) Act II sweep + magnetic cursor tilt
        const idleSpin = prefersReduced ? 0 : Math.sin(elapsed * 0.45) * 0.06;
        const baseYaw = -0.62 + inspectSweepT * 0.663 + diveT * 0.42 + idleSpin;
        const basePitch = 0.08 + explodeT * 0.06 + diveT * 0.24;

        stackRig.rotation.y = baseYaw + pointer.sx * 0.12;
        stackRig.rotation.x = basePitch + pointer.sy * 0.12;
        stackRig.rotation.z = -pointer.sx * 0.025;

        // Camera pitch & Act III Core Dive zoom (pulls back cleanly for portrait aspect < 1)
        const portraitCamZ = clamp(
          8.4 / Math.max(0.46, camera.aspect * 1.15),
          8.4,
          11.4
        );
        const baseCamZ = isPortrait ? portraitCamZ : 7.35;
        const baseCamY = isPortrait
          ? lerp(2.75, 2.35, explodeT)
          : lerp(2.55, 2.05, explodeT);
        camera.position.set(
          0,
          lerp(baseCamY, 0.85, diveT),
          lerp(baseCamZ, isPortrait ? 5.2 : 4.1, diveT)
        );
        camera.lookAt(
          isPortrait ? 0 : lerp(0.18, 0, diveT),
          isPortrait ? lerp(0.1, 0, diveT) : lerp(-0.04, 0, diveT),
          0
        );

        // Subtle final fade at the tail of Act III into pitch-black #020305
        const finalVoidFade = 1 - smoothstep(0.93, 1.0, p);

        // Update each of the 4 beveled glass slabs
        const pullDamp = 1 - Math.exp(-dt * 9.0);
        let activeSlabY = 0;

        for (let i = 0; i < slabs.length; i++) {
          const slab = slabs[i];
          // Top-to-bottom ordering: L01 (+1.5*gap) down to L04 (-1.5*gap)
          const yPos = (1.5 - i) * gap;
          const isFocused = focusedIdx === i && diveT < 0.35;
          const hasFocus = focusedIdx !== null && diveT < 0.35;

          const targetZ = isFocused ? 0.28 : 0;
          const targetScale = isFocused ? 1.028 : 1.0;

          slab.currentZ += (targetZ - slab.currentZ) * pullDamp;
          slab.currentScale += (targetScale - slab.currentScale) * pullDamp;

          slab.group.position.set(0, yPos, slab.currentZ);
          slab.group.scale.setScalar(slab.currentScale);

          if (isFocused) {
            activeSlabY = yPos;
          }

          // Focus illumination vs calm dimmed siblings
          const targetBodyOpacity =
            (isFocused ? 0.92 : hasFocus ? 0.48 : 0.88) * finalVoidFade;
          const targetEdgeOpacity =
            (isFocused ? 0.98 : hasFocus ? 0.22 : 0.68) * finalVoidFade;
          const targetWaferOpacity =
            (isFocused ? 0.98 : hasFocus ? 0.44 : 0.86) * finalVoidFade;
          const targetEmissive = isFocused
            ? 1.08
            : hasFocus
              ? 0.22
              : 0.46 + diveT * 0.65;

          slab.bodyMat.color.lerp(isDark ? darkBodyColor : lightBodyColor, 0.14);
          slab.bodyMat.opacity += (targetBodyOpacity - slab.bodyMat.opacity) * 0.16;
          slab.bodyMat.emissiveIntensity +=
            ((isFocused ? 0.16 : 0.04 + diveT * 0.18) -
              slab.bodyMat.emissiveIntensity) *
            0.16;

          slab.edgeMat.opacity += (targetEdgeOpacity - slab.edgeMat.opacity) * 0.18;
          slab.waferMat.opacity +=
            (targetWaferOpacity - slab.waferMat.opacity) * 0.18;
          slab.waferMat.emissiveIntensity +=
            (targetEmissive - slab.waferMat.emissiveIntensity) * 0.16;
          slab.collarMat.opacity = targetWaferOpacity;
        }

        // Shift dynamic rim light toward active layer accent & elevation
        if (focusedIdx !== null && slabs[focusedIdx]) {
          targetLightColor.copy(slabs[focusedIdx].rimColor);
        } else {
          targetLightColor.copy(emberCol);
        }
        activeAccentLight.color.lerp(targetLightColor, 0.12);
        activeAccentLight.position.y +=
          (activeSlabY - activeAccentLight.position.y) * 0.12;
        activeAccentLight.intensity = (focusedIdx !== null ? 6.8 : 4.8) * finalVoidFade;

        // Vertical fiber-optic conduit beams spanning exact bottom->top slab height
        const spanHeight = Math.max(0.45, gap * 3 + 0.32);
        conduitCoreMat.opacity =
          lerp(0.28, 0.68, explodeT) * finalVoidFade;
        conduitHaloMat.opacity =
          lerp(0.08, 0.24, explodeT) * finalVoidFade;
        conduitCoreMat.color.lerp(targetLightColor, 0.1);

        for (let ci = 0; ci < conduitBeams.length; ci++) {
          const beam = conduitBeams[ci];
          beam.core.scale.set(1, spanHeight, 1);
          beam.halo.scale.set(1, spanHeight, 1);
        }

        // Advance vertical rising & falling micro-pulses
        const speedBoost = focusedIdx !== null ? 1.85 : 1.0 + diveT * 1.4;
        const sparkPosAttr = sparkGeo.getAttribute(
          'position'
        ) as ThreeNS.BufferAttribute;
        const sparkPosArr = sparkPosAttr.array as Float32Array;
        const sparkColAttr = sparkGeo.getAttribute(
          'color'
        ) as ThreeNS.BufferAttribute;
        const sparkColArr = sparkColAttr.array as Float32Array;

        const halfSpan = spanHeight * 0.5;
        const activeColor =
          focusedIdx !== null && slabs[focusedIdx]
            ? slabs[focusedIdx].accentColor
            : emberCol;

        for (let i = 0; i < totalPulses; i++) {
          const pl = pulses[i];
          if (!prefersReduced) {
            pl.t = (pl.t + dt * pl.speed * speedBoost * pl.dir + 1) % 1;
          }
          const [cx, cz] = CONDUIT_CORNERS[pl.conduitIdx];
          const py = lerp(-halfSpan, halfSpan, pl.t);
          const edgeEnv = Math.sin(pl.t * Math.PI);
          const vis = clamp01(edgeEnv * 2.2) * finalVoidFade;

          tmpPos.set(cx, py, cz);
          tmpScale.setScalar(Math.max(0.0001, vis * (focusedIdx !== null ? 1.15 : 0.9)));
          tmpMat.compose(tmpPos, tmpQuat, tmpScale);
          pulseInstanced.setMatrixAt(i, tmpMat);

          const col = pl.isAccent ? activeColor : emberCol;
          pulseInstanced.setColorAt(i, col);

          const si = i * 3;
          sparkPosArr[si] = cx;
          sparkPosArr[si + 1] = py;
          sparkPosArr[si + 2] = cz;

          const glowCol = pl.isAccent ? col : whiteCol;
          sparkColArr[si] = glowCol.r * vis;
          sparkColArr[si + 1] = glowCol.g * vis;
          sparkColArr[si + 2] = glowCol.b * vis;
        }

        pulseInstanced.instanceMatrix.needsUpdate = true;
        if (pulseInstanced.instanceColor) {
          pulseInstanced.instanceColor.needsUpdate = true;
        }
        sparkPosAttr.needsUpdate = true;
        sparkColAttr.needsUpdate = true;
        sparkMat.opacity = 0.88 * finalVoidFade;

        // Subtle glowing geometric core beacon intensifying during Act III Dive
        coreBeacon.rotation.y = elapsed * 0.9;
        coreBeacon.rotation.x = elapsed * 0.55;
        coreBeacon.scale.setScalar(lerp(0.55, 1.55, diveT));
        coreBeaconMat.opacity =
          (0.14 + explodeT * 0.16 + diveT * 0.55) * finalVoidFade;
        coreGlowLight.intensity = (2.4 + diveT * 5.2) * finalVoidFade;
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

      wakeRef.current = () => {
        if (prefersReduced) {
          if (isInView && isTabVisible) renderFrame(0.016);
          return;
        }
        startLoop();
      };

      const handleResize = () => {
        const w = Math.max(1, container.clientWidth);
        const h = Math.max(1, container.clientHeight);
        isMobile = window.innerWidth < 768;
        renderer.setPixelRatio(
          Math.min(window.devicePixelRatio || 1, getDprCap())
        );
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderFrame(0.016);
      };

      const ro = new ResizeObserver(handleResize);
      ro.observe(container);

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
        { threshold: 0.01 }
      );
      io.observe(container);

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

      window.addEventListener('pointermove', onPointerMove, { passive: true });
      document.addEventListener('pointerleave', onPointerLeave);
      document.addEventListener('visibilitychange', onVisibilityChange);
      reducedQuery.addEventListener('change', onReducedChange);

      handleResize();

      cleanupResources = () => {
        stopLoop();
        wakeRef.current = null;
        ro.disconnect();
        io.disconnect();
        window.removeEventListener('pointermove', onPointerMove);
        document.removeEventListener('pointerleave', onPointerLeave);
        document.removeEventListener('visibilitychange', onVisibilityChange);
        reducedQuery.removeEventListener('change', onReducedChange);

        disposableGeos.forEach((g) => g.dispose());
        disposableMats.forEach((m) => m.dispose());
        disposableTexs.forEach((t) => t.dispose());
        pulseInstanced.dispose();
        renderer.dispose();
        if (canvas.parentNode === container) {
          container.removeChild(canvas);
        }
      };
    };

    init();

    return () => {
      cancelled = true;
      cleanupResources?.();
    };
  }, [progressRef, sectionRef]);

  return (
    <div
      ref={containerRef}
      aria-label="Interactive 3D exploded-view local-first architecture stack"
      className={`relative h-full w-full ${className}`}
    />
  );
}

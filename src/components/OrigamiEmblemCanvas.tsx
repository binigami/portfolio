'use client';

/*
 * Full-viewport interactive cyber-origami 3D stage for Section 06 / CONTACT.
 * 4-Act Flight Choreography: Center Per-Facet Fold-Up -> Rightward Banking Flight Out
 * -> Return Sweep & Landing onto Responsive Right-Column CAD Pedestal -> 360° Orbit Unlock.
 * Attribution: 3D Origami crane by JuanG3D (CC-BY-4.0).
 */

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  type RefObject,
} from 'react';
import type * as ThreeNS from 'three';

export interface OrigamiEmblemHandle {
  triggerCopyPulse: () => void;
}

export interface OrigamiEmblemCanvasProps {
  /** Single deterministic choreography progress [0..1] driven by ContactSection ScrollTrigger */
  progressRef: RefObject<number>;
  /** Parent Contact section element ref for magnetic cursor tracking */
  sectionRef: RefObject<HTMLElement | null>;
  /** Right-column (or mobile centered) CAD pedestal container for exact world-space landing alignment */
  pedestalAnchorRef: RefObject<HTMLDivElement | null>;
  /** Invisible drag-hit zone element positioned over the landed crane/pedestal */
  dragZoneRef: RefObject<HTMLDivElement | null>;
  /** Site theme ('light' | 'dark') for material & rim-light adaptation */
  theme: 'light' | 'dark';
  /** Whether drag-orbit & cursor tilt are unlocked (Act 4 landed / mobile / reduced-motion) */
  interactiveUnlocked: boolean;
  /** Callback to sync cursor grabbing visual state on the hit zone */
  onDragStateChange?: (dragging: boolean) => void;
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
const easeInCubic = (t: number) => t * t * t;
const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;
const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;

/** Springy crisp origami fold curve with subtle back-out lock-in snap */
const easeFoldBackOut = (t: number, overshoot = 0.78) => {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const c3 = overshoot + 1;
  const u = t - 1;
  return 1 + c3 * u * u * u + overshoot * u * u;
};

/** Procedural soft radial Ember glow texture for subtle under-glow disc */
function createRadialGlowTexture(
  THREE: typeof ThreeNS,
  size = 128
): ThreeNS.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const c = size / 2;
    const grad = ctx.createRadialGradient(c, c, 0, c, c, c);
    grad.addColorStop(0.0, 'rgba(255, 77, 28, 0.92)');
    grad.addColorStop(0.28, 'rgba(255, 77, 28, 0.44)');
    grad.addColorStop(0.62, 'rgba(255, 77, 28, 0.10)');
    grad.addColorStop(1.0, 'rgba(255, 77, 28, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** Build a precision circular ring LineSegments with optional dashed segments */
function createArcRingGeometry(
  THREE: typeof ThreeNS,
  radius: number,
  segments = 96,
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
    const dashCount = 24;
    const step = (Math.PI * 2) / dashCount;
    for (let i = 0; i < dashCount; i++) {
      const a0 = i * step;
      const a1 = a0 + step * 0.56;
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

/** Build radial CAD degree tick marks around the telemetry ring */
function createTelemetryTicksGeometry(
  THREE: typeof ThreeNS,
  innerRadius: number,
  outerRadius: number,
  count = 48
): ThreeNS.BufferGeometry {
  const pts: number[] = [];
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const isMajor = i % 6 === 0;
    const r0 = isMajor ? innerRadius - 0.08 : innerRadius;
    const r1 = isMajor ? outerRadius + 0.05 : outerRadius;
    pts.push(
      Math.cos(angle) * r0,
      0,
      Math.sin(angle) * r0,
      Math.cos(angle) * r1,
      0,
      Math.sin(angle) * r1
    );
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  return geo;
}

/**
 * Extract ONLY the main faceted origami crane mesh (`Object_3` / `Object_1`),
 * skipping `Object_4` (`Sombra` floor-shadow plane) and `Object_2` (`Object_0` raw line artifact),
 * then convert to non-indexed geometry so every triangle (~217) animates independently.
 */
function extractNonIndexedCraneGeometry(
  THREE: typeof ThreeNS,
  root: ThreeNS.Object3D,
  targetSpan = 2.6
): ThreeNS.BufferGeometry | null {
  root.updateMatrixWorld(true);

  let craneMesh: ThreeNS.Mesh | null = null;
  let fallbackMesh: ThreeNS.Mesh | null = null;

  root.traverse((obj) => {
    const lowerName = obj.name.toLowerCase();

    if (lowerName === 'object_4' || lowerName === 'object_2') {
      obj.visible = false;
      return;
    }

    if (!(obj as ThreeNS.Mesh).isMesh || (obj as ThreeNS.Line).isLine) {
      return;
    }

    const mesh = obj as ThreeNS.Mesh;
    const matList = Array.isArray(mesh.material)
      ? mesh.material
      : [mesh.material];
    const hasShadowMat = matList.some(
      (m) => m && m.name.toLowerCase().includes('sombra')
    );

    if (hasShadowMat) {
      mesh.visible = false;
      return;
    }

    if (lowerName === 'object_3' || lowerName === 'object_1') {
      craneMesh = mesh;
      return;
    }

    if (!fallbackMesh && mesh.geometry) {
      fallbackMesh = mesh;
    }
  });

  const selected = (craneMesh ?? fallbackMesh) as ThreeNS.Mesh | null;
  if (!selected || !selected.geometry) return null;

  const working = selected.geometry.clone();
  working.applyMatrix4(selected.matrixWorld);
  working.center();
  working.computeBoundingBox();

  const size = new THREE.Vector3();
  working.boundingBox?.getSize(size);
  const maxDim = Math.max(size.x, size.y, size.z, 0.0001);
  const normScale = targetSpan / maxDim;
  working.scale(normScale, normScale, normScale);
  working.center();

  const nonIndexed = working.index ? working.toNonIndexed() : working;
  if (nonIndexed !== working) {
    working.dispose();
  }
  nonIndexed.computeVertexNormals();
  nonIndexed.computeBoundingSphere();

  return nonIndexed;
}

/** Precomputed typed-array fold states for zero-GC 60fps per-facet animation */
interface FacetFoldData {
  triCount: number;
  restCentroids: Float32Array;
  flatCentroids: Float32Array;
  flatOffsets: Float32Array;
  restNormals: Float32Array;
  foldAxes: Float32Array;
  foldAngles: Float32Array;
  radialDelays: Float32Array;
  radialNorms: Float32Array;
  creaseEdgeVertIndices: Uint16Array;
}

function buildFacetFoldData(
  THREE: typeof ThreeNS,
  nonIndexedGeo: ThreeNS.BufferGeometry
): FacetFoldData {
  const posAttr = nonIndexedGeo.getAttribute(
    'position'
  ) as ThreeNS.BufferAttribute;
  const triCount = Math.floor(posAttr.count / 3);

  const restCentroids = new Float32Array(triCount * 3);
  const flatCentroids = new Float32Array(triCount * 3);
  const flatOffsets = new Float32Array(triCount * 9);
  const restNormals = new Float32Array(triCount * 3);
  const foldAxes = new Float32Array(triCount * 3);
  const foldAngles = new Float32Array(triCount);
  const radialDelays = new Float32Array(triCount);
  const radialNorms = new Float32Array(triCount);

  const v0 = new THREE.Vector3();
  const v1 = new THREE.Vector3();
  const v2 = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const centroid = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const qToFlat = new THREE.Quaternion();
  const qFlatToRest = new THREE.Quaternion();
  const tmpOffset = new THREE.Vector3();

  const rawDists = new Float32Array(triCount);
  let minDist = Infinity;
  let maxDist = 0;

  const quantKey = (x: number, y: number, z: number) =>
    `${Math.round(x * 2000)},${Math.round(y * 2000)},${Math.round(z * 2000)}`;
  const edgeMap = new Map<
    string,
    Array<{ tri: number; nx: number; ny: number; nz: number }>
  >();

  for (let i = 0; i < triCount; i++) {
    const base = i * 3;
    v0.fromBufferAttribute(posAttr, base);
    v1.fromBufferAttribute(posAttr, base + 1);
    v2.fromBufferAttribute(posAttr, base + 2);

    centroid.copy(v0).add(v1).add(v2).multiplyScalar(1 / 3);
    restCentroids[i * 3] = centroid.x;
    restCentroids[i * 3 + 1] = centroid.y;
    restCentroids[i * 3 + 2] = centroid.z;

    e1.subVectors(v1, v0);
    e2.subVectors(v2, v0);
    normal.crossVectors(e1, e2);
    if (normal.lengthSq() < 1e-10) {
      normal.set(0, 1, 0);
    } else {
      normal.normalize();
    }
    restNormals[i * 3] = normal.x;
    restNormals[i * 3 + 1] = normal.y;
    restNormals[i * 3 + 2] = normal.z;

    const dist = Math.hypot(centroid.x, centroid.z * 0.92, centroid.y * 0.35);
    rawDists[i] = dist;
    if (dist < minDist) minDist = dist;
    if (dist > maxDist) maxDist = dist;

    // Exploded flat blueprint sheet on horizontal Y = 0 expanded 1.35x outward
    flatCentroids[i * 3] = centroid.x * 1.35;
    flatCentroids[i * 3 + 1] = (i - triCount * 0.5) * 0.00018;
    flatCentroids[i * 3 + 2] = centroid.z * 1.35;

    qToFlat.setFromUnitVectors(normal, up);
    qFlatToRest.copy(qToFlat).invert();

    const w = clamp(qFlatToRest.w, -1, 1);
    const angle = 2 * Math.acos(w);
    const sinHalf = Math.sqrt(Math.max(0, 1 - w * w));
    if (sinHalf < 1e-5 || angle < 1e-5) {
      const rx = centroid.x;
      const rz = centroid.z;
      const len = Math.hypot(rx, rz) || 1;
      foldAxes[i * 3] = -rz / len;
      foldAxes[i * 3 + 1] = 0;
      foldAxes[i * 3 + 2] = rx / len;
      foldAngles[i] = 0;
    } else {
      foldAxes[i * 3] = qFlatToRest.x / sinHalf;
      foldAxes[i * 3 + 1] = qFlatToRest.y / sinHalf;
      foldAxes[i * 3 + 2] = qFlatToRest.z / sinHalf;
      foldAngles[i] = angle;
    }

    const verts = [v0, v1, v2];
    for (let k = 0; k < 3; k++) {
      tmpOffset.subVectors(verts[k], centroid).applyQuaternion(qToFlat);
      const outIdx = i * 9 + k * 3;
      flatOffsets[outIdx] = tmpOffset.x;
      flatOffsets[outIdx + 1] = tmpOffset.y;
      flatOffsets[outIdx + 2] = tmpOffset.z;
    }

    const keys = [
      quantKey(v0.x, v0.y, v0.z),
      quantKey(v1.x, v1.y, v1.z),
      quantKey(v2.x, v2.y, v2.z),
    ];
    const pairs: Array<[number, number]> = [
      [0, 1],
      [1, 2],
      [2, 0],
    ];
    for (let p = 0; p < 3; p++) {
      const ka = keys[pairs[p][0]];
      const kb = keys[pairs[p][1]];
      const ek = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
      let list = edgeMap.get(ek);
      if (!list) {
        list = [];
        edgeMap.set(ek, list);
      }
      list.push({ tri: i, nx: normal.x, ny: normal.y, nz: normal.z });
    }
  }

  const distSpan = Math.max(0.0001, maxDist - minDist);
  for (let i = 0; i < triCount; i++) {
    const norm = clamp01((rawDists[i] - minDist) / distSpan);
    radialNorms[i] = norm;
    radialDelays[i] = norm * 0.45;
  }

  const cosThreshold = Math.cos((15 * Math.PI) / 180);
  const edgeIndexList: number[] = [];

  for (let i = 0; i < triCount; i++) {
    const base = i * 3;
    v0.fromBufferAttribute(posAttr, base);
    v1.fromBufferAttribute(posAttr, base + 1);
    v2.fromBufferAttribute(posAttr, base + 2);
    const nx = restNormals[i * 3];
    const ny = restNormals[i * 3 + 1];
    const nz = restNormals[i * 3 + 2];

    const keys = [
      quantKey(v0.x, v0.y, v0.z),
      quantKey(v1.x, v1.y, v1.z),
      quantKey(v2.x, v2.y, v2.z),
    ];
    const pairs: Array<[number, number]> = [
      [0, 1],
      [1, 2],
      [2, 0],
    ];

    for (let p = 0; p < 3; p++) {
      const a = pairs[p][0];
      const b = pairs[p][1];
      const ka = keys[a];
      const kb = keys[b];
      const ek = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
      const neighbors = edgeMap.get(ek);

      let isCrease = true;
      if (neighbors && neighbors.length >= 2) {
        isCrease = false;
        for (let m = 0; m < neighbors.length; m++) {
          const nb = neighbors[m];
          if (nb.tri === i) continue;
          const dot = nx * nb.nx + ny * nb.ny + nz * nb.nz;
          if (dot < cosThreshold) {
            isCrease = true;
            break;
          }
        }
      }

      if (isCrease) {
        edgeIndexList.push(base + a, base + b);
      }
    }
  }

  if (edgeIndexList.length < triCount * 2) {
    edgeIndexList.length = 0;
    for (let i = 0; i < triCount; i++) {
      const base = i * 3;
      edgeIndexList.push(
        base,
        base + 1,
        base + 1,
        base + 2,
        base + 2,
        base
      );
    }
  }

  return {
    triCount,
    restCentroids,
    flatCentroids,
    flatOffsets,
    restNormals,
    foldAxes,
    foldAngles,
    radialDelays,
    radialNorms,
    creaseEdgeVertIndices: new Uint16Array(edgeIndexList),
  };
}

/**
 * In-place zero-GC per-facet fold-up + normal-burst vertex updater.
 * Synchronizes both the obsidian solid BufferGeometry AND the glowing Ember LineSegments buffer.
 */
function updateFoldedGeometry(
  data: FacetFoldData,
  solidGeo: ThreeNS.BufferGeometry,
  edgePosAttr: ThreeNS.BufferAttribute,
  foldT: number,
  burstAmp: number
) {
  const solidPosAttr = solidGeo.getAttribute(
    'position'
  ) as ThreeNS.BufferAttribute;
  const solidArr = solidPosAttr.array as Float32Array;
  const edgeArr = edgePosAttr.array as Float32Array;

  const {
    triCount,
    restCentroids,
    flatCentroids,
    flatOffsets,
    restNormals,
    foldAxes,
    foldAngles,
    radialDelays,
    radialNorms,
    creaseEdgeVertIndices,
  } = data;

  const activeWindow = 1 - 0.45;

  for (let i = 0; i < triCount; i++) {
    const delay = radialDelays[i];
    const localRaw = clamp01((foldT - delay) / activeWindow);
    const u = easeFoldBackOut(localRaw, 0.78);
    const uClamped = clamp01(localRaw);

    const cIdx = i * 3;
    const fcx = flatCentroids[cIdx];
    const fcy = flatCentroids[cIdx + 1];
    const fcz = flatCentroids[cIdx + 2];

    const rcx = restCentroids[cIdx];
    const rcy = restCentroids[cIdx + 1];
    const rcz = restCentroids[cIdx + 2];

    const liftArc =
      Math.sin(uClamped * Math.PI) * (0.09 + radialNorms[i] * 0.14);

    const burstDist = burstAmp * 0.14;
    const bnx = restNormals[cIdx] * burstDist;
    const bny = restNormals[cIdx + 1] * burstDist;
    const bnz = restNormals[cIdx + 2] * burstDist;

    const cx = lerp(fcx, rcx, u) + bnx;
    const cy = lerp(fcy, rcy, u) + liftArc + bny;
    const cz = lerp(fcz, rcz, u) + bnz;

    const ax = foldAxes[cIdx];
    const ay = foldAxes[cIdx + 1];
    const az = foldAxes[cIdx + 2];
    const theta = foldAngles[i] * u;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    const oneMinusCos = 1 - cosT;

    const offBase = i * 9;
    for (let k = 0; k < 3; k++) {
      const oIdx = offBase + k * 3;
      const vx = flatOffsets[oIdx];
      const vy = flatOffsets[oIdx + 1];
      const vz = flatOffsets[oIdx + 2];

      const dot = ax * vx + ay * vy + az * vz;
      const crossX = ay * vz - az * vy;
      const crossY = az * vx - ax * vz;
      const crossZ = ax * vy - ay * vx;

      const rx = vx * cosT + crossX * sinT + ax * dot * oneMinusCos;
      const ry = vy * cosT + crossY * sinT + ay * dot * oneMinusCos;
      const rz = vz * cosT + crossZ * sinT + az * dot * oneMinusCos;

      const outIdx = offBase + k * 3;
      solidArr[outIdx] = cx + rx;
      solidArr[outIdx + 1] = cy + ry;
      solidArr[outIdx + 2] = cz + rz;
    }
  }

  solidPosAttr.needsUpdate = true;
  solidGeo.computeVertexNormals();

  const edgeVertCount = creaseEdgeVertIndices.length;
  for (let e = 0; e < edgeVertCount; e++) {
    const src = creaseEdgeVertIndices[e] * 3;
    const dst = e * 3;
    edgeArr[dst] = solidArr[src];
    edgeArr[dst + 1] = solidArr[src + 1];
    edgeArr[dst + 2] = solidArr[src + 2];
  }
  edgePosAttr.needsUpdate = true;
}

const OrigamiEmblemCanvas = forwardRef<
  OrigamiEmblemHandle,
  OrigamiEmblemCanvasProps
>(function OrigamiEmblemCanvas(
  {
    progressRef,
    sectionRef,
    pedestalAnchorRef,
    dragZoneRef,
    theme,
    interactiveUnlocked,
    onDragStateChange,
    className = '',
  },
  ref
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const themeRef = useRef(theme);
  const interactiveRef = useRef(interactiveUnlocked);
  const onDragStateChangeRef = useRef(onDragStateChange);
  const pulseTriggerRef = useRef<(() => void) | null>(null);
  const applyThemeRef = useRef<((isDarkMode: boolean) => void) | null>(null);

  useEffect(() => {
    themeRef.current = theme;
    applyThemeRef.current?.(theme === 'dark');
  }, [theme]);

  useEffect(() => {
    interactiveRef.current = interactiveUnlocked;
  }, [interactiveUnlocked]);

  useEffect(() => {
    onDragStateChangeRef.current = onDragStateChange;
  }, [onDragStateChange]);

  useImperativeHandle(ref, () => ({
    triggerCopyPulse() {
      pulseTriggerRef.current?.();
    },
  }));

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    let cancelled = false;
    let rafId = 0;
    let isInView = true;
    let isTabVisible = typeof document !== 'undefined' ? !document.hidden : true;
    let cleanupResources: (() => void) | null = null;

    const init = async () => {
      const [THREE, { GLTFLoader }] = await Promise.all([
        import('three'),
        import('three/examples/jsm/loaders/GLTFLoader.js'),
      ]);
      if (cancelled || !container) return;

      const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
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
      renderer.toneMappingExposure = 1.15;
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
        Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
        0.1,
        60
      );
      // Full-viewport camera distance calibrated so a 2.6-unit crane fills ~40% height at scale 1.0
      // and commands dead-center stage at hero 1.25x scale across 1280px -> 2560px
      camera.position.set(0, 0.25, 10.6);
      camera.lookAt(0, 0.1, 0);

      // Dynamic responsive world-space metrics mapped directly to pedestalAnchorRef
      const layoutMetrics = {
        halfW: 5.5,
        halfH: 3.2,
        landingX: 2.6,
        landingY: 0.2,
        landingScale: 1.0,
        heroCenterScale: 1.25,
        offscreenRightX: 9.2,
      };

      const tmpUnproj = new THREE.Vector3();
      const tmpRayDir = new THREE.Vector3();

      const computeLayoutMetrics = () => {
        const w = Math.max(1, container.clientWidth);
        const h = Math.max(1, container.clientHeight);
        isMobile = window.innerWidth < 768;

        camera.position.z = isMobile ? 10.8 : 10.6;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld();

        const halfH =
          Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) *
          camera.position.z;
        const halfW = halfH * camera.aspect;
        layoutMetrics.halfW = halfW;
        layoutMetrics.halfH = halfH;
        layoutMetrics.offscreenRightX = halfW + 3.4;

        const cRect = container.getBoundingClientRect();
        const aRect = pedestalAnchorRef.current?.getBoundingClientRect();

        if (aRect && aRect.width > 10 && aRect.height > 10 && cRect.width > 10) {
          const cx = aRect.left + aRect.width * 0.5 - cRect.left;
          const cy = aRect.top + aRect.height * 0.5 - cRect.top;
          const ndcX = (cx / cRect.width) * 2 - 1;
          const ndcY = -((cy / cRect.height) * 2 - 1);

          // Exact ray-plane intersection onto z = 0 for sub-pixel pedestal alignment at any aspect ratio
          tmpUnproj.set(ndcX, ndcY, 0.5).unproject(camera);
          tmpRayDir.copy(tmpUnproj).sub(camera.position).normalize();
          const tZ0 = -camera.position.z / tmpRayDir.z;
          layoutMetrics.landingX = camera.position.x + tmpRayDir.x * tZ0;
          layoutMetrics.landingY = camera.position.y + tmpRayDir.y * tZ0;

          const boxWorldH = (aRect.height / cRect.height) * (halfH * 2);
          const boxWorldW = (aRect.width / cRect.width) * (halfW * 2);
          const fitScale = Math.min(boxWorldH / 3.4, boxWorldW / 3.9);
          layoutMetrics.landingScale = clamp(fitScale, 0.72, 1.12);
          layoutMetrics.heroCenterScale = isMobile
            ? clamp(fitScale * 1.05, 0.78, 1.1)
            : clamp(layoutMetrics.landingScale * 1.25, 1.12, 1.38);
        } else {
          layoutMetrics.landingX = isMobile ? 0 : halfW * 0.44;
          layoutMetrics.landingY = 0.12;
          layoutMetrics.landingScale = 1.0;
          layoutMetrics.heroCenterScale = 1.25;
        }
      };

      const handleResize = () => {
        const w = Math.max(1, container.clientWidth);
        const h = Math.max(1, container.clientHeight);
        isMobile = window.innerWidth < 768;
        renderer.setPixelRatio(
          Math.min(window.devicePixelRatio || 1, getDprCap())
        );
        renderer.setSize(w, h, false);
        computeLayoutMetrics();
      };
      handleResize();

      // =====================================================================
      // LIGHTING: Crisp Key + Dynamic Rim Lights Tracking the Crane
      // =====================================================================
      const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
      scene.add(ambientLight);

      const keyLight = new THREE.DirectionalLight(0xffffff, 1.25);
      keyLight.position.set(4.0, 5.5, 6.5);
      scene.add(keyLight);

      // Attach rim lights inside a follower group so specular highlights stay razor-sharp during full-screen flight
      const craneLightRig = new THREE.Group();
      scene.add(craneLightRig);

      const coolRimLight = new THREE.PointLight(0xe2eeff, 4.4, 22, 1.15);
      coolRimLight.position.set(-3.4, 2.7, -2.1);
      craneLightRig.add(coolRimLight);

      const emberUnderLight = new THREE.PointLight(0xff4d1c, 3.8, 18, 1.2);
      emberUnderLight.position.set(1.5, -2.25, 1.85);
      craneLightRig.add(emberUnderLight);

      // =====================================================================
      // BESPOKE ARCHITECTURAL MATERIALS & SYNCHRONIZED EMBER CREASES
      // =====================================================================
      const craneMaterial = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#11141B'),
        emissive: new THREE.Color('#FF4D1C'),
        emissiveIntensity: 0.04,
        metalness: 0.35,
        roughness: 0.28,
        clearcoat: 0.9,
        clearcoatRoughness: 0.14,
        reflectivity: 0.95,
        flatShading: true,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
      });

      const edgeMaterial = new THREE.LineBasicMaterial({
        color: new THREE.Color('#FF4D1C'),
        transparent: true,
        opacity: 0.72,
      });

      const edgePulseMaterial = new THREE.LineBasicMaterial({
        color: new THREE.Color('#FF7A4D'),
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      // =====================================================================
      // ROTATING CONCENTRIC CAD PEDESTAL RINGS (Anchored to Right Column)
      // =====================================================================
      const telemetryGroup = new THREE.Group();
      telemetryGroup.rotation.x = 0.2;
      scene.add(telemetryGroup);

      const outerRingGeo = createArcRingGeometry(THREE, 1.82, 96, false);
      const outerRingMat = new THREE.LineBasicMaterial({
        color: new THREE.Color('#F4F2EC'),
        transparent: true,
        opacity: 0,
      });
      const outerRing = new THREE.LineSegments(outerRingGeo, outerRingMat);
      telemetryGroup.add(outerRing);

      const midRingGeo = createArcRingGeometry(THREE, 1.46, 72, true);
      const midRingMat = new THREE.LineBasicMaterial({
        color: new THREE.Color('#FF4D1C'),
        transparent: true,
        opacity: 0,
      });
      const midRing = new THREE.LineSegments(midRingGeo, midRingMat);
      telemetryGroup.add(midRing);

      const innerRingGeo = createArcRingGeometry(THREE, 1.04, 64, false);
      const innerRingMat = new THREE.LineBasicMaterial({
        color: new THREE.Color('#F4F2EC'),
        transparent: true,
        opacity: 0,
      });
      const innerRing = new THREE.LineSegments(innerRingGeo, innerRingMat);
      telemetryGroup.add(innerRing);

      const ticksGeo = createTelemetryTicksGeometry(THREE, 1.74, 1.86, 48);
      const ticksMat = new THREE.LineBasicMaterial({
        color: new THREE.Color('#F4F2EC'),
        transparent: true,
        opacity: 0,
      });
      const ticksMesh = new THREE.LineSegments(ticksGeo, ticksMat);
      telemetryGroup.add(ticksMesh);

      const pulseRingGeo = new THREE.RingGeometry(0.92, 1.0, 64);
      const pulseRingMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color('#FF4D1C'),
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const pulseRingMesh = new THREE.Mesh(pulseRingGeo, pulseRingMat);
      pulseRingMesh.rotation.x = -Math.PI / 2;
      pulseRingMesh.visible = false;
      telemetryGroup.add(pulseRingMesh);

      const glowTex = createRadialGlowTexture(THREE, 128);
      const glowDiscGeo = new THREE.PlaneGeometry(3.5, 3.5);
      const glowDiscMat = new THREE.MeshBasicMaterial({
        map: glowTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const glowDisc = new THREE.Mesh(glowDiscGeo, glowDiscMat);
      glowDisc.rotation.x = -Math.PI / 2;
      glowDisc.position.y = -0.02;
      telemetryGroup.add(glowDisc);

      // Theme base ring opacities stored so Act 3 reveal multiplies cleanly
      const themeRingBase = {
        outer: 0.16,
        inner: 0.12,
        ticks: 0.24,
        glow: 0.24,
      };

      const applyTheme = (isDarkMode: boolean) => {
        if (isDarkMode) {
          craneMaterial.color.set('#11141B');
          craneMaterial.metalness = 0.35;
          craneMaterial.roughness = 0.28;
          craneMaterial.clearcoat = 0.9;
          ambientLight.intensity = 0.48;
          keyLight.intensity = 1.18;
          coolRimLight.color.set('#E2EEFF');
          coolRimLight.intensity = 4.4;
          outerRingMat.color.set('#F4F2EC');
          innerRingMat.color.set('#F4F2EC');
          ticksMat.color.set('#F4F2EC');
          themeRingBase.outer = 0.16;
          themeRingBase.inner = 0.12;
          themeRingBase.ticks = 0.24;
          themeRingBase.glow = 0.24;
          glowDiscMat.blending = THREE.AdditiveBlending;
          glowDiscMat.needsUpdate = true;
        } else {
          craneMaterial.color.set('#1A1D24');
          craneMaterial.metalness = 0.24;
          craneMaterial.roughness = 0.25;
          craneMaterial.clearcoat = 0.95;
          ambientLight.intensity = 0.72;
          keyLight.intensity = 1.48;
          coolRimLight.color.set('#FFF3E0');
          coolRimLight.intensity = 5.2;
          outerRingMat.color.set('#0E1015');
          innerRingMat.color.set('#0E1015');
          ticksMat.color.set('#0E1015');
          themeRingBase.outer = 0.2;
          themeRingBase.inner = 0.14;
          themeRingBase.ticks = 0.28;
          themeRingBase.glow = 0.18;
          glowDiscMat.blending = THREE.NormalBlending;
          glowDiscMat.needsUpdate = true;
        }
      };

      applyThemeRef.current = applyTheme;
      applyTheme(themeRef.current === 'dark');

      // =====================================================================
      // NON-INDEXED PER-FACET CRANE RIG + SYNCHRONIZED CREASE BUFFER
      // =====================================================================
      const cranePivot = new THREE.Group();
      scene.add(cranePivot);

      let solidGeo: ThreeNS.BufferGeometry | null = null;
      let edgeGeo: ThreeNS.BufferGeometry | null = null;
      let edgePosAttr: ThreeNS.BufferAttribute | null = null;
      let foldData: FacetFoldData | null = null;
      let lastAppliedFoldT = -1;
      let lastAppliedBurst = -1;

      const loader = new GLTFLoader();
      loader.load(
        '/models/origami-crane.glb',
        (gltf) => {
          if (cancelled) return;
          const nonIndexed = extractNonIndexedCraneGeometry(
            THREE,
            gltf.scene,
            2.6
          );

          gltf.scene.traverse((obj) => {
            if ((obj as ThreeNS.Mesh).isMesh) {
              const m = obj as ThreeNS.Mesh;
              m.geometry?.dispose();
              if (Array.isArray(m.material)) {
                m.material.forEach((mat) => mat.dispose());
              } else {
                m.material?.dispose();
              }
            }
          });

          if (!nonIndexed) return;

          solidGeo = nonIndexed;
          foldData = buildFacetFoldData(THREE, solidGeo);

          const edgePositions = new Float32Array(
            foldData.creaseEdgeVertIndices.length * 3
          );
          edgePosAttr = new THREE.BufferAttribute(edgePositions, 3);
          edgePosAttr.setUsage(THREE.DynamicDrawUsage);
          edgeGeo = new THREE.BufferGeometry();
          edgeGeo.setAttribute('position', edgePosAttr);

          const solidPosAttr = solidGeo.getAttribute(
            'position'
          ) as ThreeNS.BufferAttribute;
          solidPosAttr.setUsage(THREE.DynamicDrawUsage);

          const craneMesh = new THREE.Mesh(solidGeo, craneMaterial);
          cranePivot.add(craneMesh);

          const creaseLines = new THREE.LineSegments(edgeGeo, edgeMaterial);
          creaseLines.scale.setScalar(1.0018);
          cranePivot.add(creaseLines);

          const pulseLines = new THREE.LineSegments(edgeGeo, edgePulseMaterial);
          pulseLines.scale.setScalar(1.0032);
          cranePivot.add(pulseLines);

          const initP = prefersReduced ? 1 : clamp01(progressRef.current ?? 0);
          const initFoldT = isMobile
            ? clamp01(initP / 0.65)
            : clamp01((initP - 0.04) / (0.33 - 0.04));
          updateFoldedGeometry(foldData, solidGeo, edgePosAttr, initFoldT, 0);
          lastAppliedFoldT = initFoldT;
          lastAppliedBurst = 0;
        },
        undefined,
        () => {
          // Silent safeguard if GLB fails to load
        }
      );

      // =====================================================================
      // CURSOR TRACKING, DRAG-HIT ZONE 360° PHYSICS & 500ms FACET BURST
      // =====================================================================
      const cursor = { targetX: 0, targetY: 0, x: 0, y: 0 };
      const drag = {
        active: false,
        pointerId: -1,
        lastX: 0,
        lastY: 0,
        yaw: 0,
        pitch: 0,
        velYaw: 0,
        velPitch: 0,
      };
      const burst = {
        active: false,
        age: 0,
        duration: 0.5,
        energy: 0,
        waveProgress: 1,
        flourishVel: 0,
      };

      pulseTriggerRef.current = () => {
        burst.active = true;
        burst.age = 0;
        burst.energy = 1.0;
        burst.waveProgress = 0;
        if (!prefersReduced) {
          burst.flourishVel = Math.min(burst.flourishVel + 8.5, 14);
        }
      };

      const onWindowPointerMove = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse' || isMobile || prefersReduced) return;
        const host = sectionRef.current ?? container;
        const rect = host.getBoundingClientRect();
        const inside =
          e.clientX >= rect.left &&
          e.clientX <= rect.right &&
          e.clientY >= rect.top &&
          e.clientY <= rect.bottom;
        if (!inside) {
          cursor.targetX = 0;
          cursor.targetY = 0;
          return;
        }
        cursor.targetX = clamp(
          ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
          -1,
          1
        );
        cursor.targetY = clamp(
          -(((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1),
          -1,
          1
        );
      };

      const dragHost = dragZoneRef.current;

      const onPointerDown = (e: PointerEvent) => {
        if (!interactiveRef.current) return;
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        drag.active = true;
        drag.pointerId = e.pointerId;
        drag.lastX = e.clientX;
        drag.lastY = e.clientY;
        drag.velYaw = 0;
        drag.velPitch = 0;
        onDragStateChangeRef.current?.(true);
        try {
          dragHost?.setPointerCapture(e.pointerId);
        } catch {
          // Ignore pointer capture errors
        }
      };

      const onDragPointerMove = (e: PointerEvent) => {
        if (!drag.active || e.pointerId !== drag.pointerId) return;
        const dx = e.clientX - drag.lastX;
        const dy = e.clientY - drag.lastY;
        drag.lastX = e.clientX;
        drag.lastY = e.clientY;

        const sens = isMobile ? 0.0115 : 0.009;
        const deltaYaw = dx * sens;
        const deltaPitch = dy * sens * 0.72;

        drag.yaw += deltaYaw;
        drag.pitch = clamp(drag.pitch + deltaPitch, -0.68, 0.68);
        drag.velYaw = clamp(deltaYaw * 46, -14, 14);
        drag.velPitch = clamp(deltaPitch * 32, -6, 6);
      };

      const endDrag = (e: PointerEvent) => {
        if (!drag.active || e.pointerId !== drag.pointerId) return;
        drag.active = false;
        drag.pointerId = -1;
        onDragStateChangeRef.current?.(false);
        try {
          if (dragHost?.hasPointerCapture(e.pointerId)) {
            dragHost.releasePointerCapture(e.pointerId);
          }
        } catch {
          // Ignore release errors
        }
      };

      // =====================================================================
      // DETERMINISTIC 4-ACT FLIGHT ANIMATION LOOP
      // =====================================================================
      let elapsed = 0;
      let lastNow = performance.now();

      const renderFrame = (now: number) => {
        rafId = 0;
        if (cancelled || !isInView || !isTabVisible) return;

        const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
        lastNow = now;
        if (!prefersReduced) {
          elapsed += dt;
        }

        // Keep landing metrics synced cleanly to live DOM layout
        computeLayoutMetrics();

        const p = prefersReduced ? 1 : clamp01(progressRef.current ?? 0);

        // 1. 500ms Email-Copy Facet Normal Burst Spring
        let burstAmp = 0;
        if (burst.active) {
          burst.age += dt;
          const u = burst.age / burst.duration;
          if (u >= 1) {
            burst.active = false;
            burst.age = 0;
            burstAmp = 0;
          } else {
            const springOut = Math.sin(u * Math.PI);
            const crispDecay = Math.exp(-u * 1.15);
            burstAmp = prefersReduced
              ? springOut * 0.35
              : springOut * crispDecay * 1.28;
          }
        }
        if (burst.energy > 0.001) {
          burst.energy *= Math.exp(-dt * 3.4);
          if (burst.energy < 0.002) burst.energy = 0;
        }
        if (burst.waveProgress < 1) {
          burst.waveProgress = Math.min(1, burst.waveProgress + dt * 1.45);
        }

        // 2. Compute Fold Progress & Choreography Pose (Desktop 4-Act Flight vs Mobile Smooth Scrub)
        let foldT = 1;
        let unlockFactor = 1;
        let posX = layoutMetrics.landingX;
        let posY = layoutMetrics.landingY;
        let posZ = 0;
        let rotX = 0.16;
        let rotY = -0.52;
        let rotZ = 0;
        let craneScale = layoutMetrics.landingScale;
        let pedestalReveal = 1;
        let choreoFlash = 0;
        let flightGlow = 0;
        let craneVisible = true;

        if (prefersReduced) {
          foldT = 1;
          unlockFactor = 1;
          pedestalReveal = 1;
        } else if (isMobile) {
          // Mobile (<768px): Unpinned smooth scroll fold -> glide cleanly onto centered pedestal
          foldT = clamp01(p / 0.68);
          const glideT = smoothstep(0.55, 0.96, p);
          unlockFactor = smoothstep(0.75, 0.95, p);
          pedestalReveal = smoothstep(0.18, 0.72, p);

          const poseBlend = easeOutCubic(foldT);
          const floatY = Math.sin(elapsed * 1.35) * 0.06 * unlockFactor;
          const floatRoll = Math.cos(elapsed * 0.95) * 0.035 * unlockFactor;

          posX = layoutMetrics.landingX;
          posY =
            layoutMetrics.landingY +
            lerp(0.55, 0.06, glideT) +
            floatY;
          posZ = lerp(-0.35, 0, glideT);
          rotX = lerp(0.62, 0.16, poseBlend);
          rotY = lerp(-0.18, -0.52, poseBlend);
          rotZ = floatRoll;
          craneScale = layoutMetrics.landingScale * lerp(0.88, 1.0, glideT);
          choreoFlash =
            smoothstep(0.65, 0.72, p) * (1 - smoothstep(0.72, 0.84, p));
        } else {
          // DESKTOP (>=768px): Full-Viewport 4-Act Flight Choreography
          foldT = clamp01((p - 0.04) / (0.33 - 0.04));
          unlockFactor = smoothstep(0.88, 0.94, p);
          pedestalReveal = smoothstep(0.56, 0.76, p);

          // Crisp Ember wireframe lock-in flash at Act 1 end (0.33 -> 0.36)
          const assemblyFlash =
            smoothstep(0.322, 0.34, p) * (1 - smoothstep(0.342, 0.368, p));
          // Soft settling landing flash at Act 3 -> Act 4 transition (0.855 -> 0.90)
          const landFlash =
            smoothstep(0.855, 0.878, p) * (1 - smoothstep(0.88, 0.915, p)) * 0.65;
          choreoFlash = Math.min(1, assemblyFlash + landFlash);

          const heroY = 0.28;
          const heroScale = layoutMetrics.heroCenterScale;

          if (p < 0.36) {
            // ACT 1 (0.00 -> 0.36): Dead-center exploded shards -> complete 3D crane
            const foldBlend = easeOutCubic(foldT);
            const idleDriftYaw = Math.sin(elapsed * 0.45) * 0.1 * (1 - foldBlend);
            const subtleFloat = Math.sin(elapsed * 1.4) * 0.045;

            posX = 0;
            posY = heroY + lerp(-0.14, 0.06, foldBlend) + subtleFloat;
            posZ = 0;
            // Smooth tilt from blueprint sheet (0.62 rad) into poised hero crane (0.14 rad)
            rotX = lerp(0.62, 0.14, foldBlend);
            rotY = lerp(-0.15, -0.28, foldBlend) + idleDriftYaw;
            rotZ = 0;
            craneScale = heroScale * lerp(0.92, 1.0, foldBlend);
          } else if (p < 0.56) {
            // ACT 2 (0.36 -> 0.56): Banking flight out past right viewport edge
            const t = clamp01((p - 0.36) / (0.56 - 0.36));
            const accel = lerp(t * t, easeInCubic(t), 0.55);
            const turnToRight = smoothstep(0.0, 0.42, t);
            const bankEnv = Math.sin(t * Math.PI);

            posX = lerp(0, layoutMetrics.offscreenRightX, accel);
            // Dip gracefully into speed then climb off-screen right
            posY = heroY + 0.06 - Math.sin(t * Math.PI) * 0.55 + t * t * 1.35;
            posZ = Math.sin(t * Math.PI) * 0.65 - t * 0.4;

            // Beak (+Z in rest) rotates to +PI/2 (+1.57 rad) to point dead-ahead toward +X!
            rotY = lerp(-0.28, Math.PI * 0.5, turnToRight);
            // Aerodynamic pitch & wing-bank into the rightward turn
            rotX = lerp(0.14, -0.24, smoothstep(0.18, 0.85, t)) + bankEnv * 0.18;
            rotZ = bankEnv * 0.28;
            craneScale = lerp(heroScale, layoutMetrics.landingScale * 0.94, t);
            flightGlow = Math.sin(t * Math.PI) * 0.72;
          } else if (p < 0.58) {
            // Brief off-screen turnaround behind right edge (0.56 -> 0.58)
            craneVisible = false;
            posX = layoutMetrics.offscreenRightX;
            posY = layoutMetrics.landingY + 2.35;
          } else if (p < 0.88) {
            // ACT 3 (0.58 -> 0.88): Return sweep from upper-right -> flare -> land on right CAD pedestal
            const t = clamp01((p - 0.58) / (0.88 - 0.58));
            const decel = easeOutCubic(t);
            const settleTurn = easeInOutCubic(smoothstep(0.45, 0.98, t));
            const glideBank = Math.sin(t * Math.PI) * (1 - t * 0.35);

            // Graceful curved banking arc from upper-right sweeping slightly inward then settling dead-center
            const arcInwardSweep = Math.sin(t * Math.PI) * -0.52 * (1 - t * 0.5);
            posX =
              lerp(layoutMetrics.offscreenRightX, layoutMetrics.landingX, decel) +
              arcInwardSweep;
            // Enter high from upper-right, sweep down into a gentle aerodynamic flare, settle onto landingY
            const flareDip = Math.sin(t * Math.PI) * -0.18;
            posY =
              lerp(layoutMetrics.landingY + 2.45, layoutMetrics.landingY + 0.08, decel) +
              flareDip;
            posZ = lerp(-1.1, 0, decel) + Math.sin(t * Math.PI) * 0.45;

            // Beak enters pointing left-inward (-1.48 rad) and turns smoothly into iconic 3/4 pose (-0.52 rad)
            rotY = lerp(-1.48, -0.52, settleTurn);
            // Nose pitches slightly down during descent, flares slightly up at t~0.72, settles to 0.16 rad
            const flarePitch =
              Math.sin(clamp01((t - 0.45) / 0.55) * Math.PI) * -0.16;
            rotX = lerp(0.32, 0.16, decel) + flarePitch;
            rotZ = -glideBank * 0.34;
            craneScale = lerp(
              layoutMetrics.landingScale * 0.86,
              layoutMetrics.landingScale,
              decel
            );
            flightGlow = (1 - decel) * 0.65;
          } else {
            // ACT 4 (0.88 -> 1.00): Landed dead-center above right CAD rings — Zero-G hover + full 360° orbit
            const floatY = Math.sin(elapsed * 1.35) * 0.075;
            const floatRoll = Math.cos(elapsed * 0.95) * 0.038;
            const floatYaw = Math.sin(elapsed * 0.58) * 0.055;

            posX = layoutMetrics.landingX;
            posY = layoutMetrics.landingY + 0.08 + floatY;
            posZ = 0;
            rotX = 0.16;
            rotY = -0.52 + floatYaw;
            rotZ = floatRoll;
            craneScale = layoutMetrics.landingScale;
          }
        }

        // 3. Smooth Magnetic Cursor Tracking & Inertial 360° Drag Physics (Active in Act 4 / Mobile)
        const followRate = Math.min(1, dt * 5.2);
        cursor.x += (cursor.targetX * unlockFactor - cursor.x) * followRate;
        cursor.y += (cursor.targetY * unlockFactor - cursor.y) * followRate;

        if (!drag.active) {
          drag.yaw += (drag.velYaw + burst.flourishVel) * dt;
          drag.pitch = clamp(drag.pitch + drag.velPitch * dt, -0.68, 0.68);
          drag.velYaw *= Math.exp(-dt * 3.6);
          drag.velPitch *= Math.exp(-dt * 4.8);
          drag.pitch *= Math.exp(-dt * 1.2);
          burst.flourishVel *= Math.exp(-dt * 3.2);
          if (Math.abs(burst.flourishVel) < 0.01) burst.flourishVel = 0;

          if (unlockFactor < 0.2) {
            drag.yaw *= Math.exp(-dt * 6.0);
          }
        }

        // 4. Update Per-Facet Geometry & Synchronized Ember Crease Buffer only when changed
        if (
          foldData &&
          solidGeo &&
          edgePosAttr &&
          (Math.abs(foldT - lastAppliedFoldT) > 0.00015 ||
            Math.abs(burstAmp - lastAppliedBurst) > 0.00015)
        ) {
          updateFoldedGeometry(
            foldData,
            solidGeo,
            edgePosAttr,
            foldT,
            burstAmp
          );
          lastAppliedFoldT = foldT;
          lastAppliedBurst = burstAmp;
        }

        // 5. Apply Final World Transform to Crane & Tracking Rim Light Rig
        cranePivot.visible = craneVisible;
        const scalePulse = 1 + burstAmp * 0.03 + choreoFlash * 0.025;
        cranePivot.position.set(
          posX + cursor.x * 0.12 * unlockFactor,
          posY + cursor.y * 0.08 * unlockFactor,
          posZ
        );
        cranePivot.rotation.set(
          rotX + drag.pitch * unlockFactor - cursor.y * 0.22 * unlockFactor,
          rotY + drag.yaw * unlockFactor + cursor.x * 0.34 * unlockFactor,
          rotZ - cursor.x * 0.08 * unlockFactor
        );
        cranePivot.scale.setScalar(Math.max(0.0001, craneScale * scalePulse));

        // Keep rim lights locked to the crane's world position throughout its full-screen flight
        craneLightRig.position.copy(cranePivot.position);

        // 6. Ember Crease Glow, Flight Energy & Lock-In Flash
        const totalEnergy = Math.min(
          1.3,
          burst.energy + choreoFlash * 1.05 + flightGlow * 0.65
        );
        const idleBreath = prefersReduced
          ? 0
          : (Math.sin(elapsed * 2.2) * 0.5 + 0.5) * 0.08;
        edgeMaterial.opacity = clamp01(0.72 + idleBreath + totalEnergy * 0.28);
        edgePulseMaterial.opacity = clamp01(totalEnergy * 0.92);
        craneMaterial.emissiveIntensity = 0.04 + totalEnergy * 0.44;
        emberUnderLight.intensity = 3.6 + totalEnergy * 5.2;

        // 7. Position & Reveal Concentric CAD Pedestal Rings Directly Under Landing Spot
        telemetryGroup.visible = pedestalReveal > 0.005;
        telemetryGroup.position.set(
          layoutMetrics.landingX,
          layoutMetrics.landingY - 0.78 * layoutMetrics.landingScale,
          -0.15
        );
        telemetryGroup.scale.setScalar(
          layoutMetrics.landingScale * lerp(0.78, 1.0, pedestalReveal)
        );
        outerRingMat.opacity = themeRingBase.outer * pedestalReveal;
        innerRingMat.opacity = themeRingBase.inner * pedestalReveal;
        ticksMat.opacity = themeRingBase.ticks * pedestalReveal;
        midRingMat.opacity =
          clamp01(0.46 + totalEnergy * 0.48) * pedestalReveal;
        glowDiscMat.opacity =
          (themeRingBase.glow + totalEnergy * 0.32) * pedestalReveal;

        if (!prefersReduced && pedestalReveal > 0.01) {
          const ringBoost = 1 + totalEnergy * 3.5;
          outerRing.rotation.y += dt * 0.085 * ringBoost;
          midRing.rotation.y -= dt * 0.16 * ringBoost;
          ticksMesh.rotation.y += dt * 0.055 * ringBoost;
        }

        if (burst.waveProgress < 1 && !prefersReduced && pedestalReveal > 0.1) {
          const w = burst.waveProgress;
          const easeW = easeOutCubic(w);
          pulseRingMesh.visible = true;
          pulseRingMesh.scale.setScalar(lerp(0.45, 2.75, easeW));
          pulseRingMat.opacity = (1 - w) ** 1.6 * 0.85 * pedestalReveal;
        } else {
          pulseRingMesh.visible = false;
        }

        renderer.render(scene, camera);
        rafId = window.requestAnimationFrame(renderFrame);
      };

      const startLoop = () => {
        if (rafId || cancelled || !isInView || !isTabVisible) return;
        lastNow = performance.now();
        rafId = window.requestAnimationFrame(renderFrame);
      };

      const stopLoop = () => {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      };

      const ro = new ResizeObserver(handleResize);
      ro.observe(container);
      if (pedestalAnchorRef.current) {
        ro.observe(pedestalAnchorRef.current);
      }

      const io = new IntersectionObserver(
        (entries) => {
          isInView = entries.some((entry) => entry.isIntersecting);
          if (isInView) startLoop();
          else stopLoop();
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
      };

      window.addEventListener('pointermove', onWindowPointerMove, {
        passive: true,
      });
      dragHost?.addEventListener('pointerdown', onPointerDown);
      dragHost?.addEventListener('pointermove', onDragPointerMove);
      dragHost?.addEventListener('pointerup', endDrag);
      dragHost?.addEventListener('pointercancel', endDrag);
      document.addEventListener('visibilitychange', onVisibilityChange);
      reducedQuery.addEventListener('change', onReducedChange);

      startLoop();

      cleanupResources = () => {
        stopLoop();
        pulseTriggerRef.current = null;
        applyThemeRef.current = null;
        ro.disconnect();
        io.disconnect();
        window.removeEventListener('pointermove', onWindowPointerMove);
        dragHost?.removeEventListener('pointerdown', onPointerDown);
        dragHost?.removeEventListener('pointermove', onDragPointerMove);
        dragHost?.removeEventListener('pointerup', endDrag);
        dragHost?.removeEventListener('pointercancel', endDrag);
        document.removeEventListener('visibilitychange', onVisibilityChange);
        reducedQuery.removeEventListener('change', onReducedChange);

        solidGeo?.dispose();
        edgeGeo?.dispose();
        craneMaterial.dispose();
        edgeMaterial.dispose();
        edgePulseMaterial.dispose();
        outerRingGeo.dispose();
        outerRingMat.dispose();
        midRingGeo.dispose();
        midRingMat.dispose();
        innerRingGeo.dispose();
        innerRingMat.dispose();
        ticksGeo.dispose();
        ticksMat.dispose();
        pulseRingGeo.dispose();
        pulseRingMat.dispose();
        glowDiscGeo.dispose();
        glowDiscMat.dispose();
        glowTex.dispose();
        renderer.dispose();
        if (canvas.parentElement === container) {
          container.removeChild(canvas);
        }
      };
    };

    init();

    return () => {
      cancelled = true;
      cleanupResources?.();
    };
  }, [progressRef, sectionRef, pedestalAnchorRef, dragZoneRef]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none ${className}`}
    />
  );
});

export default OrigamiEmblemCanvas;

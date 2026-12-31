'use client';

/*
 * Dedicated Three.js WebGL orbital layer for Section 04 / ENGINEERED SYSTEMS.
 * Attribution: Infinity Stones 3D model by Anthony Yanez (CC-BY-4.0).
 */

import { useEffect, useRef, type RefObject } from 'react';
import type * as ThreeNS from 'three';

export interface StoneSpec {
  projectId: string;
  nodeName: string;
  label: string;
  color: string;
  emissive: string;
  haloColor: string;
}

export const STONE_SPECS: readonly StoneSpec[] = [
  {
    projectId: 'start-up',
    nodeName: 'Soul Stone',
    label: 'Soul Stone',
    color: '#FF4D1C',
    emissive: '#FF5E2B',
    haloColor: '#FF6B2B',
  },
  {
    projectId: 'bharvis',
    nodeName: 'Space Stone',
    label: 'Space Stone',
    color: '#38BDF8',
    emissive: '#22B8FF',
    haloColor: '#38BDF8',
  },
  {
    projectId: 'notch-site',
    nodeName: 'Mind Stone',
    label: 'Mind Stone',
    color: '#F59E0B',
    emissive: '#FFBE2E',
    haloColor: '#F59E0B',
  },
  {
    projectId: 'asl-vision',
    nodeName: 'Time Stone',
    label: 'Time Stone',
    color: '#10B981',
    emissive: '#1EE69A',
    haloColor: '#10B981',
  },
  {
    projectId: 'cn-project01',
    nodeName: 'Power Stone',
    label: 'Power Stone',
    color: '#A855F7',
    emissive: '#C066FF',
    haloColor: '#A855F7',
  },
  {
    projectId: 'project-06',
    nodeName: 'Reality Stone',
    label: 'Reality Stone',
    color: '#EF4444',
    emissive: '#FF3D3D',
    haloColor: '#EF4444',
  },
] as const;

export const PROJECT_STONE_COLOR: Record<string, string> = Object.fromEntries(
  STONE_SPECS.map((s) => [s.projectId, s.color])
);

export interface OrbitalStonesCanvasProps {
  /** Live ScrollTrigger progress [0..1] ref on desktop */
  progressRef: RefObject<number>;
  /** Live float index along currently visible filtered projects during Phase 5 */
  floatIndexRef: RefObject<number>;
  /** Active project id (controls nebula tint & mobile focal stone) */
  activeProjectId: string;
  /** Ordered ids of currently filtered projects */
  visibleProjectIds: string[];
  /** Desktop full 6-phase stage vs mobile floating active-stone stage */
  mode: 'desktop' | 'mobile';
  /** Respect prefers-reduced-motion */
  reducedMotion: boolean;
  className?: string;
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};
const easeInCubic = (t: number) => t * t * t;
const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;
const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;

function wrapRingDelta(raw: number, n: number): number {
  if (n <= 1) return 0;
  let d = ((raw % n) + n) % n;
  if (d > n / 2) d -= n;
  return d;
}

/** Procedural soft radial glow sprite texture (zero external image fetches) */
function createGlowTexture(
  THREE: typeof ThreeNS,
  size = 128,
  softOuter = false
): ThreeNS.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const c = size / 2;
    const grad = ctx.createRadialGradient(c, c, 0, c, c, c);
    if (softOuter) {
      grad.addColorStop(0.0, 'rgba(255,255,255,0.72)');
      grad.addColorStop(0.24, 'rgba(255,255,255,0.34)');
      grad.addColorStop(0.55, 'rgba(255,255,255,0.10)');
      grad.addColorStop(0.82, 'rgba(255,255,255,0.02)');
      grad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    } else {
      grad.addColorStop(0.0, 'rgba(255,255,255,1.0)');
      grad.addColorStop(0.16, 'rgba(255,255,255,0.82)');
      grad.addColorStop(0.36, 'rgba(255,255,255,0.38)');
      grad.addColorStop(0.65, 'rgba(255,255,255,0.10)');
      grad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** Normalize any stone BufferGeometry to sit cleanly at (0,0,0) with diameter ~0.95 units */
function normalizeStoneGeometry(
  THREE: typeof ThreeNS,
  source: ThreeNS.BufferGeometry,
  targetDiameter = 0.95
): ThreeNS.BufferGeometry {
  const geo = source.clone();
  geo.center();
  geo.computeBoundingSphere();
  const radius = geo.boundingSphere?.radius ?? 0.5;
  if (radius > 0.0001) {
    const scaleFactor = targetDiameter / (radius * 2);
    geo.scale(scaleFactor, scaleFactor, scaleFactor);
  }
  geo.center();
  geo.computeBoundingSphere();
  if (!geo.getAttribute('normal')) {
    geo.computeVertexNormals();
  }
  return geo;
}

/** Sculpted faceted crystal fallback if GLB is unavailable or a named node is missing */
function createFallbackCrystalGeometry(
  THREE: typeof ThreeNS,
  seedIndex: number
): ThreeNS.BufferGeometry {
  const base =
    seedIndex % 2 === 0
      ? new THREE.OctahedronGeometry(0.5, 1)
      : new THREE.IcosahedronGeometry(0.48, 0);
  const pos = base.getAttribute('position');
  const v = new THREE.Vector3();
  const stretchX = 0.78 + ((seedIndex * 17) % 5) * 0.06;
  const stretchY = 1.18 + ((seedIndex * 13) % 4) * 0.08;
  const stretchZ = 0.72 + ((seedIndex * 11) % 5) * 0.05;

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n =
      1 +
      0.16 * Math.sin(v.x * 5.2 + seedIndex * 1.9) * Math.cos(v.y * 4.7 - seedIndex) +
      0.1 * Math.cos(v.z * 6.1 + seedIndex * 2.3);
    v.set(v.x * stretchX * n, v.y * stretchY * n, v.z * stretchZ * n);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  pos.needsUpdate = true;
  const normalized = normalizeStoneGeometry(THREE, base, 0.95);
  base.dispose();
  return normalized;
}

/** Case- & separator-insensitive search for a named stone node inside gltf.scene */
function findStoneNode(
  root: ThreeNS.Object3D,
  nodeName: string
): ThreeNS.Object3D | null {
  const exact = root.getObjectByName(nodeName);
  if (exact) return exact;

  const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  const target = normalize(nodeName);
  const keyword = target.replace('stone', '');
  let fallbackMatch: ThreeNS.Object3D | null = null;

  root.traverse((obj) => {
    if (fallbackMatch) return;
    const norm = normalize(obj.name);
    if (norm === target || (keyword && norm.includes(keyword))) {
      fallbackMatch = obj;
    }
  });
  return fallbackMatch;
}

/** Extract the primary BufferGeometry from a named node (mesh or parent group) */
function extractMeshGeometry(
  THREE: typeof ThreeNS,
  node: ThreeNS.Object3D
): ThreeNS.BufferGeometry | null {
  if ((node as ThreeNS.Mesh).isMesh) {
    const mesh = node as ThreeNS.Mesh;
    if (mesh.geometry) return normalizeStoneGeometry(THREE, mesh.geometry, 0.95);
  }

  let found: ThreeNS.Mesh | null = null;
  node.traverse((child) => {
    if (!found && (child as ThreeNS.Mesh).isMesh && (child as ThreeNS.Mesh).geometry) {
      found = child as ThreeNS.Mesh;
    }
  });

  if (found) {
    const mesh = found as ThreeNS.Mesh;
    return normalizeStoneGeometry(THREE, mesh.geometry, 0.95);
  }
  return null;
}

const TRAIL_SEGMENTS = 22;

export default function OrbitalStonesCanvas({
  progressRef,
  floatIndexRef,
  activeProjectId,
  visibleProjectIds,
  mode,
  reducedMotion,
  className = '',
}: OrbitalStonesCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  // Live prop mirrors so the WebGL scene never needs to teardown/re-init on filter/slide change
  const activeProjectIdRef = useRef(activeProjectId);
  const visibleProjectIdsRef = useRef(visibleProjectIds);
  const reducedMotionRef = useRef(reducedMotion);

  useEffect(() => {
    activeProjectIdRef.current = activeProjectId;
  }, [activeProjectId]);

  useEffect(() => {
    visibleProjectIdsRef.current = visibleProjectIds;
  }, [visibleProjectIds]);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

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

      const isMobile = mode === 'mobile';
      const maxDpr = isMobile ? 1.0 : 1.5;

      // Renderer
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

      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
      renderer.setClearColor(0x000000, 0);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.18;
      renderer.outputColorSpace = THREE.SRGBColorSpace;

      const canvas = renderer.domElement;
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.style.display = 'block';
      container.innerHTML = '';
      container.appendChild(canvas);

      // Scene & Camera
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(
        isMobile ? 40 : 42,
        Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
        0.1,
        100
      );
      camera.position.set(0, isMobile ? 0 : 0.25, isMobile ? 4.8 : 11.5);

      const handleResize = () => {
        const w = Math.max(1, container.clientWidth);
        const h = Math.max(1, container.clientHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      handleResize();

      // Lighting: crisp facet sparkle from 2 orbiting rim lights + soft fill
      const ambientLight = new THREE.AmbientLight(0xdbeafe, 0.36);
      scene.add(ambientLight);

      const keyLight = new THREE.DirectionalLight(0xffffff, 1.15);
      keyLight.position.set(3.5, 5.5, 7.5);
      scene.add(keyLight);

      const rimLightA = new THREE.PointLight(0xe0f2fe, 3.2, 24, 1.3);
      rimLightA.position.set(6, 3, 4);
      scene.add(rimLightA);

      const rimLightB = new THREE.PointLight(0xff4d1c, 3.0, 24, 1.3);
      rimLightB.position.set(-6, -2, 3);
      scene.add(rimLightB);

      // Shared procedural textures
      const haloTexture = createGlowTexture(THREE, 128, false);
      const nebulaTexture = createGlowTexture(THREE, 256, true);

      // =====================================================================
      // 1. DEEP-SPACE 3D TWINKLING STARFIELD (~500 desktop / ~160 mobile)
      // =====================================================================
      const starCount = isMobile ? 160 : 500;
      const starPositions = new Float32Array(starCount * 3);
      const starColors = new Float32Array(starCount * 3);
      const starSizes = new Float32Array(starCount);
      const starPhases = new Float32Array(starCount);

      const starPalette = [
        new THREE.Color('#FFFFFF'),
        new THREE.Color('#E2EEFF'),
        new THREE.Color('#FFE8CC'),
        new THREE.Color('#D8E4FF'),
        new THREE.Color('#F5D8FF'),
      ];

      // Deterministic pseudo-random generator for clean hydration/render consistency
      let seed = 4217;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };

      for (let i = 0; i < starCount; i++) {
        const spreadX = isMobile ? 14 : 34;
        const spreadY = isMobile ? 10 : 22;
        const z = -22 + rand() * 23;
        starPositions[i * 3] = (rand() - 0.5) * spreadX;
        starPositions[i * 3 + 1] = (rand() - 0.5) * spreadY;
        starPositions[i * 3 + 2] = z;

        const c = starPalette[Math.floor(rand() * starPalette.length)];
        starColors[i * 3] = c.r;
        starColors[i * 3 + 1] = c.g;
        starColors[i * 3 + 2] = c.b;

        // Crisp micro-stars with occasional brighter focal stars
        const isBright = rand() > 0.88;
        starSizes[i] = isBright ? 2.4 + rand() * 2.1 : 0.9 + rand() * 1.4;
        starPhases[i] = rand() * Math.PI * 2;
      }

      const starGeometry = new THREE.BufferGeometry();
      starGeometry.setAttribute(
        'position',
        new THREE.BufferAttribute(starPositions, 3)
      );
      starGeometry.setAttribute('aColor', new THREE.BufferAttribute(starColors, 3));
      starGeometry.setAttribute('aSize', new THREE.BufferAttribute(starSizes, 1));
      starGeometry.setAttribute('aPhase', new THREE.BufferAttribute(starPhases, 1));

      const starMaterial = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uOpacity: { value: isMobile ? 0.9 : 0 },
          uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, maxDpr) },
        },
        vertexShader: `
          attribute float aSize;
          attribute float aPhase;
          attribute vec3 aColor;
          uniform float uTime;
          uniform float uPixelRatio;
          varying vec3 vColor;
          varying float vTwinkle;
          void main() {
            vColor = aColor;
            vTwinkle = 0.55 + 0.45 * sin(uTime * 1.65 + aPhase);
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            gl_PointSize = aSize * uPixelRatio * (14.0 / max(2.5, -mvPosition.z));
            gl_Position = projectionMatrix * mvPosition;
          }
        `,
        fragmentShader: `
          uniform float uOpacity;
          varying vec3 vColor;
          varying float vTwinkle;
          void main() {
            vec2 uv = gl_PointCoord - vec2(0.5);
            float d = length(uv);
            if (d > 0.5) discard;
            float alpha = smoothstep(0.5, 0.06, d) * vTwinkle * uOpacity;
            gl_FragColor = vec4(vColor, alpha);
          }
        `,
      });

      const starField = new THREE.Points(starGeometry, starMaterial);
      scene.add(starField);

      // =====================================================================
      // 2. MOODY COSMIC NEBULA HAZE AROUND PERIMETER
      // =====================================================================
      const nebulaGroup = new THREE.Group();
      scene.add(nebulaGroup);

      const nebulaConfigs = isMobile
        ? [
            { x: -1.6, y: 0.9, z: -5.5, scale: 6.5, baseOpacity: 0.16, tint: 'active' },
            { x: 1.8, y: -0.8, z: -6.2, scale: 7.0, baseOpacity: 0.14, tint: 'deep' },
          ]
        : [
            { x: -6.8, y: 3.1, z: -10.5, scale: 14.5, baseOpacity: 0.18, tint: 'active' },
            { x: 6.9, y: -2.6, z: -11.2, scale: 15.2, baseOpacity: 0.16, tint: 'active' },
            { x: 0.0, y: 0.2, z: -12.8, scale: 16.5, baseOpacity: 0.14, tint: 'active' },
            { x: -2.4, y: -3.9, z: -12.0, scale: 13.0, baseOpacity: 0.12, tint: 'deep' },
          ];

      const nebulaSprites = nebulaConfigs.map((cfg) => {
        const mat = new THREE.SpriteMaterial({
          map: nebulaTexture,
          color: new THREE.Color(cfg.tint === 'deep' ? '#1E1B4B' : '#FF4D1C'),
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          transparent: true,
          opacity: 0,
        });
        const sprite = new THREE.Sprite(mat);
        sprite.position.set(cfg.x, cfg.y, cfg.z);
        sprite.scale.set(cfg.scale, cfg.scale * 0.72, 1);
        nebulaGroup.add(sprite);
        return { sprite, mat, cfg };
      });

      // =====================================================================
      // 3. SIX INFINITY STONES (Normalized to ~0.95 units + Halo Sprites)
      // =====================================================================
      interface StoneRig {
        spec: StoneSpec;
        group: ThreeNS.Group;
        mesh: ThreeNS.Mesh;
        material: ThreeNS.MeshPhysicalMaterial;
        haloSprite: ThreeNS.Sprite;
        haloMat: ThreeNS.SpriteMaterial;
        coreSprite: ThreeNS.Sprite;
        coreMat: ThreeNS.SpriteMaterial;
        tumbleSpeed: { x: number; y: number; z: number };
        tumblePhase: { x: number; y: number; z: number };
      }

      const stonesRoot = new THREE.Group();
      scene.add(stonesRoot);

      const disposableGeometries: ThreeNS.BufferGeometry[] = [];
      const stoneRigs: StoneRig[] = STONE_SPECS.map((spec, idx) => {
        const group = new THREE.Group();
        const fallbackGeo = createFallbackCrystalGeometry(THREE, idx);
        disposableGeometries.push(fallbackGeo);

        const material = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(spec.color),
          emissive: new THREE.Color(spec.emissive),
          emissiveIntensity: 1.65,
          roughness: 0.14,
          metalness: 0.08,
          clearcoat: 1.0,
          clearcoatRoughness: 0.06,
          reflectivity: 1.0,
          flatShading: true,
          transparent: true,
          opacity: 1,
        });

        const mesh = new THREE.Mesh(fallbackGeo, material);
        group.add(mesh);

        // Outer cinematic additive radial halo
        const haloMat = new THREE.SpriteMaterial({
          map: haloTexture,
          color: new THREE.Color(spec.haloColor),
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          transparent: true,
          opacity: 0.85,
        });
        const haloSprite = new THREE.Sprite(haloMat);
        haloSprite.scale.set(2.95, 2.95, 1);
        group.add(haloSprite);

        // Crisp inner bright crystal glow
        const coreMat = new THREE.SpriteMaterial({
          map: haloTexture,
          color: new THREE.Color('#FFFFFF').lerp(new THREE.Color(spec.emissive), 0.35),
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          transparent: true,
          opacity: 0.42,
        });
        const coreSprite = new THREE.Sprite(coreMat);
        coreSprite.scale.set(1.25, 1.25, 1);
        group.add(coreSprite);

        if (!isMobile) {
          group.scale.setScalar(0.0001);
          group.visible = false;
        }

        stonesRoot.add(group);

        return {
          spec,
          group,
          mesh,
          material,
          haloSprite,
          haloMat,
          coreSprite,
          coreMat,
          tumbleSpeed: {
            x: 0.42 + idx * 0.07,
            y: 0.62 + ((idx * 3) % 5) * 0.08,
            z: 0.25 + ((idx * 2) % 4) * 0.06,
          },
          tumblePhase: {
            x: idx * 1.15,
            y: idx * 0.82,
            z: idx * 1.47,
          },
        };
      });

      // Async GLB load: swap normalized GLB meshes directly into the 6 stone rigs
      const loader = new GLTFLoader();
      loader.load(
        '/models/infinity-stones.glb',
        (gltf) => {
          if (cancelled) return;
          stoneRigs.forEach((rig) => {
            const node = findStoneNode(gltf.scene, rig.spec.nodeName);
            if (!node) return;
            const extracted = extractMeshGeometry(THREE, node);
            if (!extracted) return;
            const oldGeo = rig.mesh.geometry;
            rig.mesh.geometry = extracted;
            disposableGeometries.push(extracted);
            oldGeo.dispose();
          });

          // Dispose unused source GLTF resources cleanly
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
        },
        undefined,
        () => {
          // Graceful silent fallback: sculpted crystal geometries remain active
        }
      );

      // =====================================================================
      // 4. ORBITAL TRAILS (Phase 2/3) + FOCAL CORE + RADIAL SHOCKWAVE (Phase 4)
      // =====================================================================
      interface TrailRig {
        line: ThreeNS.Line;
        geo: ThreeNS.BufferGeometry;
        mat: ThreeNS.LineBasicMaterial;
        positions: Float32Array;
      }

      const trailRigs: TrailRig[] = !isMobile
        ? STONE_SPECS.map((spec) => {
            const positions = new Float32Array(TRAIL_SEGMENTS * 3);
            const colors = new Float32Array(TRAIL_SEGMENTS * 3);
            const baseCol = new THREE.Color(spec.haloColor);
            for (let s = 0; s < TRAIL_SEGMENTS; s++) {
              const fade = (1 - s / (TRAIL_SEGMENTS - 1)) ** 1.8;
              colors[s * 3] = baseCol.r * fade;
              colors[s * 3 + 1] = baseCol.g * fade;
              colors[s * 3 + 2] = baseCol.b * fade;
            }
            const geo = new THREE.BufferGeometry();
            geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
            geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
            const mat = new THREE.LineBasicMaterial({
              vertexColors: true,
              blending: THREE.AdditiveBlending,
              transparent: true,
              opacity: 0,
              depthWrite: false,
            });
            const line = new THREE.Line(geo, mat);
            line.frustumCulled = false;
            scene.add(line);
            return { line, geo, mat, positions };
          })
        : [];

      // Focal convergence energy core sprite (Phase 4a/4b)
      const mergeCoreMat = new THREE.SpriteMaterial({
        map: haloTexture,
        color: new THREE.Color('#FFF5EB'),
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        transparent: true,
        opacity: 0,
      });
      const mergeCoreSprite = new THREE.Sprite(mergeCoreMat);
      mergeCoreSprite.position.set(0, 0.05, 0.6);
      mergeCoreSprite.scale.set(0.01, 0.01, 1);
      scene.add(mergeCoreSprite);

      // Expanding radial shockwave ring (Phase 4b: 0.36 -> 0.40)
      const shockOuterGeo = new THREE.RingGeometry(0.88, 1.0, 72);
      const shockOuterMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color('#FFE4D6'),
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const shockOuterMesh = new THREE.Mesh(shockOuterGeo, shockOuterMat);
      shockOuterMesh.rotation.x = -0.35;
      shockOuterMesh.visible = false;
      scene.add(shockOuterMesh);

      const shockInnerGeo = new THREE.RingGeometry(0.68, 0.9, 72);
      const shockInnerMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color('#FF4D1C'),
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const shockInnerMesh = new THREE.Mesh(shockInnerGeo, shockInnerMat);
      shockInnerMesh.rotation.x = -0.35;
      shockInnerMesh.visible = false;
      scene.add(shockInnerMesh);

      // Pointer parallax tracking (subtle desktop depth response)
      const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
      const onPointerMove = (e: PointerEvent) => {
        pointer.targetX = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
        pointer.targetY = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
      };
      if (!isMobile) {
        window.addEventListener('pointermove', onPointerMove, { passive: true });
      }

      // Smooth animated state colors & mobile stone transition
      const activeColorCurrent = new THREE.Color('#FF4D1C');
      const activeColorTarget = new THREE.Color('#FF4D1C');
      const mobileStoneWeights = STONE_SPECS.map((_, i) => (i === 0 ? 1 : 0));

      let elapsed = 0;
      let lastNow = performance.now();

      const updateDesktopFrame = (dt: number) => {
        const reduced = reducedMotionRef.current;
        const p = reduced ? 0.52 : clamp01(progressRef.current ?? 0);
        const floatIdx = floatIndexRef.current ?? 0;
        const visibleIds = visibleProjectIdsRef.current;
        const visCount = Math.max(1, visibleIds.length);

        // Smooth pointer parallax
        pointer.x += (pointer.targetX - pointer.x) * Math.min(1, dt * 4.5);
        pointer.y += (pointer.targetY - pointer.y) * Math.min(1, dt * 4.5);

        // Active stone color smoothing
        const activeHex =
          PROJECT_STONE_COLOR[activeProjectIdRef.current] ?? '#FF4D1C';
        activeColorTarget.set(activeHex);
        activeColorCurrent.lerp(activeColorTarget, Math.min(1, dt * 5.2));
        rimLightB.color.copy(activeColorCurrent);

        // Orbiting rim lights for living crystalline facet sparkles
        const lightAngle = reduced ? 0.6 : elapsed * 0.68;
        rimLightA.position.set(
          Math.cos(lightAngle) * 7.5,
          2.8 + Math.sin(lightAngle * 0.7) * 1.4,
          4.5 + Math.sin(lightAngle) * 2.5
        );
        rimLightB.position.set(
          Math.cos(lightAngle + Math.PI) * 7.5,
          -1.8 + Math.cos(lightAngle * 0.8) * 1.4,
          3.8 + Math.sin(lightAngle + Math.PI) * 2.5
        );

        // Phase envelopes
        const blackoutIn = reduced ? 1 : smoothstep(0.0, 0.068, p);
        const blackoutOut = reduced ? 1 : 1 - smoothstep(0.92, 0.995, p);
        const cosmicAlpha = blackoutIn * blackoutOut;

        // Starfield twinkling & depth parallax
        starMaterial.uniforms.uTime.value = reduced ? 0 : elapsed;
        starMaterial.uniforms.uOpacity.value = cosmicAlpha * 0.95;
        starField.rotation.y = reduced
          ? 0
          : pointer.x * 0.045 + p * 0.16 + elapsed * 0.008;
        starField.rotation.x = reduced ? 0 : pointer.y * 0.025 + p * 0.05;
        starField.position.z = reduced ? 0 : p * 2.2;

        // Nebula clouds tinted dynamically to active stone color
        nebulaSprites.forEach(({ sprite, mat, cfg }, idx) => {
          if (cfg.tint === 'active') {
            mat.color.copy(activeColorCurrent);
          }
          mat.opacity = cosmicAlpha * cfg.baseOpacity;
          if (!reduced) {
            sprite.position.x =
              cfg.x + Math.sin(elapsed * 0.18 + idx * 1.7) * 0.45 + pointer.x * 0.35;
            sprite.position.y =
              cfg.y + Math.cos(elapsed * 0.15 + idx * 1.3) * 0.35 + pointer.y * 0.25;
          }
        });

        // Phase 3 full 360deg spin (0.22 -> 0.32)
        const spin360T = reduced ? 0 : clamp01((p - 0.22) / 0.1);
        const ringSpinRad = easeInOutCubic(spin360T) * Math.PI * 2;

        // Phase 4a inward combine (0.32 -> 0.36)
        const combineT = reduced ? 0 : clamp01((p - 0.32) / 0.04);
        const combineEase = easeInCubic(combineT);

        // Phase 4b blast & transform into project orbital showcase (0.36 -> 0.40)
        const blastT = reduced ? 1 : clamp01((p - 0.36) / 0.04);
        const blastEase = easeOutCubic(blastT);

        // Phase 6 restack & fade back into stars (0.90 -> 0.985)
        const exitT = reduced ? 0 : smoothstep(0.9, 0.975, p);

        // Orbital trail intensity (peaks during Phase 3 360deg spin)
        const trailAlpha = reduced
          ? 0
          : smoothstep(0.19, 0.24, p) * (1 - smoothstep(0.315, 0.35, p));

        // Update radial shockwave ring & focal core energy burst (Phase 4)
        if (!reduced && p > 0.315 && p < 0.415) {
          const coreBuild =
            smoothstep(0.32, 0.36, p) * (1 - smoothstep(0.365, 0.402, p));
          const flashPeak =
            smoothstep(0.358, 0.368, p) * (1 - smoothstep(0.368, 0.4, p));
          const coreIntensity = Math.min(1, coreBuild * 0.85 + flashPeak * 0.55);
          mergeCoreSprite.visible = coreIntensity > 0.01;
          mergeCoreMat.opacity = coreIntensity * 0.92;
          mergeCoreMat.color
            .set('#FFFFFF')
            .lerp(activeColorCurrent, 0.25 + flashPeak * 0.2);
          const coreScale = lerp(0.5, 5.4, coreBuild) + flashPeak * 3.8;
          mergeCoreSprite.scale.set(coreScale, coreScale, 1);

          if (p >= 0.36 && p <= 0.41) {
            const waveT = clamp01((p - 0.36) / 0.044);
            const waveRadius = lerp(0.18, 10.6, easeOutCubic(waveT));
            const waveAlpha = (1 - waveT) ** 1.45 * smoothstep(0.0, 0.08, waveT);
            shockOuterMesh.visible = waveAlpha > 0.01;
            shockInnerMesh.visible = waveAlpha > 0.01;
            shockOuterMesh.scale.setScalar(waveRadius);
            shockInnerMesh.scale.setScalar(waveRadius * 0.92);
            shockOuterMat.opacity = waveAlpha * 0.9;
            shockInnerMat.opacity = waveAlpha * 0.65;
            shockInnerMat.color.copy(activeColorCurrent);
          } else {
            shockOuterMesh.visible = false;
            shockInnerMesh.visible = false;
          }
        } else {
          mergeCoreSprite.visible = false;
          shockOuterMesh.visible = false;
          shockInnerMesh.visible = false;
        }

        // Ring geometry helper for Phases 2, 3, 4a
        const ringPosAt = (angle: number, radiusScale: number) => {
          const rx = 3.65 * radiusScale;
          const rz = 2.45 * radiusScale;
          const x = Math.sin(angle) * rx;
          const z = Math.cos(angle) * rz;
          // Tilted 3D circular ring: back rises smoothly, front dips gently
          const y = 0.08 - Math.cos(angle) * 0.68 * radiusScale;
          return { x, y, z };
        };

        // Update all 6 stones
        stoneRigs.forEach((rig, idx) => {
          const baseSlotAngle = (idx / 6) * Math.PI * 2;
          let tx = 0;
          let ty = 0;
          let tz = 0;
          let stoneScale = 1;
          let stoneOpacity = 1;
          let haloOpacity = 0.85;
          let haloScale = 2.9;
          let emissiveBoost = 1.65;

          if (!reduced && p < 0.36) {
            // Phases 1 -> 2 -> 3 -> 4a: Starry intro, sequential arrival, 360 spin, inward combine
            const enterStart = 0.07 + idx * 0.022;
            const enterEnd = enterStart + 0.036;
            const enterRaw = clamp01((p - enterStart) / (enterEnd - enterStart));
            const enterEase = easeOutCubic(enterRaw);

            if (enterRaw <= 0.001) {
              rig.group.visible = false;
              const tr = trailRigs[idx];
              if (tr) tr.mat.opacity = 0;
              return;
            }

            rig.group.visible = true;

            // Spiral spin increases during Phase 4a convergence
            const spiralExtra = combineEase * Math.PI * 1.45;
            const curAngle = baseSlotAngle + ringSpinRad + spiralExtra;
            const radiusScale = 1 - combineEase * 0.94;
            const slot = ringPosAt(curAngle, radiusScale);

            // Emerge smoothly from deep space into its 60deg ring slot
            tx = lerp(slot.x * 1.45, slot.x, enterEase);
            ty = lerp(slot.y + 1.35, slot.y, enterEase);
            tz = lerp(-14.5, slot.z, enterEase);

            // Slight luminous flare on arrival + convergence brightness surge
            const arrivalFlare = Math.sin(enterRaw * Math.PI);
            stoneScale =
              lerp(0.05, 1.0, enterEase) *
              (1 + arrivalFlare * 0.14) *
              lerp(1.0, 0.56, combineEase);
            stoneOpacity = clamp01(enterEase * 1.35);
            emissiveBoost = 1.65 + arrivalFlare * 1.35 + combineEase * 1.5;
            haloScale = 2.9 + arrivalFlare * 1.25 + combineEase * 0.9;
            haloOpacity = Math.min(1, (0.82 + arrivalFlare * 0.25) * stoneOpacity);

            // Update glowing orbital trail behind stone during Phase 3 spin
            const tr = trailRigs[idx];
            if (tr) {
              tr.mat.opacity = trailAlpha * 0.72 * stoneOpacity;
              if (tr.mat.opacity > 0.01) {
                const trailSpan = 0.68; // radians of arc behind stone
                for (let s = 0; s < TRAIL_SEGMENTS; s++) {
                  const frac = s / (TRAIL_SEGMENTS - 1);
                  const a = curAngle - frac * trailSpan;
                  const pt = ringPosAt(a, radiusScale);
                  tr.positions[s * 3] = pt.x;
                  tr.positions[s * 3 + 1] = pt.y;
                  tr.positions[s * 3 + 2] = pt.z;
                }
                tr.geo.attributes.position.needsUpdate = true;
              }
            }
          } else {
            // Phase 4b -> Phase 5 -> Phase 6: Synced with orbital project cards
            rig.group.visible = exitT < 0.995;
            const tr = trailRigs[idx];
            if (tr) tr.mat.opacity = 0;

            const visIdx = visibleIds.indexOf(rig.spec.projectId);
            let targetX = 0;
            let targetY = 0;
            let targetZ = -5.5;
            let targetScale = 0.34;
            let targetOpacity = 0.22;
            let targetHaloOpacity = 0.3;
            let targetHaloScale = 2.2;
            let targetEmissive = 1.45;

            if (visIdx !== -1) {
              const delta = wrapRingDelta(visIdx - floatIdx, visCount);
              const theta =
                visCount > 1 ? (delta / visCount) * Math.PI * 2 : 0;
              const sinT = Math.sin(theta);
              const cosT = Math.cos(theta);
              const depthNorm = (1 - cosT) * 0.5; // 0 = active front beacon, 1 = far back

              // Active stone hovers subtly above/behind the active card's upper rim as a live beacon
              // While sibling stones orbit cleanly along the tilted perimeter track
              const isFrontWeight = smoothstep(0.32, 0.0, depthNorm);
              const hoverBob = reduced
                ? 0
                : Math.sin(elapsed * 2.1 + idx * 1.1) * 0.08 * isFrontWeight;

              targetX = sinT * 5.05;
              targetY = lerp(2.58, 0.72, Math.pow(depthNorm, 0.8)) + hoverBob;
              targetZ = lerp(0.55, -4.1, depthNorm);

              targetScale = lerp(0.96, 0.5, depthNorm);
              targetOpacity = lerp(1.0, 0.42, depthNorm);
              targetHaloOpacity = lerp(0.92, 0.36, depthNorm);
              targetHaloScale = lerp(3.15, 2.1, depthNorm);
              targetEmissive = lerp(1.85, 1.3, depthNorm);
            } else {
              // Filtered-out stones drift softly in far deep-space ring
              const bgAngle = baseSlotAngle + (reduced ? 0 : elapsed * 0.08);
              targetX = Math.sin(bgAngle) * 6.4;
              targetY = 1.1 + Math.cos(bgAngle) * 1.3;
              targetZ = -6.2 + Math.cos(bgAngle) * 1.2;
            }

            // Blast outward smoothly from center during Phase 4b (0.36 -> 0.40)
            const outward = reduced ? 1 : blastEase;
            const exitPull = 1 - exitT * 0.72;
            tx = lerp(0, targetX, outward) * exitPull;
            ty = lerp(0.05, targetY, outward) * exitPull;
            tz = lerp(0.4, targetZ, outward) - exitT * 3.5;

            const blastFlare = reduced ? 0 : (1 - outward) * 0.9;
            stoneScale =
              lerp(0.28, targetScale, outward) * (1 - exitT * 0.82);
            stoneOpacity =
              lerp(0.6, targetOpacity, outward) * (1 - exitT);
            haloOpacity =
              lerp(1.0, targetHaloOpacity, outward) * (1 - exitT);
            haloScale = targetHaloScale + blastFlare * 1.1;
            emissiveBoost = targetEmissive + blastFlare * 1.2;
          }

          rig.group.position.set(tx, ty, tz);
          rig.group.scale.setScalar(Math.max(0.0001, stoneScale));

          // Tumble each stone organically on its own local axes
          if (reduced) {
            rig.mesh.rotation.set(
              rig.tumblePhase.x * 0.4,
              rig.tumblePhase.y * 0.5,
              rig.tumblePhase.z * 0.25
            );
          } else {
            const spinBoost = p > 0.22 && p < 0.365 ? 2.1 : 1.0;
            rig.mesh.rotation.x =
              rig.tumblePhase.x + elapsed * rig.tumbleSpeed.x * spinBoost;
            rig.mesh.rotation.y =
              rig.tumblePhase.y + elapsed * rig.tumbleSpeed.y * spinBoost;
            rig.mesh.rotation.z =
              rig.tumblePhase.z + elapsed * rig.tumbleSpeed.z * spinBoost;
          }

          rig.material.opacity = clamp01(stoneOpacity);
          rig.material.emissiveIntensity = emissiveBoost;
          rig.haloMat.opacity = clamp01(haloOpacity);
          rig.haloSprite.scale.set(haloScale, haloScale, 1);
          rig.coreMat.opacity = clamp01(stoneOpacity * 0.45);
        });
      };

      const updateMobileFrame = (dt: number) => {
        const reduced = reducedMotionRef.current;
        const activeId = activeProjectIdRef.current;
        const activeHex = PROJECT_STONE_COLOR[activeId] ?? '#FF4D1C';

        activeColorTarget.set(activeHex);
        activeColorCurrent.lerp(activeColorTarget, Math.min(1, dt * 6));
        rimLightB.color.copy(activeColorCurrent);

        const lightAngle = reduced ? 0.5 : elapsed * 0.72;
        rimLightA.position.set(Math.cos(lightAngle) * 4.5, 2.2, 3.2);
        rimLightB.position.set(Math.cos(lightAngle + Math.PI) * 4.5, -1.6, 2.8);

        starMaterial.uniforms.uTime.value = reduced ? 0 : elapsed;
        starMaterial.uniforms.uOpacity.value = 0.92;
        if (!reduced) {
          starField.rotation.y = elapsed * 0.015;
        }

        nebulaSprites.forEach(({ mat, cfg }) => {
          if (cfg.tint === 'active') {
            mat.color.copy(activeColorCurrent);
          }
          mat.opacity = cfg.baseOpacity;
        });

        // Smoothly cross-scale to the active project's stone floating center-stage
        stoneRigs.forEach((rig, idx) => {
          const isActive = rig.spec.projectId === activeId;
          const targetWeight = isActive ? 1 : 0;
          mobileStoneWeights[idx] +=
            (targetWeight - mobileStoneWeights[idx]) * Math.min(1, dt * 7.5);
          const w = mobileStoneWeights[idx];

          if (w < 0.015) {
            rig.group.visible = false;
            return;
          }

          rig.group.visible = true;
          const bob = reduced ? 0 : Math.sin(elapsed * 2.0) * 0.1;
          rig.group.position.set(0, bob, (1 - w) * -1.4);
          rig.group.scale.setScalar(Math.max(0.0001, 1.28 * w));

          if (reduced) {
            rig.mesh.rotation.set(0.35, 0.65, 0.2);
          } else {
            rig.mesh.rotation.x = rig.tumblePhase.x + elapsed * rig.tumbleSpeed.x;
            rig.mesh.rotation.y = rig.tumblePhase.y + elapsed * rig.tumbleSpeed.y;
            rig.mesh.rotation.z = rig.tumblePhase.z + elapsed * rig.tumbleSpeed.z;
          }

          rig.material.opacity = w;
          rig.material.emissiveIntensity = 1.75;
          rig.haloMat.opacity = 0.88 * w;
          rig.haloSprite.scale.set(3.2, 3.2, 1);
          rig.coreMat.opacity = 0.46 * w;
        });
      };

      const renderFrame = (now: number) => {
        rafId = 0;
        if (cancelled || !isInView || !isTabVisible) return;

        const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
        lastNow = now;
        if (!reducedMotionRef.current) {
          elapsed += dt;
        }

        if (isMobile) {
          updateMobileFrame(dt);
        } else {
          updateDesktopFrame(dt);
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

      const ro = new ResizeObserver(() => {
        handleResize();
      });
      ro.observe(container);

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
      document.addEventListener('visibilitychange', onVisibilityChange);

      startLoop();

      cleanupResources = () => {
        stopLoop();
        ro.disconnect();
        io.disconnect();
        document.removeEventListener('visibilitychange', onVisibilityChange);
        if (!isMobile) {
          window.removeEventListener('pointermove', onPointerMove);
        }

        disposableGeometries.forEach((g) => g.dispose());
        starGeometry.dispose();
        starMaterial.dispose();
        haloTexture.dispose();
        nebulaTexture.dispose();
        nebulaSprites.forEach(({ mat }) => mat.dispose());
        stoneRigs.forEach((rig) => {
          rig.material.dispose();
          rig.haloMat.dispose();
          rig.coreMat.dispose();
        });
        trailRigs.forEach((tr) => {
          tr.geo.dispose();
          tr.mat.dispose();
        });
        mergeCoreMat.dispose();
        shockOuterGeo.dispose();
        shockOuterMat.dispose();
        shockInnerGeo.dispose();
        shockInnerMat.dispose();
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
  }, [mode, progressRef, floatIndexRef]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none ${className}`}
    />
  );
}

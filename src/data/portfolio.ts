export type ProjectCategory =
  | 'Product'
  | 'AI System'
  | 'Web Showcase'
  | 'Computer Vision'
  | 'Infrastructure';

export type ProjectStatus =
  | 'Flagship'
  | 'Live'
  | '1st Place'
  | 'Open Source'
  | 'Engineered';

export interface ProjectMediaItem {
  src: string;
  label: string;
  caption: string;
  kind: 'desktop' | 'pill' | 'taskbar';
}

export interface Project {
  id: string;
  index: string;
  title: string;
  subtitle: string;
  category: ProjectCategory;
  status: ProjectStatus;
  year: number;
  summary: string;
  architectureHighlights: string[];
  stack: string[];
  githubUrl?: string;
  liveUrl?: string;
  image?: string;
  gallery?: ProjectMediaItem[];
  accentColor?: string;
  featuredInShowcase: boolean;
  /** Verifiable engineering fact used in case-study breakdowns. */
  metric?: { value: string; label: string };
}

export interface Milestone {
  id: string;
  period: string;
  title: string;
  organization: string;
  detail: string;
  tag: string;
}

export interface ArchitectureStage {
  id: string;
  index: string;
  phase: 'blueprint' | 'structure' | 'build';
  triggerAt: number;
  title: string;
  subtitle: string;
  description: string;
  specs: string[];
}

export interface NavItem {
  index: string;
  label: string;
  href: string;
  note: string;
}

/** Personal settings. Empty optional URLs deliberately omit dead actions rather than rendering placeholders. */
export const site = {
  name: 'Muhammad Bilal',
  displayFirstName: 'BILAL',
  handle: 'binigami',
  wordmark: 'binigami.',
  role: 'Systems & Product Engineer',
  education: 'BSCS @ ITU Lahore',
  bio: 'Engineering local-first Windows shells, encrypted PC ↔ Android transports, and deterministic AI pipelines.',
  extendedBio:
    'Computer Science undergraduate at Information Technology University (ITU) Lahore building native Rust/Tauri desktop environments, offline RFCOMM/ADB socket bridges, on-device computer vision models, and segmented Linux infrastructure.',
  email: 'bilallatif1357@gmail.com',
  githubUrl: 'https://github.com/binigami',
  linkedinUrl: 'https://www.linkedin.com/in/binigami',
  resumeUrl: '',
  location: 'Lahore, Pakistan',
  coordinates: '31.5204° N, 74.3587° E',
  timezone: 'Asia/Karachi',
  portraitPath: '/images/portrait.png',
} as const;

export const navItems: NavItem[] = [
  {
    index: '01',
    label: 'Index',
    href: '#hero',
    note: 'Muhammad Bilal — Systems & Product Engineer, Lahore.',
  },
  {
    index: '02',
    label: 'About',
    href: '#about',
    note: 'BSCS @ ITU Lahore, milestones, and engineering domains.',
  },
  {
    index: '03',
    label: 'Architecture',
    href: '#architecture',
    note: 'Four-tier local-first system stack from Win32 shells to Ubuntu VMs.',
  },
  {
    index: '04',
    label: 'Work',
    href: '#work',
    note: 'Six engineered systems across desktop, AI, vision, web, and Linux.',
  },
  {
    index: '05',
    label: 'Products',
    href: '#products',
    note: 'Jugaad OS continuity runtime and static Astro product surface.',
  },
  {
    index: '06',
    label: 'Contact',
    href: '#contact',
    note: 'Direct email, GitHub, and LinkedIn channels.',
  },
];

export const marqueeItems: string[] = [
  'LOCAL-FIRST SOFTWARE',
  'JUGAAD OS',
  'BSCS @ ITU LAHORE',
  'XR HACKATHON 3.0 — 1ST PLACE',
  'RUST & TAURI',
  'PC ↔ ANDROID CONTINUITY',
  '5-TIER LLM FAILOVER',
  'LINUX INFRASTRUCTURE',
];

export const milestones: Milestone[] = [
  {
    id: 'itu-bscs',
    period: 'CURRENT',
    title: 'BS Computer Science',
    organization: 'ITU Lahore',
    detail:
      'Systems coursework spanning operating systems, computer networks, computer vision, and distributed software architecture.',
    tag: 'Education',
  },
  {
    id: 'xr-hackathon',
    period: '2026',
    title: '1st Place — XR Hackathon 3.0',
    organization: 'Team Engineering',
    detail:
      'Won 1st place with an EfficientNetV2-S + MobileNetV2 ASL vision ensemble, then re-engineered the pipeline from scratch in pure Flutter (ASL-Communication) for standalone on-device mobile inference.',
    tag: 'Award',
  },
  {
    id: 'jugaad-os-lead',
    period: '2026',
    title: 'Lead Architect — Jugaad OS',
    organization: 'Independent Systems Build',
    detail:
      'Architecting a local-first Windows desktop shell (Rust/Tauri) and encrypted PC ↔ Android continuity pipeline with a 4-developer team.',
    tag: 'Systems Lead',
  },
];

export const architectureStages: ArchitectureStage[] = [
  {
    id: 'blueprint',
    index: '01',
    phase: 'blueprint',
    triggerAt: 0.2,
    title: 'Blueprint & Topology',
    subtitle: 'Wire protocols, trust boundaries, and offline failover',
    description:
      'Every build starts with explicit transport contracts: deterministic failover paths, AES-256-GCM framing, and zero mandatory cloud relays.',
    specs: [
      'Wi-Fi LAN / Bluetooth RFCOMM / USB ADB',
      'AES-256-GCM authenticated payload framing',
      'UFW east-west tier isolation & Nginx TLS',
    ],
  },
  {
    id: 'structure',
    index: '02',
    phase: 'structure',
    triggerAt: 0.55,
    title: 'Structural Assembly',
    subtitle: 'Native Win32 runtimes, SQLite recall, and vision ensembles',
    description:
      'Core engines compile into low-overhead runtimes—Rust/Tauri desktop overlays, SQLite FTS5 knowledge graphs, and quantized mobile vision models.',
    specs: [
      'Rust + Tauri Win32 overlay shell',
      '5-tier LLM waterfall with local Ollama',
      'EfficientNetV2-S + MobileNetV2 in Flutter',
    ],
  },
  {
    id: 'build',
    index: '03',
    phase: 'build',
    triggerAt: 0.85,
    title: 'Live Production Surface',
    subtitle: 'Responsive desktop utilities and isolated static islands',
    description:
      'Top-edge HUD modules, segmented glass taskbars, bilingual voice loops, and zero-JS-by-default Astro storefronts built for everyday reliability.',
    specs: [
      'Top-edge HUD: Shelf, Clipboard, OCR & Pin Snip',
      'Bilingual Urdu / English STT & TTS pipeline',
      'Astro static islands with GSAP + Lenis',
    ],
  },
];

/** Six engineered systems. featuredInShowcase places the flagship builds in 05 / PRODUCT SURFACES. */
export const projects: Project[] = [
  {
    id: 'jugaad-os',
    index: '01',
    title: 'JUGAAD OS',
    subtitle: 'Local-First Windows Shell & Android Continuity Suite',
    category: 'Product',
    status: 'Flagship',
    year: 2026,
    summary:
      'A native Windows desktop environment built with Tauri and Rust—combining a living top-edge HUD (Shelf, Clipboard, OCR, Pin Snip, Dropper, Ruler), a radial dock, modular desktop widgets, and a segmented floating taskbar with encrypted PC ↔ Android failover.',
    architectureHighlights: [
      'Top-edge HUD: Shelf, Clipboard, OCR, Pin Snip & Radial Dock',
      'Three-tier encrypted transport: Wi-Fi LAN, BT RFCOMM & USB ADB',
      'Tauri + Rust Win32 overlay engineered for 8 GB Windows machines',
    ],
    stack: ['Rust', 'Tauri', 'Win32 API', 'AES-256-GCM'],
    githubUrl: 'https://github.com/binigami/Jugaad-OS',
    liveUrl: 'https://jugaad-os-notch.vercel.app/',
    image: '/images/jugaad-os-desktop.png',
    gallery: [
      {
        src: '/images/jugaad-os-desktop.png',
        label: 'DESKTOP SHELL',
        caption:
          'Running Windows 11 shell combining the top-edge HUD, radial dock, modular widgets, and segmented glass taskbar.',
        kind: 'desktop',
      },
      {
        src: '/images/jugaad-os-pill.png',
        label: 'TOP-EDGE HUD',
        caption:
          'Expanded notch pill exposing Shelf, Clipboard history, local OCR, Pin Snip, Color Dropper, and pixel Ruler.',
        kind: 'pill',
      },
      {
        src: '/images/jugaad-os-taskbar.png',
        label: 'FLOATING TASKBAR',
        caption:
          'Segmented floating taskbar overlay querying Win32 window handles within an 8 GB RAM host budget.',
        kind: 'taskbar',
      },
    ],
    accentColor: '#FF4D1C',
    featuredInShowcase: true,
    metric: { value: '03', label: 'Encrypted transport tiers' },
  },
  {
    id: 'bharvis',
    index: '02',
    title: 'B.H.A.R.V.I.S.',
    subtitle: 'Local-First Windows Voice Assistant & Recall Engine',
    category: 'AI System',
    status: 'Open Source',
    year: 2026,
    summary:
      'A resilient Windows 11 voice assistant engineered around a 5-tier free LLM waterfall router that fails over deterministically on rate limits or offline drops. Pairs bilingual Urdu/English STT/TTS with an embedded SQLite knowledge graph and Screenpipe OCR indexing.',
    architectureHighlights: [
      'Deterministic 5-tier LLM waterfall (Groq → Gemini → OpenRouter → Secondary → local Ollama) recovering automatically from HTTP 429 limits and network drops.',
      'Bilingual Urdu/English speech pipeline with wake-word gating, barge-in interruption handling, and local audio playback.',
      'Embedded SQLite FTS5 knowledge graph indexing Screenpipe OCR frames for fast offline screen-history recall.',
      'Timeout-bounded Windows process controls and Google Workspace executors isolated from the audio loop.',
    ],
    stack: ['Python', 'SQLite FTS5', 'Ollama', 'Screenpipe OCR'],
    githubUrl: 'https://github.com/binigami/B.H.A.R.V.I.S',
    accentColor: '#38BDF8',
    featuredInShowcase: false,
    metric: { value: '05', label: 'LLM failover tiers' },
  },
  {
    id: 'jugaad-os-web',
    index: '03',
    title: 'JUGAAD OS WEB',
    subtitle: 'Static Product Surface & Interactive Skins Hub',
    category: 'Web Showcase',
    status: 'Live',
    year: 2026,
    summary:
      'Zero-JS-by-default Astro static storefront isolating React interactive islands for live notch skin switching and desktop surface demos. Built for strict asset budgets, deterministic GSAP/Lenis scroll choreography, and sub-second first paint.',
    architectureHighlights: [
      'Astro static HTML output isolating React islands strictly for notch skins and module demos',
      'Deterministic GSAP + Lenis scroll choreography decoupled from the desktop Tauri binary',
      'Strict static asset budgets engineered for sub-second first paint across desktop and mobile',
    ],
    stack: ['Astro', 'React Islands', 'Tailwind v4', 'GSAP'],
    githubUrl: 'https://github.com/binigami/notch-site',
    liveUrl: 'https://jugaad-os-notch.vercel.app/',
    image: '/images/jugaad-os-pill.png',
    accentColor: '#F59E0B',
    featuredInShowcase: true,
    metric: { value: 'SSG', label: 'Zero-JS-by-default' },
  },
  {
    id: 'asl-communication',
    index: '04',
    title: 'ASL COMMUNICATION',
    subtitle: 'Pure-Flutter Real-Time Sign Language Translator',
    category: 'Computer Vision',
    status: '1st Place',
    year: 2026,
    summary:
      'Originated as our 1st-Place XR Hackathon 3.0 EfficientNetV2-S + MobileNetV2 ensemble, then re-engineered from scratch in pure Flutter for standalone mobile deployment. Streams camera frames through an on-device classification pipeline for low-latency sign-to-text translation.',
    architectureHighlights: [
      'Originated as the 1st-Place XR Hackathon 3.0 ensemble pairing EfficientNetV2-S feature accuracy with MobileNetV2 speed.',
      'Rebuilt from scratch in pure Flutter and Dart—removing external Python API hops for offline mobile execution.',
      'Streams live camera buffers through on-device landmark extraction and temporal smoothing to prevent label jitter.',
      'Engineered to hold steady frame cadence within mobile memory and thermal ceilings.',
    ],
    stack: ['Flutter', 'Dart', 'EfficientNetV2-S', 'MobileNetV2'],
    githubUrl: 'https://github.com/binigami/ASL-Communication',
    accentColor: '#10B981',
    featuredInShowcase: false,
    metric: { value: '1ST', label: 'XR Hackathon 3.0' },
  },
  {
    id: 'bastion',
    index: '05',
    title: 'BASTION',
    subtitle: 'Hardened Three-Tier Linux VM Stack',
    category: 'Infrastructure',
    status: 'Engineered',
    year: 2026,
    summary:
      'A three-tier web deployment spanning headless Ubuntu Server VMs with explicit east-west network segmentation. Enforces TLS termination at an Nginx reverse proxy, strict UFW firewall rules between tiers, and containerized REST API + encrypted database isolation via Docker Compose.',
    architectureHighlights: [
      'Three headless Ubuntu Server VMs partitioned into dedicated edge proxy, REST API, and encrypted database tiers.',
      'Nginx reverse proxy on VM01 terminating TLS and forwarding strictly whitelisted upstream routes to VM02.',
      'Default-deny UFW rules enforcing explicit east-west firewall boundaries with zero direct public database ingress.',
      'Docker Compose service isolation pairing containerized REST API workers with encrypted persistent storage on VM03.',
    ],
    stack: ['Ubuntu Server', 'Nginx TLS', 'Docker Compose', 'UFW'],
    accentColor: '#A855F7',
    featuredInShowcase: false,
    metric: { value: '03', label: 'Isolated VM tiers' },
  },
  {
    id: 'btbridge',
    index: '06',
    title: 'BTBRIDGE',
    subtitle: 'Offline Bluetooth RFCOMM & USB-ADB Transport Bridge',
    category: 'Infrastructure',
    status: 'Engineered',
    year: 2026,
    summary:
      'A standalone PC-to-Android communication engine (BTBridgePC + BTBridgePhone) built to bypass AP-isolated campus Wi-Fi and cloud relays. Streams screen captures, clipboard payloads, and text over raw Bluetooth RFCOMM sockets with automatic USB-ADB fallback.',
    architectureHighlights: [
      'Split BTBridgePC desktop host and Kotlin BTBridgePhone Android service communicating with zero cloud dependencies.',
      'Raw Bluetooth RFCOMM socket framing engineered specifically to operate across AP-isolated campus Wi-Fi networks.',
      'Automatic USB-ADB reverse-tunnel failover when RF congestion degrades link throughput or drops frames.',
      'Length-prefixed multiplexed wire protocol transporting screen captures, clipboard buffers, and UTF-8 messages.',
    ],
    stack: ['Bluetooth RFCOMM', 'USB ADB', 'Kotlin', 'Socket IPC'],
    accentColor: '#EF4444',
    featuredInShowcase: false,
    metric: { value: '02', label: 'Offline link transports' },
  },
];

export const featuredProducts = projects.filter(
  (project) => project.featuredInShowcase
);

export function statusLabel(project: Project): string {
  if (project.status === '1st Place') return 'XR HACKATHON 3.0 — 1ST PLACE';
  if (project.status === 'Flagship') return 'FLAGSHIP BUILD';
  if (project.liveUrl) return 'LIVE';
  return project.githubUrl ? 'OPEN SOURCE' : 'ENGINEERED SYSTEM';
}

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
  | 'Coming Soon';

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
  video?: string;
  accentColor?: string;
  featuredInShowcase: boolean;
  /** Verifiable design fact, not an invented performance number. */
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
  bio: 'Engineering local-first desktop software, cross-device pipelines, and fault-tolerant AI systems.',
  extendedBio:
    'Undergraduate Computer Science student at Information Technology University (ITU) Lahore focused on resilient local-first tooling, low-latency PC ↔ Android continuity, computer vision ensembles, and self-hosted Linux architecture.',
  email: 'bilallatif1357@gmail.com',
  githubUrl: 'https://github.com/binigami',
  linkedinUrl: 'https://www.linkedin.com/in/binigami',
  resumeUrl: '', // Example: '/resume.pdf' after adding public/resume.pdf.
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
    note: 'BSCS @ ITU Lahore, milestones, and engineering principles.',
  },
  {
    index: '03',
    label: 'Architecture',
    href: '#architecture',
    note: 'Scroll-scrubbed progression from schematic blueprint to live build.',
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
    note: 'Flagship continuity suite and independent web showcase.',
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
  'BSCS @ ITU LAHORE',
  'XR HACKATHON 3.0 — 1ST PLACE',
  'CODERUSH’26',
  'RUST & TAURI',
  'CROSS-DEVICE CONTINUITY',
  'FAULT-TOLERANT AI',
  'LINUX INFRASTRUCTURE',
];

export const milestones: Milestone[] = [
  {
    id: 'itu-bscs',
    period: 'CURRENT',
    title: 'BS Computer Science',
    organization: 'ITU Lahore',
    detail:
      'Studying systems programming, computer networks, computer vision, and software architecture in Lahore.',
    tag: 'Education',
  },
  {
    id: 'xr-hackathon',
    period: '2026',
    title: '1st Place — XR Hackathon 3.0',
    organization: 'Team Engineering',
    detail:
      'Architected a real-time American Sign Language vision pipeline combining EfficientNetV2-S and MobileNetV2.',
    tag: 'Award',
  },
  {
    id: 'coderush-26',
    period: '2026',
    title: "CodeRush'26",
    organization: 'Competitive Engineering',
    detail:
      'Rapid systems prototyping and algorithmic problem solving under live competition constraints.',
    tag: 'Competition',
  },
];

export const architectureStages: ArchitectureStage[] = [
  {
    id: 'blueprint',
    index: '01',
    phase: 'blueprint',
    triggerAt: 0.2,
    title: 'Blueprint & Topology',
    subtitle: 'Protocols, trust boundaries, and offline-first contracts',
    description:
      'Every system starts as an explicit wire contract: deterministic failover paths, encrypted local pairing, and zero hidden cloud dependencies.',
    specs: [
      'Wi-Fi / Bluetooth RFCOMM / USB ADB',
      'AES-256-GCM transport security',
      'UFW tier isolation & TLS edges',
    ],
  },
  {
    id: 'structure',
    index: '02',
    phase: 'structure',
    triggerAt: 0.55,
    title: 'Structural Assembly',
    subtitle: 'Native runtimes, local recall, and ensemble pipelines',
    description:
      'Core runtimes assemble cleanly into modular native surfaces — Rust and Tauri shells, SQLite FTS5 knowledge graphs, and multi-model PyTorch inference.',
    specs: [
      'Rust + Tauri lightweight core',
      '5-tier LLM failover with Ollama',
      'EfficientNetV2-S + MobileNetV2',
    ],
  },
  {
    id: 'build',
    index: '03',
    phase: 'build',
    triggerAt: 0.85,
    title: 'Live Production Surface',
    subtitle: 'Responsive interfaces built for everyday velocity',
    description:
      'Hardware-accelerated desktop HUDs, isolated static islands, and resilient voice controls come together as cohesive software you can rely on offline or online.',
    specs: [
      'Living top-edge pill HUD & dock',
      'Bilingual Urdu / English voice I/O',
      'Static-first islands with GSAP + Lenis',
    ],
  },
];

/** Add a project by appending one entry. featuredInShowcase also places it in Products.
 * Set liveUrl only after confirming deployment.
 */
export const projects: Project[] = [
  {
    id: 'start-up',
    index: '01',
    title: 'START-UP',
    subtitle: 'Windows + Android Continuity Suite',
    category: 'Product',
    status: 'Flagship',
    year: 2026,
    summary:
      'A local-first desktop utility built around a living top-edge pill and cross-device continuity. A lightweight, native-minded workspace for the everyday tasks that scatter across a phone and PC.',
    architectureHighlights: [
      'Lightweight living top-pill HUD and floating dock.',
      'Three-tier PC ↔ Android transport failover across Wi-Fi, Bluetooth RFCOMM and USB ADB.',
      'AES-256-GCM encrypted application traffic and local pairing.',
      'Modular desktop widgets engine with optional surfaces.',
    ],
    stack: ['Rust', 'Tauri', 'React', 'TypeScript', 'Bluetooth RFCOMM', 'AES-256-GCM'],
    githubUrl: 'https://github.com/binigami/START-UP',
    image: '/projects/start-up.svg',
    accentColor: '#FF4D1C',
    featuredInShowcase: true,
    metric: { value: '03', label: 'Transport tiers' },
  },
  {
    id: 'bharvis',
    index: '02',
    title: 'B.H.A.R.V.I.S.',
    subtitle: 'Local Voice AI Assistant',
    category: 'AI System',
    status: 'Open Source',
    year: 2026,
    summary:
      'A Windows 11 voice assistant designed to stay useful when a provider fails, with bilingual interaction, local recall and an always-available interface.',
    architectureHighlights: [
      'Wake-word activation and interruption-aware conversation.',
      'Urdu / English code-switching speech recognition and synthesis.',
      'Five-tier free LLM failover waterfall with Ollama support.',
      'Local SQLite FTS5 knowledge graph, OCR recall and Google Workspace automation.',
    ],
    stack: ['Python', 'SQLite FTS5', 'Ollama', 'RapidOCR', 'Screenpipe'],
    githubUrl: 'https://github.com/binigami/B.H.A.R.V.I.S',
    image: '/projects/bharvis.svg',
    accentColor: '#FF4D1C',
    featuredInShowcase: false,
    metric: { value: '05', label: 'LLM failover tiers' },
  },
  {
    id: 'notch-site',
    index: '03',
    title: 'NOTCH SITE',
    subtitle: 'Product Website & Skins Hub',
    category: 'Web Showcase',
    status: 'Open Source',
    year: 2026,
    summary:
      'An independent, static product showcase with carefully isolated interactive islands. Designed for browsing skin studies, seeing desktop surfaces and discovering the product.',
    architectureHighlights: [
      'Astro static rendering with isolated React islands.',
      'Tailwind CSS v4 and synchronized GSAP / Lenis interactions.',
      'Responsive skins and widget showcase, built as a separate website.',
      'Static-first delivery without coupling the website to the desktop runtime.',
    ],
    stack: ['Astro', 'React', 'TypeScript', 'Tailwind CSS v4', 'GSAP', 'Lenis'],
    githubUrl: 'https://github.com/binigami/notch-site',
    image: '/projects/notch-site.svg',
    accentColor: '#FF4D1C',
    featuredInShowcase: true,
    metric: { value: 'SSG', label: 'Static-first architecture' },
  },
  {
    id: 'asl-vision',
    index: '04',
    title: 'ASL VISION',
    subtitle: 'Real-Time ASL Vision Engine',
    category: 'Computer Vision',
    status: '1st Place',
    year: 2026,
    summary:
      'A real-time American Sign Language classification pipeline built as part of the first-place team at XR Hackathon 3.0. The focus: combining two complementary vision architectures into a responsive ensemble.',
    architectureHighlights: [
      'Architected a real-time American Sign Language classification pipeline.',
      'Combined EfficientNetV2-S and MobileNetV2 in a multi-model ensemble.',
      'Computer vision processing with OpenCV and PyTorch.',
      'First place at XR Hackathon 3.0 as a team.',
    ],
    stack: ['PyTorch', 'EfficientNetV2-S', 'MobileNetV2', 'OpenCV'],
    image: '/projects/asl-vision.svg',
    accentColor: '#FF4D1C',
    featuredInShowcase: false,
    metric: { value: '01', label: 'Hackathon placement' },
  },
  {
    id: 'cn-project01',
    index: '05',
    title: 'CN-PROJECT01',
    subtitle: 'Three-Tier Linux Infrastructure',
    category: 'Infrastructure',
    status: 'Open Source',
    year: 2026,
    summary:
      'An isolated three-tier web architecture deployed across headless Linux VMs, emphasizing networking, trust boundaries and infrastructure ownership.',
    architectureHighlights: [
      'Three-tier topology on headless Ubuntu Server VMs.',
      'Nginx TLS termination for the public-facing layer.',
      'Docker Compose orchestration and encrypted database storage.',
      'Strict UFW firewall segmentation between tiers.',
    ],
    stack: ['Ubuntu Server', 'Nginx', 'TLS', 'Docker Compose', 'UFW'],
    image: '/projects/cn-project01.svg',
    accentColor: '#A855F7',
    featuredInShowcase: false,
    metric: { value: '03', label: 'Isolated tiers' },
  },
  // TODO: Replace placeholder with real 6th project
  {
    id: 'project-06',
    index: '06',
    title: 'PROJECT 06',
    subtitle: 'Next System — In Development',
    category: 'Product',
    status: 'Coming Soon',
    year: 2026,
    summary:
      'Upcoming local-first engineering build currently in active architecture & prototyping. Reserved slot for the next shipped system.',
    architectureHighlights: [],
    stack: ['In Progress', 'Systems', 'Local-First'],
    githubUrl: undefined,
    liveUrl: undefined,
    image: '/projects/project-06.svg',
    accentColor: '#EF4444',
    featuredInShowcase: false,
    metric: { value: 'WIP', label: 'Active prototyping' },
  },
];

export const featuredProducts = projects.filter((project) => project.featuredInShowcase);

export function statusLabel(project: Project): string {
  if (project.status === 'Coming Soon') return 'COMING SOON';
  if (project.status === '1st Place') return 'XR HACKATHON 3.0 — 1ST PLACE';
  if (project.liveUrl) return 'LIVE';
  if (project.status === 'Flagship') return 'FLAGSHIP BUILD';
  return project.githubUrl ? 'OPEN SOURCE' : 'ENGINEERED SYSTEM';
}

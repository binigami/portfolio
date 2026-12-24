export type ProjectCategory = 'Product' | 'AI System' | 'Web Showcase' | 'Computer Vision' | 'Infrastructure';
export type ProjectStatus = 'Flagship' | 'Live' | '1st Place' | 'Open Source';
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

/** Add a card by appending one entry. featuredInShowcase also places it in Products.
 * Set liveUrl only after confirming deployment. Put screenshots under public/projects/.
 * Optional videos are user-initiated and loaded only when a case study opens.
 */
export const projects: Project[] = [
  {
    id: 'start-up', index: '01', title: 'START-UP', subtitle: 'Windows + Android Continuity Suite',
    category: 'Product', status: 'Flagship', year: 2026,
    summary: 'A local-first desktop utility built around a living top-edge pill and cross-device continuity. A lightweight, native-minded workspace for the everyday tasks that scatter across a phone and PC.',
    architectureHighlights: ['Lightweight living top-pill HUD and floating dock.', 'Three-tier PC ↔ Android transport failover across Wi-Fi, Bluetooth RFCOMM and USB ADB.', 'AES-256-GCM encrypted application traffic and local pairing.', 'Modular desktop widgets engine with optional surfaces.'],
    stack: ['Rust','Tauri','React','TypeScript','Bluetooth RFCOMM','AES-256-GCM'],
    githubUrl: 'https://github.com/binigami/START-UP', image: '/projects/start-up.svg',
    featuredInShowcase: true, metric: { value: '03', label: 'Transport tiers' }
  },
  {
    id: 'bharvis', index: '02', title: 'B.H.A.R.V.I.S.', subtitle: 'Local Voice AI Assistant',
    category: 'AI System', status: 'Open Source', year: 2026,
    summary: 'A Windows 11 voice assistant designed to stay useful when a provider fails, with bilingual interaction, local recall and an always-available interface.',
    architectureHighlights: ['Wake-word activation and interruption-aware conversation.', 'Urdu / English code-switching speech recognition and synthesis.', 'Five-tier free LLM failover waterfall with Ollama support.', 'Local SQLite FTS5 knowledge graph, OCR recall and Google Workspace automation.'],
    stack: ['Python','SQLite FTS5','Ollama','RapidOCR','Screenpipe'],
    githubUrl: 'https://github.com/binigami/B.H.A.R.V.I.S', image: '/projects/bharvis.svg',
    featuredInShowcase: false, metric: { value: '05', label: 'LLM failover tiers' }
  },
  {
    id: 'notch-site', index: '03', title: 'NOTCH SITE', subtitle: 'Product Website & Skins Hub',
    category: 'Web Showcase', status: 'Open Source', year: 2026,
    summary: 'An independent, static product showcase with carefully isolated interactive islands. Designed for browsing skin studies, seeing desktop surfaces and discovering the product.',
    architectureHighlights: ['Astro static rendering with isolated React islands.', 'Tailwind CSS v4 and synchronized GSAP / Lenis interactions.', 'Responsive skins and widget showcase, built as a separate website.', 'Static-first delivery without coupling the website to the desktop runtime.'],
    stack: ['Astro','React','TypeScript','Tailwind CSS v4','GSAP','Lenis'],
    githubUrl: 'https://github.com/binigami/notch-site', image: '/projects/notch-site.svg',
    // liveUrl: 'https://your-verified-production-domain.example',
    featuredInShowcase: true, metric: { value: 'SSG', label: 'Static-first architecture' }
  },
  {
    id: 'asl-vision', index: '04', title: 'ASL VISION', subtitle: 'Real-Time ASL Vision Engine',
    category: 'Computer Vision', status: '1st Place', year: 2026,
    summary: 'A real-time American Sign Language classification pipeline built as part of the first-place team at XR Hackathon 3.0. The focus: combining two complementary vision architectures into a responsive ensemble.',
    architectureHighlights: ['Architected a real-time American Sign Language classification pipeline.', 'Combined EfficientNetV2-S and MobileNetV2 in a multi-model ensemble.', 'Computer vision processing with OpenCV and PyTorch.', 'First place at XR Hackathon 3.0 as a team.'],
    stack: ['PyTorch','EfficientNetV2-S','MobileNetV2','OpenCV'],
    image: '/projects/asl-vision.svg', featuredInShowcase: false,
    metric: { value: '01', label: 'Hackathon placement' }
  },
  {
    id: 'cn-project01', index: '05', title: 'CN-PROJECT01', subtitle: 'Three-Tier Linux Infrastructure',
    category: 'Infrastructure', status: 'Open Source', year: 2026,
    summary: 'An isolated three-tier web architecture deployed across headless Linux VMs, emphasizing networking, trust boundaries and infrastructure ownership.',
    architectureHighlights: ['Three-tier topology on headless Ubuntu Server VMs.', 'Nginx TLS termination for the public-facing layer.', 'Docker Compose orchestration and encrypted database storage.', 'Strict UFW firewall segmentation between tiers.'],
    stack: ['Ubuntu Server','Nginx','TLS','Docker Compose','UFW'],
    image: '/projects/cn-project01.svg', featuredInShowcase: false,
    metric: { value: '03', label: 'Isolated tiers' }
  }
];

export function statusLabel(project: Project) {
  if (project.status === '1st Place') return 'HACKATHON WINNER';
  if (project.liveUrl) return 'LIVE';
  if (project.status === 'Flagship') return 'IN DEVELOPMENT';
  if (project.status === 'Live') return 'LINK NOT CONFIGURED';
  return project.githubUrl ? 'OPEN SOURCE' : 'PROJECT';
}

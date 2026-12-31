import type { Metadata, Viewport } from 'next';
import { Anton, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import { site } from '@/data/portfolio';
import './globals.css';

const anton = Anton({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const jetBrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: `${site.name} (${site.wordmark}) — ${site.role}`,
  description: site.bio,
  authors: [{ name: site.name, url: site.githubUrl }],
  keywords: [
    'Muhammad Bilal',
    'binigami',
    'ITU Lahore',
    'Systems Engineer',
    'Local-first Software',
    'Rust',
    'Tauri',
    'Next.js',
    'XR Hackathon 3.0',
  ],
  openGraph: {
    title: `${site.name} — ${site.wordmark}`,
    description: site.bio,
    type: 'website',
    locale: 'en_US',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#F4F2EC',
};

const THEME_INIT_SCRIPT = `(() => {
  try {
    const stored = window.localStorage.getItem('binigami-theme');
    const theme = stored === 'dark' ? 'dark' : 'light';
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.classList.toggle('dark', theme === 'dark');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0A0B0E' : '#F4F2EC');
  } catch {}
})();`;

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="en"
      data-theme="light"
      suppressHydrationWarning
      className={`${anton.variable} ${plusJakartaSans.variable} ${jetBrainsMono.variable} antialiased`}
    >
      <head>
        <meta name="darkreader-lock" />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-[var(--surface)] text-[var(--ink)] selection:bg-[#FF4D1C] selection:text-[#F4F2EC]">
        {children}
      </body>
    </html>
  );
}

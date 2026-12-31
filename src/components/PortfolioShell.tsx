'use client';

import { useCallback, useEffect, useState } from 'react';
import AboutSection from '@/components/AboutSection';
import ArchitectureCanvasSection from '@/components/ArchitectureCanvasSection';
import CaseStudyDrawer from '@/components/CaseStudyDrawer';
import ContactSection from '@/components/ContactSection';
import HeroSection from '@/components/HeroSection';
import MagneticCursor from '@/components/MagneticCursor';
import Navbar from '@/components/Navbar';
import ProductsSection from '@/components/ProductsSection';
import SmoothScrollProvider from '@/components/SmoothScrollProvider';
import ThemeProvider from '@/components/ThemeProvider';
import WorkSection from '@/components/WorkSection';
import { type Project } from '@/data/portfolio';

const SECTION_IDS = [
  'hero',
  'about',
  'architecture',
  'work',
  'products',
  'contact',
] as const;

export default function PortfolioShell() {
  const [activeSection, setActiveSection] = useState<string>('hero');
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  const handleCloseDrawer = useCallback(() => {
    setSelectedProject(null);
  }, []);

  // Track active chapter cleanly for sticky top bar
  useEffect(() => {
    const elements = SECTION_IDS.map((id) => document.getElementById(id)).filter(
      (el): el is HTMLElement => Boolean(el)
    );
    if (!elements.length) return;

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        });
      },
      { rootMargin: '-42% 0px -42% 0px', threshold: 0.01 }
    );

    elements.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <ThemeProvider>
      <SmoothScrollProvider>
        <MagneticCursor />
        <Navbar activeSection={activeSection} />

        <main className="relative w-full overflow-x-clip">
          <HeroSection />
          <AboutSection />
          <ArchitectureCanvasSection />
          <WorkSection onSelectProject={setSelectedProject} />
          <ProductsSection onSelectProject={setSelectedProject} />
          <ContactSection />
        </main>

        <CaseStudyDrawer
          project={selectedProject}
          onClose={handleCloseDrawer}
        />
      </SmoothScrollProvider>
    </ThemeProvider>
  );
}

'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Layers, X } from 'lucide-react';
import { GitHubIcon } from '@/components/Icons';
import Magnet from '@/components/Magnet';
import ProjectVisualPreview, {
  JugaadMediaFrame,
} from '@/components/ProjectVisualPreview';
import { useSmoothScroll } from '@/components/SmoothScrollProvider';
import { useTheme } from '@/components/ThemeProvider';
import { type Project, statusLabel } from '@/data/portfolio';
import { ensureGsapRegistered, gsap, useGSAP } from '@/lib/gsap';

interface CaseStudyDrawerProps {
  project: Project | null;
  onClose: () => void;
}

export default function CaseStudyDrawer({
  project,
  onClose,
}: CaseStudyDrawerProps) {
  const { pause, resume } = useSmoothScroll();
  const { theme } = useTheme();
  const rootRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [gallerySelection, setGallerySelection] = useState<{
    projectId: string;
    index: number;
  }>({ projectId: '', index: 0 });

  useEffect(() => {
    if (!project) return undefined;
    pause();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      resume();
    };
  }, [project, onClose, pause, resume]);

  useGSAP(
    () => {
      ensureGsapRegistered();
      if (!project || !backdropRef.current || !panelRef.current) return;

      const reduced = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches;
      const isMobile = window.innerWidth < 768;

      if (reduced) {
        gsap.set(backdropRef.current, { opacity: 1 });
        gsap.set(panelRef.current, { xPercent: 0, yPercent: 0, opacity: 1 });
        return;
      }

      gsap.fromTo(
        backdropRef.current,
        { opacity: 0 },
        { opacity: 1, duration: 0.24, ease: 'power2.out' }
      );

      if (isMobile) {
        gsap.fromTo(
          panelRef.current,
          { yPercent: 100, xPercent: 0 },
          {
            yPercent: 0,
            xPercent: 0,
            duration: 0.42,
            ease: 'back.out(1.08)',
          }
        );
      } else {
        gsap.fromTo(
          panelRef.current,
          { xPercent: 100, yPercent: 0 },
          {
            xPercent: 0,
            yPercent: 0,
            duration: 0.36,
            ease: 'power3.out',
          }
        );
      }
    },
    { dependencies: [project?.id], scope: rootRef }
  );

  if (!project) return null;

  const gallery = project.gallery ?? [];
  const galleryIndex =
    gallerySelection.projectId === project.id ? gallerySelection.index : 0;
  const activeMedia = gallery[galleryIndex] ?? gallery[0] ?? null;

  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="case-study-title"
      data-theme-surface={theme}
      className="fixed inset-0 z-[85] flex items-end md:items-stretch md:justify-end"
    >
      {/* Backdrop */}
      <div
        ref={backdropRef}
        onClick={onClose}
        aria-hidden="true"
        className="absolute inset-0 bg-[var(--surface-backdrop)] backdrop-blur-sm cursor-pointer"
      />

      {/* Drawer / Mobile Bottom Sheet */}
      <div
        ref={panelRef}
        data-lenis-prevent
        className="relative z-10 flex max-h-[90svh] md:max-h-none w-full md:w-[min(92vw,700px)] flex-col overflow-y-auto rounded-t-3xl md:rounded-none md:border-l border-t md:border-t-0 border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink)] shadow-2xl will-change-transform"
      >
        {/* Mobile bottom-sheet drag indicator */}
        <div className="flex justify-center pt-3 md:hidden" aria-hidden="true">
          <div className="h-1 w-12 rounded-full bg-[var(--ink)]/25" />
        </div>

        {/* Sticky Drawer Header */}
        <div className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-[var(--hairline)] bg-[var(--surface-glass)] px-6 py-4 backdrop-blur-md">
          <div className="flex items-center gap-3 font-mono-tabular text-[11px] tracking-[0.16em] uppercase">
            <span style={{ color: project.accentColor ?? '#FF4D1C' }}>
              {project.index}
            </span>
            <span className="opacity-35">/</span>
            <span className="text-[var(--ink-secondary)]">{project.category}</span>
            <span className="hidden sm:inline opacity-35">·</span>
            <span className="hidden sm:inline text-[var(--ink-muted)]">
              {statusLabel(project)}
            </span>
          </div>

          <Magnet padding={20} magnetStrength={4} maxOffset={6}>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close case study"
              data-cursor="CLOSE"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--hairline-strong)] bg-[var(--surface-elevated)] text-[var(--ink)] transition-colors hover:border-[#FF4D1C] hover:bg-[#FF4D1C] hover:text-[#F4F2EC] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </Magnet>
        </div>

        {/* Drawer Content */}
        <div className="space-y-7 p-6 sm:p-8">
          {/* Title & Year */}
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1.5">
              <h2
                id="case-study-title"
                className="font-display text-4xl sm:text-5xl uppercase leading-[0.94] text-[var(--ink)]"
              >
                {project.title}
              </h2>
              <p className="text-sm sm:text-base font-medium text-[var(--ink-muted)]">
                {project.subtitle}
              </p>
            </div>

            {project.metric ? (
              <div className="rounded-xl border border-[var(--hairline)] bg-[var(--surface-card)] px-4 py-2.5 text-right">
                <div
                  className="font-display text-2xl leading-none"
                  style={{ color: project.accentColor ?? '#FF4D1C' }}
                >
                  {project.metric.value}
                </div>
                <div className="mt-1 font-mono-tabular text-[10px] tracking-[0.12em] uppercase text-[var(--ink-muted)]">
                  {project.metric.label}
                </div>
              </div>
            ) : null}
          </div>

          {/* Real Build Screenshot Gallery (Jugaad OS) OR Interactive System Telemetry Preview */}
          {activeMedia ? (
            <div className="space-y-3">
              <div className="aspect-[16/10] w-full">
                <JugaadMediaFrame
                  key={activeMedia.src}
                  src={activeMedia.src}
                  alt={`${project.title} — ${activeMedia.label}`}
                  kind={activeMedia.kind}
                  badge={activeMedia.label}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div
                  role="tablist"
                  aria-label="Running Windows build captures"
                  className="flex flex-wrap items-center gap-1.5"
                >
                  {gallery.map((item, idx) => {
                    const selected = idx === galleryIndex;
                    return (
                      <button
                        key={item.src}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() =>
                          setGallerySelection({
                            projectId: project.id,
                            index: idx,
                          })
                        }
                        className={`rounded-full border px-3 py-1 font-mono-tabular text-[10px] tracking-[0.12em] uppercase transition-colors cursor-pointer ${
                          selected
                            ? 'border-[#FF4D1C] bg-[#FF4D1C]/14 text-[#FF4D1C]'
                            : 'border-[var(--hairline)] bg-[var(--surface-card)] text-[var(--ink-muted)] hover:border-[var(--hairline-strong)] hover:text-[var(--ink)]'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
                <span className="font-mono-tabular text-[10px] tracking-[0.12em] uppercase text-[var(--ink-muted)]">
                  0{galleryIndex + 1} / 0{gallery.length}
                </span>
              </div>

              <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
                {activeMedia.caption}
              </p>
            </div>
          ) : (
            <div className="aspect-[16/10] w-full">
              <ProjectVisualPreview project={project} variant="drawer" />
            </div>
          )}

          {/* Summary */}
          <div className="space-y-2">
            <div className="font-mono-tabular text-[11px] tracking-[0.16em] uppercase text-[var(--ink-muted)]">
              SYSTEM BRIEF
            </div>
            <p className="text-sm sm:text-[15px] leading-relaxed text-[var(--ink-secondary)]">
              {project.summary}
            </p>
          </div>

          {/* Architecture Highlights */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 font-mono-tabular text-[11px] tracking-[0.16em] uppercase text-[var(--ink-muted)]">
              <Layers
                className="h-3.5 w-3.5"
                style={{ color: project.accentColor ?? '#FF4D1C' }}
                aria-hidden="true"
              />
              <span>ARCHITECTURE &amp; ENGINEERING NOTES</span>
            </div>
            <ul className="space-y-2.5">
              {project.architectureHighlights.map((highlight, idx) => (
                <li
                  key={highlight}
                  className="flex items-start gap-3 rounded-xl border border-[var(--hairline-subtle)] bg-[var(--surface-card)] px-4 py-3 text-sm leading-relaxed text-[var(--ink)]"
                >
                  <span
                    className="font-mono-tabular text-[11px] pt-0.5 shrink-0"
                    style={{ color: project.accentColor ?? '#FF4D1C' }}
                  >
                    0{idx + 1}
                  </span>
                  <span>{highlight}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Single-Line Monospace Tech Stack */}
          <div className="space-y-2">
            <div className="font-mono-tabular text-[11px] tracking-[0.16em] uppercase text-[var(--ink-muted)]">
              STACK &amp; PROTOCOLS
            </div>
            <p className="font-mono-tabular text-xs tracking-[0.06em] text-[var(--ink)]">
              {project.stack.join(' · ')}
            </p>
          </div>

          {/* Verified External Links — omitted cleanly when undefined */}
          {project.liveUrl || project.githubUrl ? (
            <div className="flex flex-wrap items-center gap-3 border-t border-[var(--hairline)] pt-6">
              {project.liveUrl ? (
                <Magnet padding={22} magnetStrength={4} maxOffset={7}>
                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noreferrer"
                    data-cursor="OPEN ↗"
                    className="inline-flex items-center gap-2 rounded-full bg-[#FF4D1C] px-5 py-2.5 text-xs font-semibold tracking-[0.1em] uppercase text-[#F4F2EC] transition-colors hover:bg-[#e54215]"
                  >
                    <span>Live Site</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                </Magnet>
              ) : null}

              {project.githubUrl ? (
                <Magnet padding={22} magnetStrength={4} maxOffset={7}>
                  <a
                    href={project.githubUrl}
                    target="_blank"
                    rel="noreferrer"
                    data-cursor="OPEN ↗"
                    className="inline-flex items-center gap-2 rounded-full border border-[var(--hairline-strong)] bg-[var(--surface-invert)] px-5 py-2.5 text-xs font-semibold tracking-[0.1em] uppercase text-[var(--ink-invert)] transition-colors hover:border-[#FF4D1C] hover:bg-[#FF4D1C] hover:text-[#F4F2EC]"
                  >
                    <GitHubIcon className="h-3.5 w-3.5" />
                    <span>GitHub</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </Magnet>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

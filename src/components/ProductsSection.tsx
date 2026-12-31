'use client';

import { useCallback, useRef } from 'react';
import Image from 'next/image';
import { ArrowUpRight, Layers } from 'lucide-react';
import { GitHubIcon } from '@/components/Icons';
import Magnet from '@/components/Magnet';
import SpotlightCard from '@/components/SpotlightCard';
import { useTheme } from '@/components/ThemeProvider';
import { featuredProducts, type Project, statusLabel } from '@/data/portfolio';
import { ensureGsapRegistered, gsap, useGSAP } from '@/lib/gsap';

interface ProductsSectionProps {
  onSelectProject: (project: Project) => void;
}

function viewportPathLabel(project: Project): string {
  if (project.id === 'start-up') return 'sys://start-up.continuity';
  if (project.id === 'notch-site') return 'ssg://notch-site.islands';
  return `sys://${project.id}.arch`;
}

export default function ProductsSection({
  onSelectProject,
}: ProductsSectionProps) {
  const { theme } = useTheme();
  const sectionRef = useRef<HTMLElement>(null);
  const schematicLayerRefs = useRef<Array<HTMLDivElement | null>>([]);

  useGSAP(
    () => {
      ensureGsapRegistered();
      const section = sectionRef.current;
      if (!section) return;
      const reduced = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches;
      if (reduced) return;

      gsap.from(section.querySelectorAll('[data-product-card]'), {
        y: 30,
        opacity: 0,
        duration: 0.68,
        stagger: 0.12,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: section,
          start: 'top 78%',
          once: true,
        },
      });
    },
    { scope: sectionRef }
  );

  // Subtle hover micro-parallax on the framed schematic viewport
  const handleSchematicMove = useCallback(
    (idx: number, e: React.MouseEvent<HTMLDivElement>) => {
      if (
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        return;
      }
      const layer = schematicLayerRefs.current[idx];
      if (!layer) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;

      gsap.to(layer, {
        x: nx * -8,
        y: ny * -5,
        scale: 1.045,
        duration: 0.4,
        ease: 'power2.out',
        overwrite: 'auto',
      });
    },
    []
  );

  const handleSchematicLeave = useCallback((idx: number) => {
    const layer = schematicLayerRefs.current[idx];
    if (!layer) return;
    gsap.to(layer, {
      x: 0,
      y: 0,
      scale: 1,
      duration: 0.55,
      ease: 'power3.out',
      overwrite: 'auto',
    });
  }, []);

  return (
    <section
      id="products"
      ref={sectionRef}
      data-theme-surface={theme}
      className="relative w-full scroll-mt-24 bg-[var(--surface)] text-[var(--ink)] border-t border-[var(--hairline)] pt-32 pb-24 md:pt-40 sm:pb-32 overflow-x-clip"
    >
      {/* Subtle architectural hairline backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-arch-grid opacity-45"
      />

      <div className="relative z-10 mx-auto max-w-[1440px] px-5 sm:px-10">
        {/* Clear, unclipped Section Header */}
        <div className="flex flex-col gap-5 border-b border-[var(--hairline)] pb-10 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 font-mono-tabular text-[11px] tracking-[0.18em] uppercase text-[var(--ink-muted)]">
              <span className="font-semibold text-[#FF4D1C]">05</span>
              <span>/</span>
              <span>FLAGSHIP PRODUCTS</span>
              <span className="opacity-35">·</span>
              <span>0{featuredProducts.length} SURFACES</span>
            </div>
            <h2 className="font-display text-[clamp(2.8rem,5.5vw,4.75rem)] uppercase leading-[0.92] text-[var(--ink)]">
              Product Surfaces
            </h2>
          </div>

          <p className="max-w-md text-sm sm:text-[15px] leading-relaxed text-[var(--ink-secondary)]">
            Independent software products and dedicated web showcases engineered
            for native speed and clean architectural separation.
          </p>
        </div>

        {/* Equal-Height Interactive Bento Product Showcases */}
        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-7">
          {featuredProducts.map((product, idx) => (
            <div
              key={product.id}
              data-product-card
              className="flex h-full flex-col"
            >
              <SpotlightCard
                theme={theme}
                spotlightColor="#FF4D1C"
                intensity={0.16}
                borderGlow={0.85}
                shape="beam"
                spotlightSize={440}
                className="group/card flex h-full flex-col justify-between overflow-hidden rounded-2xl"
              >
                {/* Top Card Content */}
                <div className="flex flex-1 flex-col p-6 sm:p-7">
                  {/* Crisp Index / Status / Category Header Strip */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-5">
                    <div className="flex items-center gap-2.5 font-mono-tabular text-[11px] tracking-[0.15em] uppercase">
                      <span className="inline-flex items-center gap-2 font-semibold text-[#FF4D1C]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D1C]" />
                        {product.index} {'//'} {statusLabel(product)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 font-mono-tabular text-[10px] tracking-[0.14em] uppercase">
                      <span className="rounded-full border border-[var(--hairline)] bg-[var(--surface)] px-2.5 py-0.5 text-[var(--ink-secondary)]">
                        {product.category}
                      </span>
                      <span className="text-[var(--ink-muted)]">
                        {product.year}
                      </span>
                    </div>
                  </div>

                  {/* Framed Interactive Schematic Viewport Bezel */}
                  {product.image ? (
                    <div
                      onClick={() => onSelectProject(product)}
                      onMouseMove={(e) => handleSchematicMove(idx, e)}
                      onMouseLeave={() => handleSchematicLeave(idx)}
                      data-cursor="VIEW CASE ↗"
                      className="group/viewport relative overflow-hidden rounded-xl border border-[var(--hairline-strong)] bg-[#0C0E13] cursor-pointer shadow-[0_20px_44px_-24px_rgba(0,0,0,0.45)]"
                    >
                      {/* Hardware / Bezel Top Bar */}
                      <div className="flex items-center justify-between border-b border-[#F4F2EC]/10 bg-[#12151C] px-3.5 py-2">
                        <div className="flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-full bg-[#FF4D1C]" />
                          <span className="h-2 w-2 rounded-full bg-[#F4F2EC]/22" />
                          <span className="h-2 w-2 rounded-full bg-[#F4F2EC]/22" />
                        </div>
                        <span className="font-mono-tabular text-[10px] tracking-[0.14em] text-[#9AA0B0]">
                          {viewportPathLabel(product)}
                        </span>
                        {product.metric ? (
                          <span className="font-mono-tabular text-[10px] font-semibold tracking-[0.12em] uppercase text-[#FF4D1C]">
                            {product.metric.value} {product.metric.label}
                          </span>
                        ) : (
                          <span className="w-4" />
                        )}
                      </div>

                      {/* Micro-Parallax Diagram Stage */}
                      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0E1016]">
                        <div
                          ref={(el) => {
                            schematicLayerRefs.current[idx] = el;
                          }}
                          className="relative h-full w-full will-change-transform"
                        >
                          <Image
                            src={product.image}
                            alt={`${product.title} architecture schematic`}
                            fill
                            sizes="(max-width: 1024px) 92vw, 640px"
                            className="object-cover"
                          />
                        </div>

                        {/* Animated Ember Accent Scan Highlight & Reticle Corners on Hover */}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover/viewport:opacity-100"
                        >
                          <span className="absolute left-3 top-3 h-3.5 w-3.5 border-l-[1.5px] border-t-[1.5px] border-[#FF4D1C]" />
                          <span className="absolute right-3 top-3 h-3.5 w-3.5 border-r-[1.5px] border-t-[1.5px] border-[#FF4D1C]" />
                          <span className="absolute bottom-3 left-3 h-3.5 w-3.5 border-b-[1.5px] border-l-[1.5px] border-[#FF4D1C]" />
                          <span className="absolute bottom-3 right-3 h-3.5 w-3.5 border-b-[1.5px] border-r-[1.5px] border-[#FF4D1C]" />

                          {/* Subtle Ember sheen along top diagram bezel */}
                          <span className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#FF4D1C]/80 to-transparent" />
                        </div>

                        {/* Bottom Hover Inspection Telemetry Pill */}
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-[#0A0B0E]/88 via-[#0A0B0E]/35 to-transparent px-4 py-3 opacity-0 transition-opacity duration-300 group-hover/viewport:opacity-100">
                          <span className="inline-flex items-center gap-1.5 font-mono-tabular text-[10px] tracking-[0.14em] uppercase text-[#F4F2EC]">
                            <Layers
                              className="h-3 w-3 text-[#FF4D1C]"
                              aria-hidden="true"
                            />
                            <span>Architecture Brief</span>
                          </span>
                          <span className="font-mono-tabular text-[10px] font-semibold tracking-[0.14em] uppercase text-[#FF4D1C]">
                            Inspect System ↗
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : null}

                  {/* Editorial Product Description */}
                  <div className="mt-6 space-y-2">
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="font-display text-4xl sm:text-[2.95rem] uppercase leading-[0.94] text-[var(--ink)] transition-colors duration-200 group-hover/card:text-[#FF4D1C]">
                        {product.title}
                      </h3>
                    </div>
                    <p className="text-sm font-medium text-[var(--ink-muted)]">
                      {product.subtitle}
                    </p>
                    <p className="pt-1 text-sm leading-relaxed text-[var(--ink-secondary)]">
                      {product.summary}
                    </p>
                  </div>

                  {/* Architecture Highlights */}
                  <ul className="mt-5 space-y-2 border-t border-[var(--hairline)] pt-4">
                    {product.architectureHighlights.slice(0, 3).map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 text-xs leading-relaxed text-[var(--ink-secondary)]"
                      >
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FF4D1C]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>

                  {/* Compact Stack Badges */}
                  <div className="mt-5 flex flex-wrap gap-1.5">
                    {product.stack.slice(0, 5).map((tech) => (
                      <span
                        key={tech}
                        className="rounded-md border border-[var(--hairline)] bg-[var(--chip-bg)] px-2.5 py-1 font-mono-tabular text-[10px] text-[var(--ink-secondary)]"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Equal-Height Aligned Footer Action Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline)] bg-[var(--surface-elevated)]/55 px-6 py-4 sm:px-7">
                  <Magnet padding={20} magnetStrength={4} maxOffset={7}>
                    <button
                      type="button"
                      onClick={() => onSelectProject(product)}
                      data-cursor="VIEW CASE ↗"
                      className="inline-flex items-center gap-2 rounded-full bg-[var(--surface-invert)] px-4 py-2 font-mono-tabular text-[11px] font-semibold tracking-[0.12em] uppercase text-[var(--ink-invert)] transition-colors hover:bg-[#FF4D1C] hover:text-[#F4F2EC] cursor-pointer"
                    >
                      <span>Inspect System</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </Magnet>

                  <div className="flex items-center gap-2.5">
                    {product.liveUrl ? (
                      <Magnet padding={18} magnetStrength={4} maxOffset={6}>
                        <a
                          href={product.liveUrl}
                          target="_blank"
                          rel="noreferrer"
                          data-cursor="VISIT ↗"
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#FF4D1C] px-4 py-2 font-mono-tabular text-[11px] font-medium uppercase tracking-[0.12em] text-[#F4F2EC] transition-opacity hover:opacity-90"
                        >
                          <span>Live</span>
                          <ArrowUpRight
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        </a>
                      </Magnet>
                    ) : null}

                    {product.githubUrl ? (
                      <Magnet padding={18} magnetStrength={4} maxOffset={6}>
                        <a
                          href={product.githubUrl}
                          target="_blank"
                          rel="noreferrer"
                          data-cursor="VISIT ↗"
                          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hairline-strong)] bg-[var(--surface)] px-3.5 py-2 font-mono-tabular text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--ink)] transition-colors hover:border-[#FF4D1C] hover:text-[#FF4D1C]"
                        >
                          <GitHubIcon className="h-3.5 w-3.5" />
                          <span>GitHub</span>
                          <ArrowUpRight
                            className="h-3 w-3"
                            aria-hidden="true"
                          />
                        </a>
                      </Magnet>
                    ) : null}
                  </div>
                </div>
              </SpotlightCard>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

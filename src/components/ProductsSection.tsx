'use client';

import { useRef } from 'react';
import dynamic from 'next/dynamic';
import { ArrowUpRight } from 'lucide-react';
import { GitHubIcon } from '@/components/Icons';
import Magnet from '@/components/Magnet';
import NotchSandboxPreview from '@/components/NotchSandboxPreview';
import ProjectVisualPreview from '@/components/ProjectVisualPreview';
import { useTheme } from '@/components/ThemeProvider';
import { featuredProducts, type Project } from '@/data/portfolio';
import { ensureGsapRegistered, gsap, useGSAP } from '@/lib/gsap';

const ContinuityStageCanvas = dynamic(
  () => import('@/components/ContinuityStageCanvas'),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-[#090B10]">
        <span className="font-mono-tabular text-[10px] tracking-[0.16em] uppercase text-[#7E869B]">
          LOADING STAGE…
        </span>
      </div>
    ),
  }
);

interface ProductsSectionProps {
  onSelectProject: (project: Project) => void;
}

function stageEyebrow(project: Project): string {
  if (project.id === 'jugaad-os') return '01 / FLAGSHIP';
  if (project.id === 'jugaad-os-web') return '02 / WEB SHOWCASE';
  return `${project.index} / ${project.category.toUpperCase()}`;
}

export default function ProductsSection({
  onSelectProject,
}: ProductsSectionProps) {
  const { theme } = useTheme();
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      ensureGsapRegistered();
      const section = sectionRef.current;
      if (!section) return;
      const reduced = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches;
      if (reduced) return;

      section
        .querySelectorAll<HTMLElement>('[data-product-stage]')
        .forEach((stageEl) => {
          gsap.from(stageEl, {
            y: 30,
            opacity: 0,
            duration: 0.68,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: stageEl,
              start: 'top 85%',
              once: true,
            },
          });
        });
    },
    { scope: sectionRef }
  );

  return (
    <section
      id="products"
      ref={sectionRef}
      data-theme-surface={theme}
      className="relative w-full scroll-mt-24 bg-[var(--surface)] text-[var(--ink)] border-t border-[var(--hairline)] pt-28 pb-24 md:pt-36 sm:pb-32 overflow-x-clip"
    >
      {/* Subtle architectural hairline backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-arch-grid opacity-40"
      />

      <div className="relative z-10 mx-auto max-w-[1440px] px-5 sm:px-10">
        {/* Disciplined Hardware-Style Section Header */}
        <div className="flex flex-col gap-5 border-b border-[var(--hairline)] pb-10 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 font-mono-tabular text-[11px] tracking-[0.18em] uppercase text-[var(--ink-muted)]">
              <span className="font-semibold text-[#FF4D1C]">05</span>
              <span>/</span>
              <span>PRODUCT SURFACES</span>
            </div>
            <h2 className="font-display text-[clamp(2.8rem,5.5vw,4.75rem)] uppercase leading-[0.92] text-[var(--ink)]">
              Product Surfaces
            </h2>
          </div>

          <p className="max-w-md text-sm sm:text-[15px] leading-relaxed text-[var(--ink-secondary)]">
            Native Windows desktop runtime and decoupled static storefront—built
            for predictable memory ceilings, encrypted local continuity, and
            fast first paint.
          </p>
        </div>

        {/* Two Clean Architectural Stages (Zero Fake Window Chrome) */}
        <div className="mt-12 flex flex-col gap-12 lg:gap-16">
          {featuredProducts.map((product, idx) => {
            const reverseOnDesktop = idx % 2 === 1;
            const specs = product.architectureHighlights.slice(0, 3);

            return (
              <article
                key={product.id}
                data-product-stage
                className="grid grid-cols-1 gap-8 rounded-2xl border border-black/10 dark:border-white/10 bg-[var(--surface-card)]/75 p-4 sm:p-6 lg:grid-cols-12 lg:items-stretch lg:gap-10 lg:p-7"
              >
                {/* Clean Ultra-Thin Hairline Interactive Viewport (7-8 Cols) */}
                <div
                  className={`lg:col-span-7 xl:col-span-8 flex flex-col ${
                    reverseOnDesktop ? 'order-1 lg:order-2' : 'order-1'
                  }`}
                >
                  <div className="relative h-[360px] sm:h-[430px] lg:h-full lg:min-h-[470px] w-full overflow-hidden rounded-xl border border-black/10 dark:border-white/10 bg-[#090B10]">
                    {product.id === 'jugaad-os' ? (
                      <ContinuityStageCanvas theme={theme} />
                    ) : product.id === 'jugaad-os-web' ? (
                      <NotchSandboxPreview theme={theme} />
                    ) : (
                      <div
                        onClick={() => onSelectProject(product)}
                        className="h-full w-full cursor-pointer"
                      >
                        <ProjectVisualPreview project={product} />
                      </div>
                    )}
                  </div>
                </div>

                {/* Stripped-Down Linear / Apple-Style Editorial Rail (4-5 Cols) */}
                <div
                  className={`flex flex-col justify-between py-1 sm:py-2 lg:col-span-5 xl:col-span-4 ${
                    reverseOnDesktop ? 'order-2 lg:order-1' : 'order-2'
                  }`}
                >
                  <div className="space-y-6">
                    {/* Eyebrow + Year */}
                    <div className="flex items-center justify-between border-b border-[var(--hairline)] pb-4 font-mono-tabular text-[11px] tracking-[0.16em] uppercase">
                      <span className="inline-flex items-center gap-2 font-semibold text-[#FF4D1C]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D1C]" />
                        <span>{stageEyebrow(product)}</span>
                      </span>
                      <span className="text-[var(--ink-muted)]">
                        {product.year}
                      </span>
                    </div>

                    {/* Title, Subtitle & Tight 2-Line Senior Pitch */}
                    <div className="space-y-2.5">
                      <h3 className="font-display text-4xl sm:text-[3.35rem] uppercase leading-[0.92] text-[var(--ink)]">
                        {product.title}
                      </h3>
                      <p className="text-sm font-medium text-[var(--ink-muted)]">
                        {product.subtitle}
                      </p>
                      <p className="pt-1 text-sm leading-relaxed text-[var(--ink-secondary)]">
                        {product.summary}
                      </p>
                    </div>

                    {/* 3 Crisp Single-Line Engineering Specs */}
                    <ul className="space-y-2.5 border-t border-[var(--hairline)] pt-5">
                      {specs.map((spec) => (
                        <li
                          key={spec}
                          className="flex items-start gap-2.5 text-xs sm:text-[13px] leading-snug text-[var(--ink-secondary)]"
                        >
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FF4D1C]" />
                          <span>{spec}</span>
                        </li>
                      ))}
                    </ul>

                    {/* Single Clean 1-Line Monospace Stack */}
                    <p className="border-t border-[var(--hairline-subtle)] pt-4 font-mono-tabular text-[11px] tracking-[0.06em] text-[var(--ink-muted)]">
                      {product.stack.join(' · ')}
                    </p>
                  </div>

                  {/* Aligned Editorial Action Row */}
                  <div className="mt-8 flex flex-wrap items-center gap-2.5 border-t border-[var(--hairline)] pt-5">
                    {product.liveUrl ? (
                      <Magnet padding={18} magnetStrength={4} maxOffset={6}>
                        <a
                          href={product.liveUrl}
                          target="_blank"
                          rel="noreferrer"
                          data-cursor="VISIT ↗"
                          className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-invert)] px-4 py-2.5 font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-invert)] transition-colors hover:bg-[#FF4D1C] hover:text-[#F4F2EC]"
                        >
                          <span>Live Site</span>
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
                          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hairline-strong)] bg-[var(--surface)] px-4 py-2.5 font-mono-tabular text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--ink)] transition-colors hover:border-[#FF4D1C] hover:text-[#FF4D1C]"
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

                    <Magnet padding={18} magnetStrength={4} maxOffset={6}>
                      <button
                        type="button"
                        onClick={() => onSelectProject(product)}
                        data-cursor="VIEW CASE ↗"
                        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hairline)] px-3.5 py-2.5 font-mono-tabular text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--ink-secondary)] transition-colors hover:border-[var(--hairline-strong)] hover:text-[var(--ink)] cursor-pointer"
                      >
                        <span>Inspect</span>
                        <ArrowUpRight
                          className="h-3 w-3"
                          aria-hidden="true"
                        />
                      </button>
                    </Magnet>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

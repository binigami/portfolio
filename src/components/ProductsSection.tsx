'use client';

import { useRef } from 'react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';
import { GitHubIcon } from '@/components/Icons';
import Magnet from '@/components/Magnet';
import NotchSandboxPreview from '@/components/NotchSandboxPreview';
import SpotlightCard from '@/components/SpotlightCard';
import { useTheme } from '@/components/ThemeProvider';
import { featuredProducts, type Project, statusLabel } from '@/data/portfolio';
import { ensureGsapRegistered, gsap, useGSAP } from '@/lib/gsap';

const ContinuityStageCanvas = dynamic(
  () => import('@/components/ContinuityStageCanvas'),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-[#0A0C12]">
        <span className="font-mono-tabular text-[10px] tracking-[0.18em] uppercase text-[#8A92A6]">
          LOADING 3D CONTINUITY STAGE…
        </span>
      </div>
    ),
  }
);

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
            y: 34,
            opacity: 0,
            duration: 0.72,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: stageEl,
              start: 'top 84%',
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
              <span>0{featuredProducts.length} CINEMA STAGES</span>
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

        {/* Two Full-Width Stacked Cinema Showcase Modules */}
        <div className="mt-10 flex flex-col gap-8 lg:gap-10">
          {featuredProducts.map((product, idx) => {
            // Stage 01: Panoramic 3D Viewport Left (7-8 cols) + Spec Rail Right (4-5 cols)
            // Stage 02: Spec Rail Left (4-5 cols) + Living Desktop Viewport Right (7-8 cols)
            const reverseOnDesktop = idx % 2 === 1;

            return (
              <div key={product.id} data-product-stage>
                <SpotlightCard
                  theme={theme}
                  spotlightColor="#FF4D1C"
                  intensity={0.14}
                  borderGlow={0.85}
                  shape="beam"
                  spotlightSize={520}
                  className="group/card overflow-hidden rounded-2xl"
                >
                  <div className="grid grid-cols-1 lg:grid-cols-12">
                    {/* Panoramic Live Showcase Viewport (7-8 Columns) */}
                    <div
                      className={`p-4 sm:p-6 lg:col-span-7 xl:col-span-8 flex flex-col ${
                        reverseOnDesktop
                          ? 'order-1 lg:order-2 lg:pl-0'
                          : 'order-1 lg:pr-0'
                      }`}
                    >
                      <div className="group/viewport relative flex flex-1 flex-col overflow-hidden rounded-xl border border-[var(--hairline-strong)] bg-[#0A0C12] shadow-[0_24px_56px_-28px_rgba(0,0,0,0.62)]">
                        {/* Hardware Bezel Top Strip */}
                        <div className="flex items-center justify-between border-b border-[#F4F2EC]/10 bg-[#12151C] px-4 py-2.5">
                          <div className="flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-[#FF4D1C]" />
                            <span className="h-2 w-2 rounded-full bg-[#F4F2EC]/22" />
                            <span className="h-2 w-2 rounded-full bg-[#F4F2EC]/22" />
                          </div>
                          <span className="truncate px-2 font-mono-tabular text-[10px] tracking-[0.14em] text-[#9AA0B0]">
                            {viewportPathLabel(product)}
                          </span>
                          {product.metric ? (
                            <span className="shrink-0 font-mono-tabular text-[10px] font-semibold tracking-[0.12em] uppercase text-[#FF4D1C]">
                              {product.metric.value} {product.metric.label}
                            </span>
                          ) : (
                            <span className="w-4" />
                          )}
                        </div>

                        {/* Panoramic Interactive Stage Height */}
                        <div className="relative h-[370px] sm:h-[430px] lg:h-full lg:min-h-[480px] w-full overflow-hidden bg-[#0A0C12]">
                          {product.id === 'start-up' ? (
                            <ContinuityStageCanvas theme={theme} />
                          ) : product.id === 'notch-site' ? (
                            <NotchSandboxPreview theme={theme} />
                          ) : product.image ? (
                            <div
                              onClick={() => onSelectProject(product)}
                              data-cursor="VIEW CASE ↗"
                              className="relative h-full w-full cursor-pointer"
                            >
                              <Image
                                src={product.image}
                                alt={`${product.title} architecture schematic`}
                                fill
                                sizes="(max-width: 1024px) 92vw, 900px"
                                className="object-cover"
                              />
                            </div>
                          ) : null}

                          {/* Subtle Ember top-edge sheen on viewport hover */}
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-0 top-0 z-20 h-px bg-gradient-to-r from-transparent via-[#FF4D1C]/80 to-transparent opacity-0 transition-opacity duration-300 group-hover/viewport:opacity-100"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Crisp Editorial Spec & CTA Rail (4-5 Columns) */}
                    <div
                      className={`flex flex-col justify-between p-6 sm:p-8 lg:col-span-5 xl:col-span-4 ${
                        reverseOnDesktop ? 'order-2 lg:order-1' : 'order-2'
                      }`}
                    >
                      <div className="space-y-6">
                        {/* Stage Index / Status / Year Metadata */}
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hairline)] pb-4">
                          <span className="inline-flex items-center gap-2 font-mono-tabular text-[11px] font-semibold tracking-[0.15em] uppercase text-[#FF4D1C]">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D1C]" />
                            {product.index} {'//'} {statusLabel(product)}
                          </span>

                          <div className="flex items-center gap-2 font-mono-tabular text-[10px] tracking-[0.14em] uppercase">
                            <span className="rounded-full border border-[var(--hairline)] bg-[var(--surface)] px-2.5 py-0.5 text-[var(--ink-secondary)]">
                              {product.category}
                            </span>
                            <span className="text-[var(--ink-muted)]">
                              {product.year}
                            </span>
                          </div>
                        </div>

                        {/* Product Title & Editorial Summary */}
                        <div className="space-y-2.5">
                          <h3 className="font-display text-4xl sm:text-[3.35rem] uppercase leading-[0.92] text-[var(--ink)] transition-colors duration-200 group-hover/card:text-[#FF4D1C]">
                            {product.title}
                          </h3>
                          <p className="text-sm font-medium text-[var(--ink-muted)]">
                            {product.subtitle}
                          </p>
                          <p className="pt-1 text-sm sm:text-[15px] leading-relaxed text-[var(--ink-secondary)]">
                            {product.summary}
                          </p>
                        </div>

                        {/* Full Architecture Highlights */}
                        <ul className="space-y-2.5 border-t border-[var(--hairline)] pt-5">
                          {product.architectureHighlights.map((item) => (
                            <li
                              key={item}
                              className="flex items-start gap-2.5 text-xs sm:text-[13px] leading-relaxed text-[var(--ink-secondary)]"
                            >
                              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FF4D1C]" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>

                        {/* Complete Tech Stack Badges */}
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {product.stack.map((tech) => (
                            <span
                              key={tech}
                              className="rounded-md border border-[var(--hairline)] bg-[var(--chip-bg)] px-2.5 py-1 font-mono-tabular text-[10px] text-[var(--ink-secondary)]"
                            >
                              {tech}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Aligned Footer CTA Strip */}
                      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline)] pt-5">
                        <Magnet padding={20} magnetStrength={4} maxOffset={7}>
                          <button
                            type="button"
                            onClick={() => onSelectProject(product)}
                            data-cursor="VIEW CASE ↗"
                            className="inline-flex items-center gap-2 rounded-full bg-[var(--surface-invert)] px-4 py-2.5 font-mono-tabular text-[11px] font-semibold tracking-[0.12em] uppercase text-[var(--ink-invert)] transition-colors hover:bg-[#FF4D1C] hover:text-[#F4F2EC] cursor-pointer"
                          >
                            <span>Inspect System</span>
                            <ArrowUpRight
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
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
                                className="inline-flex items-center gap-1.5 rounded-full bg-[#FF4D1C] px-4 py-2.5 font-mono-tabular text-[11px] font-medium uppercase tracking-[0.12em] text-[#F4F2EC] transition-opacity hover:opacity-90"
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
                                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hairline-strong)] bg-[var(--surface)] px-3.5 py-2.5 font-mono-tabular text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--ink)] transition-colors hover:border-[#FF4D1C] hover:text-[#FF4D1C]"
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
                    </div>
                  </div>
                </SpotlightCard>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

'use client';

/*
 * Hairline-framed visual previews for Section 04 / ENGINEERED SYSTEMS & CaseStudyDrawer.
 * Every system renders either verified Windows screenshots (with resilient architectural
 * fallback if the file is not yet dropped into public/images/) or a bespoke interactive
 * React/SVG technical telemetry preview.
 */

import { useState } from 'react';
import { type Project } from '@/data/portfolio';

interface ProjectVisualPreviewProps {
  project: Project;
  variant?: 'card' | 'drawer';
  className?: string;
}

interface JugaadMediaFrameProps {
  src: string;
  alt: string;
  kind: 'desktop' | 'pill' | 'taskbar';
  badge?: string;
  skinBorderClass?: string;
  className?: string;
}

/**
 * Resilient screenshot renderer for Jugaad OS captures.
 * Renders the real `/images/jugaad-os-*` image via native <img> with object-cover.
 * If the asset is missing or fails to load, falls back cleanly to an architectural
 * Windows shell SVG render so no broken image icon can ever appear.
 */
export function JugaadMediaFrame({
  src,
  alt,
  kind,
  badge,
  skinBorderClass = 'border-white/12',
  className = '',
}: JugaadMediaFrameProps) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={`relative h-full w-full overflow-hidden rounded-xl border bg-[#070A10] ${skinBorderClass} ${className}`}
    >
      {!failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          loading="lazy"
          onError={() => setFailed(true)}
          className={`h-full w-full transition-transform duration-500 ease-out group-hover:scale-[1.03] ${
            kind === 'taskbar' ? 'object-contain p-3' : 'object-cover'
          }`}
        />
      ) : (
        <JugaadArchitecturalFallback kind={kind} />
      )}

      {/* Subtle architectural edge vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_54%,rgba(5,7,11,0.62)_100%)]"
      />

      {badge ? (
        <span className="pointer-events-none absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-md border border-white/14 bg-[#080B12]/82 px-2.5 py-1 font-mono-tabular text-[9px] font-medium tracking-[0.14em] uppercase text-[#F4F2EC] backdrop-blur-md">
          <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D1C]" />
          <span>{badge}</span>
        </span>
      ) : null}
    </div>
  );
}

function JugaadArchitecturalFallback({
  kind,
}: {
  kind: 'desktop' | 'pill' | 'taskbar';
}) {
  if (kind === 'pill') {
    return (
      <div className="relative flex h-full w-full flex-col items-center justify-center bg-[#080B12] p-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-35"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(244,242,236,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(244,242,236,0.06) 1px, transparent 1px)',
            backgroundSize: '26px 26px',
          }}
        />
        <div className="relative z-10 w-full max-w-[330px] rounded-2xl border border-white/15 bg-[#0F131D]/95 p-3.5 shadow-[0_24px_48px_-14px_rgba(0,0,0,0.9)]">
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <span className="inline-flex items-center gap-1.5 font-mono-tabular text-[9px] tracking-[0.14em] uppercase text-[#F4F2EC]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D1C]" />
              JUGAAD OS · NOTCH HUD
            </span>
            <span className="font-mono-tabular text-[8.5px] text-[#8E96AA]">
              WIN32 OVERLAY
            </span>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-1.5 font-mono-tabular text-[8.5px] uppercase tracking-[0.1em]">
            {['SHELF', 'CLIPBOARD', 'OCR', 'PIN SNIP', 'DROPPER', 'RULER'].map(
              (mod, i) => (
                <div
                  key={mod}
                  className={`rounded-lg border px-2 py-2 text-center ${
                    i === 0
                      ? 'border-[#FF4D1C]/65 bg-[#FF4D1C]/15 text-[#F4F2EC]'
                      : 'border-white/10 bg-[#141926] text-[#B8BDCB]'
                  }`}
                >
                  {mod}
                </div>
              )
            )}
          </div>
        </div>
      </div>
    );
  }

  if (kind === 'taskbar') {
    return (
      <div className="relative flex h-full w-full flex-col justify-end bg-[#080B12] p-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 70% 55% at 50% 85%, rgba(255,77,28,0.16) 0%, transparent 72%)',
          }}
        />
        <div className="relative z-10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 rounded-full border border-white/14 bg-[#111520]/92 px-3 py-1.5 font-mono-tabular text-[9px] text-[#CFD5E2]">
            <span className="h-2 w-2 rounded-full bg-[#FF4D1C]" />
            <span>WIN32</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-full border border-white/15 bg-[#111520]/95 px-4 py-2">
            {[0, 1, 2, 3, 4].map((slot) => (
              <span
                key={slot}
                className={`h-2.5 rounded-full ${
                  slot === 2 ? 'w-7 bg-[#FF4D1C]' : 'w-2.5 bg-white/25'
                }`}
              />
            ))}
          </div>
          <div className="rounded-full border border-white/14 bg-[#111520]/92 px-3 py-1.5 font-mono-tabular text-[9px] text-[#94A3B8]">
            LAN · GCM
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex h-full w-full flex-col justify-between bg-[#070A10] p-4">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-35"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(244,242,236,0.055) 1px, transparent 1px), linear-gradient(to bottom, rgba(244,242,236,0.055) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 65% 45% at 50% 0%, rgba(255,77,28,0.22) 0%, transparent 70%)',
        }}
      />

      {/* Top-edge Living Pill */}
      <div className="relative z-10 mx-auto flex items-center gap-2 rounded-full border border-[#FF4D1C]/50 bg-[#0D111A]/95 px-3.5 py-1.5 font-mono-tabular text-[8.5px] tracking-[0.12em] uppercase text-[#F4F2EC]">
        <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D1C]" />
        <span>SHELF</span>
        <span className="text-white/25">·</span>
        <span className="text-[#B8BDCB]">CLIPBOARD</span>
        <span className="text-white/25">·</span>
        <span className="text-[#B8BDCB]">OCR</span>
        <span className="text-white/25">·</span>
        <span className="text-[#B8BDCB]">SNIP</span>
      </div>

      {/* Desktop Surface: Modular Widgets + Radial Dock */}
      <div className="relative z-10 grid grid-cols-12 gap-2.5 px-1">
        <div className="col-span-5 rounded-lg border border-white/10 bg-[#10141F]/88 p-2.5 space-y-1.5">
          <div className="font-mono-tabular text-[8px] uppercase tracking-[0.14em] text-[#8E96AA]">
            CONTINUITY LINK
          </div>
          <div className="font-mono-tabular text-[10px] font-semibold text-[#F4F2EC]">
            PC ↔ ANDROID
          </div>
          <div className="font-mono-tabular text-[8px] text-[#FF4D1C]">
            AES-256-GCM · LAN
          </div>
        </div>
        <div className="col-span-4 flex items-center justify-center rounded-lg border border-white/10 bg-[#10141F]/88 p-2">
          <svg viewBox="0 0 64 64" className="h-12 w-12" aria-hidden="true">
            <circle
              cx="32"
              cy="32"
              r="24"
              fill="none"
              stroke="rgba(244,242,236,0.18)"
              strokeDasharray="4 4"
            />
            <circle
              cx="32"
              cy="32"
              r="11"
              fill="rgba(255,77,28,0.16)"
              stroke="#FF4D1C"
              strokeWidth="1.2"
            />
            {[0, 60, 120, 180, 240, 300].map((deg) => {
              const rad = (deg * Math.PI) / 180;
              return (
                <circle
                  key={deg}
                  cx={32 + Math.cos(rad) * 20}
                  cy={32 + Math.sin(rad) * 20}
                  r="2.4"
                  fill={deg === 0 ? '#FF4D1C' : '#CFD5E2'}
                />
              );
            })}
          </svg>
        </div>
        <div className="col-span-3 rounded-lg border border-white/10 bg-[#10141F]/88 p-2.5 flex flex-col justify-between font-mono-tabular text-[8px] text-[#8E96AA]">
          <span>RAM</span>
          <span className="text-[11px] font-semibold text-[#F4F2EC]">68 MB</span>
          <span className="text-[#10B981]">8 GB OK</span>
        </div>
      </div>

      {/* Bottom Segmented Floating Taskbar */}
      <div className="relative z-10 flex items-center justify-between gap-2">
        <div className="rounded-full border border-white/12 bg-[#0E121C]/90 px-2.5 py-1 font-mono-tabular text-[8px] text-[#94A3B8]">
          TAURI · RUST
        </div>
        <div className="flex items-center gap-1.5 rounded-full border border-white/14 bg-[#0E121C]/95 px-3 py-1.5">
          {[0, 1, 2, 3].map((dot) => (
            <span
              key={dot}
              className={`h-1.5 rounded-full ${
                dot === 1 ? 'w-5 bg-[#FF4D1C]' : 'w-1.5 bg-white/30'
              }`}
            />
          ))}
        </div>
        <div className="rounded-full border border-white/12 bg-[#0E121C]/90 px-2.5 py-1 font-mono-tabular text-[8px] text-[#94A3B8]">
          WIN32
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   02 / B.H.A.R.V.I.S. — Custom Interactive Cyan AI Command HUD
   Modeled on the cyan spherical core + dark glass telemetry blueprint
   ============================================================================ */
const WATERFALL_TIERS = [
  { id: 'groq', name: 'Groq', tier: 'T1', detail: 'Llama-3 · Primary' },
  { id: 'gemini', name: 'Gemini', tier: 'T2', detail: 'Flash · Failover' },
  { id: 'openrouter', name: 'OpenRouter', tier: 'T3', detail: 'Free Pool' },
  { id: 'ollama', name: 'Ollama', tier: 'T5', detail: 'Local Offline' },
] as const;

const VOICE_BARS = [28, 62, 44, 88, 72, 96, 54, 80, 38, 66, 48, 30];

function BharvisCommandHud() {
  const [activeTier, setActiveTier] = useState<string>('groq');
  const [voiceActive, setVoiceActive] = useState<boolean>(true);

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-xl border border-[#38BDF8]/25 bg-[#050A12] p-3 text-[#E0F2FE] select-none"
    >
      {/* Ambient cyan radial glow behind core */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 68% 58% at 50% 42%, rgba(56, 189, 248, 0.18) 0%, rgba(14, 165, 233, 0.05) 48%, rgba(5, 10, 18, 0.96) 100%)',
        }}
      />

      {/* Fine cyan blueprint grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(56,189,248,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.08) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />

      {/* Top HUD Telemetry Strip */}
      <div className="relative z-10 flex items-center justify-between border-b border-[#38BDF8]/18 pb-1.5 font-mono-tabular text-[8.5px] tracking-[0.14em] uppercase">
        <span className="inline-flex items-center gap-1.5 text-[#38BDF8] font-semibold">
          <span className="h-1.5 w-1.5 rounded-full bg-[#38BDF8] shadow-[0_0_8px_#38BDF8]" />
          <span>B.H.A.R.V.I.S.</span>
        </span>
        <span className="text-[#94A3B8]">
          ROUTE:{' '}
          <strong className="text-[#E0F2FE]">
            {WATERFALL_TIERS.find((t) => t.id === activeTier)?.name}
          </strong>
        </span>
      </div>

      {/* Center Rotating Segmented Cyan Wireframe Sphere */}
      <div className="relative z-10 flex flex-1 items-center justify-center py-1">
        <div className="relative flex h-[112px] w-[112px] sm:h-[126px] sm:w-[126px] items-center justify-center">
          <svg
            viewBox="0 0 200 200"
            className="h-full w-full overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <radialGradient id="bharvis-core-glow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.34" />
                <stop offset="62%" stopColor="#0284C7" stopOpacity="0.1" />
                <stop offset="100%" stopColor="#050A12" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Radial halo */}
            <circle cx="100" cy="100" r="88" fill="url(#bharvis-core-glow)" />

            {/* Outer segmented telemetry ring (clockwise) */}
            <g className="origin-center animate-[spin_26s_linear_infinite] motion-reduce:animate-none">
              <circle
                cx="100"
                cy="100"
                r="82"
                fill="none"
                stroke="#38BDF8"
                strokeOpacity="0.52"
                strokeWidth="1.2"
                strokeDasharray="16 8 4 8"
              />
              <circle cx="182" cy="100" r="2.6" fill="#7DD3FC" />
              <circle cx="18" cy="100" r="2.2" fill="#38BDF8" />
            </g>

            {/* Mid counter-rotating wireframe meridian & latitude sphere */}
            <g className="origin-center animate-[spin_18s_linear_infinite_reverse] motion-reduce:animate-none">
              <circle
                cx="100"
                cy="100"
                r="62"
                fill="none"
                stroke="#38BDF8"
                strokeOpacity="0.72"
                strokeWidth="1.2"
              />
              <ellipse
                cx="100"
                cy="100"
                rx="62"
                ry="24"
                fill="none"
                stroke="#7DD3FC"
                strokeOpacity="0.45"
                strokeWidth="0.9"
              />
              <ellipse
                cx="100"
                cy="100"
                rx="26"
                ry="62"
                fill="none"
                stroke="#7DD3FC"
                strokeOpacity="0.45"
                strokeWidth="0.9"
              />
              <ellipse
                cx="100"
                cy="100"
                rx="46"
                ry="62"
                fill="none"
                stroke="#38BDF8"
                strokeOpacity="0.28"
                strokeWidth="0.8"
                strokeDasharray="3 5"
              />
            </g>

            {/* Tilted orbital accent arc */}
            <ellipse
              cx="100"
              cy="100"
              rx="88"
              ry="26"
              transform="rotate(-14 100 100)"
              fill="none"
              stroke="#38BDF8"
              strokeOpacity="0.34"
              strokeWidth="0.9"
            />
          </svg>

          {/* Center Core Label */}
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="font-mono-tabular text-[10px] sm:text-[11px] font-bold tracking-[0.16em] text-[#F0F9FF] drop-shadow-[0_0_10px_rgba(56,189,248,0.85)]">
              B.H.A.R.V.I.S.
            </span>
            <span className="mt-0.5 font-mono-tabular text-[7.5px] tracking-[0.18em] uppercase text-[#7DD3FC]">
              LOCAL CORE
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Compact Dark-Glass Telemetry Modules */}
      <div className="relative z-10 grid grid-cols-12 gap-2">
        {/* Module 1: URDU / EN VOICE Waveform */}
        <button
          type="button"
          onClick={() => setVoiceActive((v) => !v)}
          aria-label="Toggle voice waveform monitor"
          className="col-span-4 flex flex-col justify-between rounded-lg border border-[#38BDF8]/22 bg-[#081221]/85 p-2 text-left transition-colors hover:border-[#38BDF8]/55 cursor-pointer"
        >
          <div className="flex items-center justify-between font-mono-tabular text-[7.5px] tracking-[0.1em] uppercase text-[#7DD3FC]">
            <span>URDU / EN</span>
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                voiceActive ? 'bg-[#38BDF8] animate-pulse' : 'bg-[#475569]'
              }`}
            />
          </div>
          <div
            aria-hidden="true"
            className="my-1.5 flex h-5 items-end justify-between gap-[2px]"
          >
            {VOICE_BARS.map((pct, i) => (
              <span
                key={i}
                className={`flex-1 rounded-full transition-all duration-300 ${
                  voiceActive ? 'animate-holo-pulse bg-[#38BDF8]' : 'bg-[#334155]'
                }`}
                style={{
                  height: voiceActive ? `${pct}%` : '22%',
                  animationDelay: `${i * 95}ms`,
                }}
              />
            ))}
          </div>
          <span className="font-mono-tabular text-[7.5px] tracking-[0.08em] uppercase text-[#94A3B8]">
            {voiceActive ? 'VOICE · STT/TTS' : 'VOICE · STANDBY'}
          </span>
        </button>

        {/* Module 2: SQLITE GRAPH · SCREENPIPE OCR */}
        <div className="col-span-3 flex flex-col justify-between rounded-lg border border-[#38BDF8]/22 bg-[#081221]/85 p-2">
          <span className="font-mono-tabular text-[7.5px] tracking-[0.08em] uppercase text-[#7DD3FC]">
            SQLITE GRAPH
          </span>
          <svg
            viewBox="0 0 80 32"
            className="my-1 h-5 w-full overflow-visible"
            aria-hidden="true"
          >
            <g stroke="#38BDF8" strokeOpacity="0.55" strokeWidth="1">
              <line x1="8" y1="22" x2="28" y2="10" />
              <line x1="28" y1="10" x2="50" y2="20" />
              <line x1="50" y1="20" x2="72" y2="8" />
              <line x1="28" y1="10" x2="54" y2="6" />
            </g>
            {[
              [8, 22],
              [28, 10],
              [50, 20],
              [54, 6],
              [72, 8],
            ].map(([cx, cy], idx) => (
              <circle
                key={idx}
                cx={cx}
                cy={cy}
                r={idx === 1 || idx === 4 ? 2.6 : 2}
                fill={idx === 1 ? '#E0F2FE' : '#38BDF8'}
              />
            ))}
          </svg>
          <span className="truncate font-mono-tabular text-[7.5px] tracking-[0.06em] uppercase text-[#94A3B8]">
            SCREENPIPE OCR
          </span>
        </div>

        {/* Module 3: 5-TIER WATERFALL Interactive Failover */}
        <div className="col-span-5 flex flex-col justify-between rounded-lg border border-[#38BDF8]/22 bg-[#081221]/85 p-2">
          <div className="flex items-center justify-between font-mono-tabular text-[7.5px] tracking-[0.08em] uppercase text-[#7DD3FC]">
            <span>5-TIER WATERFALL</span>
            <span className="text-[#94A3B8]">429 SAFE</span>
          </div>
          <div className="mt-1.5 grid grid-cols-2 gap-1">
            {WATERFALL_TIERS.map((provider) => {
              const selected = activeTier === provider.id;
              return (
                <button
                  key={provider.id}
                  type="button"
                  onClick={() => setActiveTier(provider.id)}
                  className={`flex items-center justify-between rounded border px-1.5 py-0.5 font-mono-tabular text-[7.5px] transition-colors cursor-pointer ${
                    selected
                      ? 'border-[#38BDF8]/80 bg-[#38BDF8]/20 text-[#F0F9FF]'
                      : 'border-[#38BDF8]/16 bg-[#060D18] text-[#94A3B8] hover:border-[#38BDF8]/40 hover:text-[#E0F2FE]'
                  }`}
                >
                  <span className="truncate">{provider.name}</span>
                  <span
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                      selected ? 'bg-[#38BDF8]' : 'bg-[#38BDF8]/30'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   03 / JUGAAD OS WEB — Pill Preview + Interactive Skin Border Toggle
   ============================================================================ */
type WebSkinKey = 'obsidian' | 'ember' | 'alabaster';

const WEB_SKINS: Record<
  WebSkinKey,
  { label: string; border: string; ring: string; swatch: string }
> = {
  obsidian: {
    label: 'Obsidian',
    border: 'border-white/20',
    ring: 'shadow-[inset_0_0_0_1px_rgba(244,242,236,0.12)]',
    swatch: '#161B26',
  },
  ember: {
    label: 'Ember',
    border: 'border-[#FF4D1C]/80',
    ring: 'shadow-[0_0_28px_-10px_rgba(255,77,28,0.65)]',
    swatch: '#FF4D1C',
  },
  alabaster: {
    label: 'Alabaster',
    border: 'border-[#F4F2EC]/80',
    ring: 'shadow-[0_0_26px_-12px_rgba(244,242,236,0.45)]',
    swatch: '#F4F2EC',
  },
};

function JugaadWebPreview() {
  const [skin, setSkin] = useState<WebSkinKey>('ember');
  const active = WEB_SKINS[skin];

  return (
    <div className="relative h-full w-full">
      <JugaadMediaFrame
        src="/images/jugaad-os-pill.png"
        alt="Jugaad OS top-edge pill skins hub"
        kind="pill"
        badge="ASTRO ISLANDS"
        skinBorderClass={`${active.border} ${active.ring} transition-all duration-300`}
      />

      {/* Interactive Skin Accent Toggle */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="absolute bottom-3 right-3 z-20 flex items-center gap-1 rounded-full border border-white/14 bg-[#080B12]/88 p-1 backdrop-blur-md"
      >
        {(Object.keys(WEB_SKINS) as WebSkinKey[]).map((key) => {
          const item = WEB_SKINS[key];
          const selected = key === skin;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setSkin(key)}
              className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-mono-tabular text-[8.5px] tracking-[0.08em] uppercase transition-colors cursor-pointer ${
                selected
                  ? 'bg-white/14 text-[#F4F2EC]'
                  : 'text-[#94A3B8] hover:text-[#F4F2EC]'
              }`}
            >
              <span
                className="h-2 w-2 rounded-full border border-white/30"
                style={{ backgroundColor: item.swatch }}
              />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================================
   04 / ASL COMMUNICATION — Flutter Mobile Frame + 21-Point Hand Skeleton
   ============================================================================ */
const ASL_POINTS: Array<[number, number]> = [
  [100, 128],
  [78, 114],
  [64, 98],
  [54, 82],
  [46, 66],
  [82, 84],
  [76, 62],
  [72, 44],
  [70, 28],
  [99, 80],
  [99, 55],
  [99, 36],
  [99, 20],
  [116, 83],
  [121, 61],
  [124, 43],
  [126, 28],
  [131, 93],
  [140, 75],
  [146, 60],
  [151, 46],
];

const ASL_BONES: Array<[number, number]> = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [0, 5],
  [5, 6],
  [6, 7],
  [7, 8],
  [9, 10],
  [10, 11],
  [11, 12],
  [13, 14],
  [14, 15],
  [15, 16],
  [0, 17],
  [17, 18],
  [18, 19],
  [19, 20],
  [5, 9],
  [9, 13],
  [13, 17],
];

const ASL_TIPS = new Set([4, 8, 12, 16, 20]);

function AslCommunicationPreview() {
  return (
    <div className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-xl border border-[#10B981]/25 bg-[#060C0B] p-3">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            'radial-gradient(circle, rgba(16,185,129,0.22) 1px, transparent 1px)',
          backgroundSize: '18px 18px',
        }}
      />

      {/* Top Readout */}
      <div className="relative z-10 flex items-center justify-between font-mono-tabular text-[8.5px] tracking-[0.14em] uppercase">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#10B981]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#10B981] animate-pulse" />
          FLUTTER CAMERA PIPELINE
        </span>
        <span className="text-[#94A3B8]">21 LANDMARKS</span>
      </div>

      {/* Centered Flutter Phone Frame with Bounding Box + Skeleton */}
      <div className="relative z-10 my-1 flex flex-1 items-center justify-center">
        <div className="relative flex h-[152px] sm:h-[168px] w-[238px] sm:w-[264px] items-center justify-between gap-3 rounded-2xl border border-white/14 bg-[#0B1214]/95 px-3 py-2 shadow-[0_20px_42px_-16px_rgba(0,0,0,0.85)]">
          {/* Left: Live Vision Viewport */}
          <div className="relative h-full w-[132px] shrink-0 overflow-hidden rounded-xl border border-[#10B981]/45 bg-[#070E0D]">
            <svg
              viewBox="24 8 150 132"
              className="h-full w-full"
              aria-hidden="true"
            >
              {/* Emerald detection bounding box */}
              <rect
                x="38"
                y="14"
                width="122"
                height="120"
                rx="4"
                fill="rgba(16,185,129,0.06)"
                stroke="#10B981"
                strokeWidth="1.2"
                strokeDasharray="6 4"
              />
              <g className="animate-holo-hand">
                {ASL_BONES.map(([a, b], idx) => (
                  <line
                    key={idx}
                    x1={ASL_POINTS[a][0]}
                    y1={ASL_POINTS[a][1]}
                    x2={ASL_POINTS[b][0]}
                    y2={ASL_POINTS[b][1]}
                    stroke="rgba(244,242,236,0.72)"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                ))}
                {ASL_POINTS.map(([x, y], idx) => (
                  <circle
                    key={idx}
                    cx={x}
                    cy={y}
                    r={ASL_TIPS.has(idx) ? 3.2 : 2}
                    fill={ASL_TIPS.has(idx) ? '#10B981' : '#F4F2EC'}
                  />
                ))}
              </g>
            </svg>
            <span className="absolute left-1.5 top-1.5 rounded bg-[#10B981]/20 px-1.5 py-0.5 font-mono-tabular text-[7.5px] font-semibold text-[#6EE7B7]">
              ROI · LOCK
            </span>
          </div>

          {/* Right: On-Device Telemetry Stack */}
          <div className="flex flex-1 flex-col justify-between h-full py-1 font-mono-tabular">
            <div className="space-y-1">
              <div className="text-[7.5px] uppercase tracking-[0.12em] text-[#94A3B8]">
                CLASSIFICATION
              </div>
              <div className="rounded-md border border-[#10B981]/40 bg-[#10B981]/12 px-2 py-1 text-[10px] font-semibold text-[#ECFDF5]">
                SIGN: &ldquo;HELLO&rdquo;
              </div>
            </div>

            <div className="space-y-1 text-[8px] text-[#94A3B8]">
              <div className="flex justify-between">
                <span>BACKBONE A</span>
                <span className="text-[#E2E8F0]">EffNetV2-S</span>
              </div>
              <div className="flex justify-between">
                <span>BACKBONE B</span>
                <span className="text-[#E2E8F0]">MobileNetV2</span>
              </div>
              <div className="flex justify-between">
                <span>RUNTIME</span>
                <span className="text-[#10B981]">PURE DART</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Readout */}
      <div className="relative z-10 flex items-center justify-between border-t border-[#10B981]/16 pt-1.5 font-mono-tabular text-[8.5px] tracking-[0.12em] uppercase text-[#94A3B8]">
        <span>EfficientNetV2-S + MobileNetV2</span>
        <span className="font-semibold text-[#10B981]">ON-DEVICE</span>
      </div>
    </div>
  );
}

/* ============================================================================
   05 / BASTION — Hardened Three-Tier Linux VM Topology + UFW Boundaries
   ============================================================================ */
function BastionTopologyPreview() {
  return (
    <div className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-xl border border-[#A855F7]/25 bg-[#08060F] p-3">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(168,85,247,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(168,85,247,0.08) 1px, transparent 1px)',
          backgroundSize: '26px 26px',
        }}
      />

      <div className="relative z-10 flex items-center justify-between font-mono-tabular text-[8.5px] tracking-[0.14em] uppercase">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#C084FC]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#A855F7]" />
          BASTION · VM SEGMENTATION
        </span>
        <span className="text-[#94A3B8]">DEFAULT-DENY UFW</span>
      </div>

      {/* SVG 3-Tier Topology */}
      <div className="relative z-10 flex flex-1 items-center justify-center">
        <svg
          viewBox="0 0 360 140"
          className="h-[140px] w-full overflow-visible"
          aria-hidden="true"
        >
          {/* UFW Boundary Dividers */}
          <line
            x1="122"
            y1="14"
            x2="122"
            y2="126"
            stroke="#A855F7"
            strokeOpacity="0.52"
            strokeWidth="1.2"
            strokeDasharray="4 4"
          />
          <text
            x="122"
            y="10"
            textAnchor="middle"
            fill="#C084FC"
            fontSize="7.5"
            fontFamily="ui-monospace, SFMono-Regular, monospace"
            letterSpacing="0.12em"
          >
            UFW
          </text>

          <line
            x1="238"
            y1="14"
            x2="238"
            y2="126"
            stroke="#A855F7"
            strokeOpacity="0.52"
            strokeWidth="1.2"
            strokeDasharray="4 4"
          />
          <text
            x="238"
            y="10"
            textAnchor="middle"
            fill="#C084FC"
            fontSize="7.5"
            fontFamily="ui-monospace, SFMono-Regular, monospace"
            letterSpacing="0.12em"
          >
            UFW
          </text>

          {/* Animated East-West Packet Conduits */}
          <line
            x1="104"
            y1="72"
            x2="140"
            y2="72"
            stroke="#C084FC"
            strokeWidth="2"
            strokeDasharray="5 4"
            className="animate-holo-dash"
          />
          <line
            x1="220"
            y1="72"
            x2="256"
            y2="72"
            stroke="#C084FC"
            strokeWidth="2"
            strokeDasharray="5 4"
            className="animate-holo-dash"
          />

          {/* VM01: Nginx TLS */}
          <g>
            <rect
              x="12"
              y="32"
              width="92"
              height="80"
              rx="8"
              fill="#120E1D"
              stroke="rgba(192,132,252,0.58)"
              strokeWidth="1.2"
            />
            <text
              x="22"
              y="50"
              fill="#C084FC"
              fontSize="8.5"
              fontWeight="700"
              fontFamily="ui-monospace, SFMono-Regular, monospace"
            >
              VM01 · EDGE
            </text>
            <text
              x="22"
              y="68"
              fill="#F4F2EC"
              fontSize="10"
              fontWeight="600"
              fontFamily="ui-monospace, SFMono-Regular, monospace"
            >
              Nginx TLS
            </text>
            <text
              x="22"
              y="84"
              fill="#94A3B8"
              fontSize="7.8"
              fontFamily="ui-monospace, SFMono-Regular, monospace"
            >
              :443 REVERSE
            </text>
            <text
              x="22"
              y="98"
              fill="#A855F7"
              fontSize="7.5"
              fontFamily="ui-monospace, SFMono-Regular, monospace"
            >
              UBUNTU HEADLESS
            </text>
          </g>

          {/* VM02: Docker API */}
          <g>
            <rect
              x="140"
              y="32"
              width="80"
              height="80"
              rx="8"
              fill="#120E1D"
              stroke="rgba(244,242,236,0.28)"
              strokeWidth="1.2"
            />
            <text
              x="149"
              y="50"
              fill="#C084FC"
              fontSize="8.5"
              fontWeight="700"
              fontFamily="ui-monospace, SFMono-Regular, monospace"
            >
              VM02 · APP
            </text>
            <text
              x="149"
              y="68"
              fill="#F4F2EC"
              fontSize="10"
              fontWeight="600"
              fontFamily="ui-monospace, SFMono-Regular, monospace"
            >
              REST API
            </text>
            <text
              x="149"
              y="84"
              fill="#94A3B8"
              fontSize="7.8"
              fontFamily="ui-monospace, SFMono-Regular, monospace"
            >
              DOCKER NET
            </text>
            <text
              x="149"
              y="98"
              fill="#94A3B8"
              fontSize="7.5"
              fontFamily="ui-monospace, SFMono-Regular, monospace"
            >
              NO PUBLIC IP
            </text>
          </g>

          {/* VM03: Encrypted DB */}
          <g>
            <rect
              x="256"
              y="32"
              width="92"
              height="80"
              rx="8"
              fill="#120E1D"
              stroke="rgba(192,132,252,0.58)"
              strokeWidth="1.2"
            />
            <text
              x="266"
              y="50"
              fill="#C084FC"
              fontSize="8.5"
              fontWeight="700"
              fontFamily="ui-monospace, SFMono-Regular, monospace"
            >
              VM03 · DATA
            </text>
            <text
              x="266"
              y="68"
              fill="#F4F2EC"
              fontSize="10"
              fontWeight="600"
              fontFamily="ui-monospace, SFMono-Regular, monospace"
            >
              Enc. DB
            </text>
            <text
              x="266"
              y="84"
              fill="#94A3B8"
              fontSize="7.8"
              fontFamily="ui-monospace, SFMono-Regular, monospace"
            >
              PRIVATE SUBNET
            </text>
            <text
              x="266"
              y="98"
              fill="#A855F7"
              fontSize="7.5"
              fontFamily="ui-monospace, SFMono-Regular, monospace"
            >
              VOLUME LOCKED
            </text>
          </g>
        </svg>
      </div>

      <div className="relative z-10 flex items-center justify-between border-t border-[#A855F7]/18 pt-1.5 font-mono-tabular text-[8.5px] tracking-[0.12em] uppercase text-[#94A3B8]">
        <span>Ubuntu Server · Docker Compose</span>
        <span className="font-semibold text-[#C084FC]">3 ISOLATED TIERS</span>
      </div>
    </div>
  );
}

/* ============================================================================
   06 / BTBRIDGE — Offline PC <-> Android RFCOMM / ADB Socket Visualizer
   ============================================================================ */
function BtBridgePreview() {
  const [transport, setTransport] = useState<'rfcomm' | 'adb'>('rfcomm');

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-xl border border-[#EF4444]/26 bg-[#0C0709] p-3 select-none"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 65% 55% at 50% 50%, rgba(239, 68, 68, 0.14) 0%, transparent 72%)',
        }}
      />

      {/* Top Status Strip */}
      <div className="relative z-10 flex items-center justify-between font-mono-tabular text-[8.5px] tracking-[0.14em] uppercase">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#F87171]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#EF4444] animate-pulse" />
          OFFLINE LINK · OK
        </span>
        <div className="flex items-center gap-1 rounded-full border border-white/12 bg-[#140B0E] p-0.5">
          <button
            type="button"
            onClick={() => setTransport('rfcomm')}
            className={`rounded-full px-2 py-0.5 text-[7.5px] transition-colors cursor-pointer ${
              transport === 'rfcomm'
                ? 'bg-[#EF4444] text-[#F4F2EC]'
                : 'text-[#94A3B8] hover:text-[#F4F2EC]'
            }`}
          >
            RFCOMM CH-04
          </button>
          <button
            type="button"
            onClick={() => setTransport('adb')}
            className={`rounded-full px-2 py-0.5 text-[7.5px] transition-colors cursor-pointer ${
              transport === 'adb'
                ? 'bg-[#EF4444] text-[#F4F2EC]'
                : 'text-[#94A3B8] hover:text-[#F4F2EC]'
            }`}
          >
            ADB REVERSE
          </button>
        </div>
      </div>

      {/* Split PC <-> Android Socket Stream */}
      <div className="relative z-10 my-1 grid flex-1 grid-cols-12 items-center gap-2">
        {/* BTBridgePC Host */}
        <div className="col-span-4 flex h-[116px] flex-col justify-between rounded-lg border border-white/14 bg-[#140D10]/92 p-2.5 font-mono-tabular">
          <div className="text-[8px] font-semibold uppercase tracking-[0.12em] text-[#F87171]">
            BTBridgePC
          </div>
          <div className="space-y-1 text-[8px] text-[#CBD5E1]">
            <div className="rounded bg-white/5 px-1.5 py-0.5">SCREEN CAPTURE</div>
            <div className="rounded bg-white/5 px-1.5 py-0.5">CLIPBOARD IPC</div>
          </div>
          <div className="text-[7.5px] text-[#94A3B8]">ZERO CLOUD</div>
        </div>

        {/* Center Live Packet Stream */}
        <div className="col-span-4 flex flex-col items-center justify-center gap-1.5">
          <span className="rounded border border-[#EF4444]/45 bg-[#EF4444]/15 px-2 py-0.5 font-mono-tabular text-[7.5px] font-semibold tracking-[0.1em] uppercase text-[#FECACA]">
            {transport === 'rfcomm' ? 'RFCOMM CH-04' : 'ADB :47110'}
          </span>
          <svg viewBox="0 0 100 32" className="h-7 w-full" aria-hidden="true">
            <line
              x1="4"
              y1="10"
              x2="96"
              y2="10"
              stroke="#EF4444"
              strokeWidth="1.8"
              strokeDasharray="5 4"
              className="animate-holo-dash"
            />
            <line
              x1="96"
              y1="22"
              x2="4"
              y2="22"
              stroke="rgba(244,242,236,0.45)"
              strokeWidth="1.3"
              strokeDasharray="4 5"
              className="animate-holo-dash"
            />
          </svg>
          <span className="font-mono-tabular text-[7.5px] uppercase tracking-[0.1em] text-[#94A3B8]">
            RAW SOCKET FRAMES
          </span>
        </div>

        {/* BTBridgePhone Kotlin Receiver + Screen Relay */}
        <div className="col-span-4 flex h-[116px] flex-col justify-between rounded-lg border border-[#EF4444]/40 bg-[#140D10]/92 p-2.5 font-mono-tabular">
          <div className="flex items-center justify-between text-[8px] font-semibold uppercase text-[#F4F2EC]">
            <span>BTBridgePhone</span>
            <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
          </div>
          {/* Miniature Screen-Frame Relay Preview */}
          <div className="flex h-11 flex-col justify-between rounded border border-white/12 bg-[#090608] p-1.5">
            <div className="flex items-center justify-between text-[6.5px] text-[#94A3B8]">
              <span>FRAME RELAY</span>
              <span className="text-[#F87171]">RX</span>
            </div>
            <div className="h-1.5 w-4/5 rounded-full bg-[#EF4444]/45" />
            <div className="h-1 w-3/5 rounded-full bg-white/20" />
          </div>
          <div className="text-[7.5px] text-[#94A3B8]">KOTLIN SERVICE</div>
        </div>
      </div>

      {/* Bottom Readout */}
      <div className="relative z-10 flex items-center justify-between border-t border-[#EF4444]/18 pt-1.5 font-mono-tabular text-[8.5px] tracking-[0.12em] uppercase text-[#94A3B8]">
        <span>AP-ISOLATION BYPASS</span>
        <span className="font-semibold text-[#F87171]">
          {transport === 'rfcomm' ? 'BT RFCOMM ACTIVE' : 'USB ADB FALLBACK'}
        </span>
      </div>
    </div>
  );
}

export default function ProjectVisualPreview({
  project,
  className = '',
}: ProjectVisualPreviewProps) {
  return (
    <div className={`relative h-full w-full ${className}`}>
      {project.id === 'jugaad-os' ? (
        <JugaadMediaFrame
          src="/images/jugaad-os-desktop.png"
          alt="Jugaad OS running Windows desktop environment"
          kind="desktop"
          badge="LIVE WINDOWS BUILD"
        />
      ) : project.id === 'bharvis' ? (
        <BharvisCommandHud />
      ) : project.id === 'jugaad-os-web' ? (
        <JugaadWebPreview />
      ) : project.id === 'asl-communication' ? (
        <AslCommunicationPreview />
      ) : project.id === 'bastion' ? (
        <BastionTopologyPreview />
      ) : (
        <BtBridgePreview />
      )}
    </div>
  );
}

# Muhammad Bilal · Systems & AI

A standalone, static Astro 5 portfolio. Dark editorial typography, a real photographic cutout with a local SVG fallback, original architectural project studies, React 19 islands, Tailwind v4, GSAP/ScrollTrigger, Lenis, and Motion. No account, backend, analytics or deployment required.

## Start in 60 seconds

Install Node.js 22 LTS (or newer supported by Astro 5) and npm. In the extracted project folder:

```powershell
npm install
npm run dev
```

Open the local URL printed by Astro (usually http://localhost:4321). For a deterministic installation with the included lockfile, use `npm ci` instead of `npm install`.

```powershell
npm run typecheck
npm run build
npm run preview
```

The static production output is `dist/`. Publish that folder to a static host at the origin root. This ZIP is source only; no deployment occurred. The included `public/_headers` provides basic HTTP hardening for hosts that support that format; configure equivalent headers on other hosts.

## Add a new product in 30 seconds

Open `src/data/projects.ts`. Duplicate one existing object, then edit the unique `id`, display `index`, title, subtitle, summary, stack and architecture highlights. Set `featuredInShowcase: true` to include it in the Products track as well as Selected Work.

```ts
{
  id: 'new-product', index: '06', title: 'NEW PRODUCT',
  subtitle: 'What it does', category: 'Product', status: 'Live', year: 2027,
  summary: 'One honest description.',
  architectureHighlights: ['One verifiable architecture detail.'],
  stack: ['Rust', 'Astro'],
  githubUrl: 'https://github.com/binigami/new-product',
  // Set liveUrl only when a real deployed URL exists.
  image: '/projects/new-product.svg',
  featuredInShowcase: true,
  metric: { value: '02', label: 'Real design fact' }
}
```

Put artwork under `public/projects/`, use the public URL beginning with `/projects/`, and optionally set `video: '/projects/demo.webm'`. Videos load only inside the case study and never autoplay. The supplied SVGs are illustrative designs, not actual screenshots. Metrics are design facts, not fabricated benchmarks. Project source links use the supplied public GitHub URLs. A deployed URL for notch-site or START-UP could not be verified, so their Visit Site slots say pending; set `liveUrl` in the appropriate object to activate the button and LIVE badge.

## Personalize

- `src/data/site.ts`: edit bio, email, GitHub, LinkedIn, location, timezone, and résumé URL. Empty LinkedIn/résumé links render labeled placeholders rather than navigating nowhere.
- The supplied studio photo is already included as `public/images/portrait.png` (800 × 800, transparent). Replace it with your own transparent portrait or change `portraitPath` in `src/data/site.ts`. If the image is missing or fails to decode, the browser switches to the bundled monolith SVG. The wordmark is configured in the same data file.
- To add a résumé, put the PDF at `public/resume.pdf`, then set `resumeUrl: '/resume.pdf'`.
- Google Fonts loads Anton, Space Grotesk, and JetBrains Mono with swap; matching Google-derived Fontsource fonts are bundled as offline fallbacks. No blocking font-dependent intro.

## Architecture

```
src/data/               typed content and links
src/pages/index.astro   static landmarks and hero, semantic navigation
src/components/        isolated React islands
  CustomCursor.tsx     spring cursor; fine-pointer only
  AmbientCanvas.tsx    capped-DPR ambient light; pauses offscreen
  WorkIndex.tsx        pointer-follow preview and native accessible dialog
  ProductShowcase.tsx  perspective horizontal ScrollTrigger track
  BentoStack.tsx       pointer spotlight cards
  ContactCopy.tsx      copy and honest feedback
  LocalTime.tsx        Asia/Karachi live clock
src/styles/global.css   Tailwind v4 tokens, responsive editorial layout
public/projects/       five original SVG architecture studies
public/images/        transparent portrait and monolith error fallback
```

Lenis is driven by GSAP's ticker (seconds converted to milliseconds), ScrollTrigger is updated on Lenis scroll, and the reduced-motion media query removes matching scroll effects. The mobile track uses horizontal native scrolling. The curtain is session-scoped, pointer-transparent and at most 850 ms; without JS content remains visible. Canvas draws only when visible and moving toward a target, with a capped device scale. The cursor is removed for coarse pointers and reduced motion, and the dialog traps focus natively. No WebGL or background video loops.

## Before publishing

Confirm the LinkedIn, résumé and product live links yourself. Replace the illustrative assets if you want to show real UI screenshots. Test touch, keyboard Tab/Enter/Escape, reduced motion, loading with external fonts unavailable, and clipboard permissions at the deployed origin. Keep `node_modules/`, `dist/` and `.astro/` out of source archives.

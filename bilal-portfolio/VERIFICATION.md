# Verification

- Node 24.24.0, npm 11.21.3; package-lock records exact versions.
- Astro 5.18.2, React 19.3.1, Tailwind 4.3.5, GSAP 3.15.1, Lenis 1.3.32, Motion 12.43.0, TypeScript 5.9.3.
- `npm run typecheck`: 0 errors / 0 warnings / 0 hints.
- `npm run build`: passed, generated one static page.
- Chrome cloud preview at 1363 × 936: hero fallback displayed, live PKT clock updated, no horizontal document overflow (1348 px content / viewport). All five case-study rows opened their matching drawer; Escape closed each and restored focus to the originating row (5/5). Product track visibly translated on scroll and both product plates appeared. Four stack cards rendered; all islands hydrated. Copy button displayed successful clipboard feedback. A hydration mismatch caused by pre-hydration marker attributes was found and fixed; after reload and exercising all five drawers no further app console errors/warnings were observed (browser extension messages excluded).
- All five local project SVGs and the monolith SVG parse as XML; paths in the data file resolve to actual files.
- Mobile layout, native touch scrolling, reduced-motion behavior and blocked-font fallback are implemented but were not independently exercised on physical mobile hardware or an emulated touch viewport in this session. Inspect them before public publication.
- Website is a source ZIP, not a hosted deployment. Live product URLs, résumé and LinkedIn remain user-configurable honest slots. No claim of verified deployment or measured app performance.

## Targeted portrait and hero refinement
- Original 800 × 800 studio photograph, processed using Python/Pillow/NumPy/SciPy with a hand-guided silhouette trimap, soft hair edge, subtle global editorial grade and bottom alpha fade. No generative image or feature reshaping. Final transparent RGBA PNG is 438,183 bytes (under 450 KB).
- Wordmark `binigami.` with ember period is now shared by the navbar, intro, about and footer; favicon replaced by a matching monogram.
- Built and checked the updated Astro project. Browser preview: actual portrait decoded at 800 px; all four signal nodes, tagline and both buttons visible. Tested actual viewport dimensions in scaled browser test frames: 1440 × 820 (CTA bottoms at 769.5 px, 50.5 px margin); 1366 × 768 (CTA bottoms at 717.5 px, 50.5 px margin).
- Deliberately missing portrait test switched to `/images/monolith.svg` through the image error handler; the normal page loads the PNG directly.
- Rechecked all five matching case-study drawers (open / Escape close, 5/5); no application warning or error observed during drawer checks (browser extension logs excluded). The existing project data, React islands, dependency manifest/lock and motion components were not modified.
- Test frame pages and fallback fixture are not included in the source archive.

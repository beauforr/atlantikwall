---
paths:
  - "src/{components,layouts,pages,paginas,styles}/**"
  - "src/lib/*.ts"
  - "src/lib/vertalingen.mjs"
  - "astro.config.mjs"
---

# Interface

- The Content Security Policy silently blocks inline `style=""` attributes. Use a class, a `data-` attribute with CSS, or set the style from script.
- Pages live once in `src/paginas/`; `src/pages/` (Dutch) and `src/pages/[taal]/` only route to them. A text in `vertalingen.mjs` needs all three languages.
- Colours are `light-dark()` tokens at the top of `site.css`. That file is for every page (in a cascade layer, via `basis.css`); the other style files are imported by the component or page that needs them. `@keyframes` names must be unique across files.
- Three materials: metal `.infoknop` (goes somewhere), concrete `.planken a` (a unit), paper `.kern`/`.knop` (facts and small controls). Don't add a fourth.
- The stencil font needs room below the line: check a title with g, p or y after touching line height or clipping.
- Horizontal overflow only shows with a visible scrollbar and animations on, so test that way at 360 and 500 px.
- Motion respects `prefers-reduced-motion`. Keep it to the embrasure, the photos, the map and the beach. The owner wants the logo's turn on the home page (`logo-in` in `start.css`) to stay.
- Without JavaScript or WebGL the pages must stay readable; the map then shows a list.
- Look at the result in a real browser at 360, 768 and 1440 px, light and dark, in more than one language. Keep screenshots outside the repo.

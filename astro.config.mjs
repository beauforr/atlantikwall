import { defineConfig } from 'astro/config';
import { leesOmleidingen } from './src/lib/bestanden.mjs';
import { TAALSCRIPT_HASH } from './src/lib/taalkeuze.mjs';

// In GitHub Actions komen SITE_URL en BASE_PATH uit de Pages-instellingen van de repo.
// Daardoor werkt de site zowel op <gebruiker>.github.io/<repo>/ als op een eigen domein,
// zonder dat hier iets aangepast moet worden.
const basis = (process.env.BASE_PATH || '').replace(/\/$/, '');

export default defineConfig({
  site: process.env.SITE_URL || undefined,
  base: basis || '/',
  trailingSlash: 'always',
  cacheDir: './.astro-cache',
  devToolbar: { enabled: false },
  // Er staat nergens programmacode op de site, en de kleuren daarvoor botsen met de CSP hieronder.
  markdown: { syntaxHighlight: false },
  // Een link laden zodra iemand erover beweegt of erop focust: de klik voelt dan meteen. Astro slaat
  // dit over bij "databesparing" of een trage verbinding.
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  // Oude adressen van verhuisde eenheden, zie omleidingen.json.
  redirects: Object.fromEntries(
    Object.entries(leesOmleidingen()).map(([oud, nieuw]) => [
      `/${oud}/`,
      `${basis}/${encodeURI(nieuw)}/`,
    ]),
  ),
  security: {
    // Astro voegt zelf de hashes toe van de eigen scripts en stijlen. Enkel de kaart haalt iets
    // van een andere server. Werkt niet tijdens `npm run dev`, wel in de build.
    csp: {
      // Het kleine script in de head dat de taal van de bijschriften zet (src/lib/taalkeuze.mjs).
      scriptDirective: { hashes: [TAALSCRIPT_HASH] },
      directives: [
        "default-src 'self'",
        "img-src 'self' data: blob:",
        "font-src 'self' data:",
        "connect-src 'self' https://tiles.openfreemap.org",
        "worker-src 'self' blob:",
        "object-src 'none'",
        "base-uri 'none'",
        "form-action 'none'",
      ],
    },
  },
});

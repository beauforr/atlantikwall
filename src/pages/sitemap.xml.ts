import type { APIRoute } from 'astro';
import { bunkertypes, heeftInfopagina, laadBoom } from '../lib/boom';
import { INFOPAGINA } from '../lib/schema.mjs';
import { url } from '../lib/url';

/** Alle pagina's, voor zoekmachines. */
export const GET: APIRoute = async ({ site, url: adres }) => {
  const { wortels, alle } = await laadBoom();
  const types = bunkertypes(wortels);
  const paginas = [
    url('/'),
    url('/kaart/'),
    url('/begrippen/'),
    ...(types.length ? [url('/bunkertypes/')] : []),
    ...types.map((t) => t.href),
    ...alle.flatMap((e) => [e.href, ...(heeftInfopagina(e) ? [`${e.href}${INFOPAGINA}/`] : [])]),
  ];
  const regels = paginas.map((p) => `<url><loc>${new URL(p, site ?? adres).href}</loc></url>`);
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${regels.join('\n')}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml' } },
  );
};

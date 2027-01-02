import type { APIRoute } from 'astro';
import { bunkertypes, heeftInfopagina, laadBoom, troepen } from '../lib/boom';
import { buitenPad, buitenRoutes } from '../lib/buiten';
import { INFOPAGINA } from '../lib/schema.mjs';
import { STANDAARDTAAL, TALEN } from '../lib/talen.mjs';
import { link } from '../lib/url';

/**
 * Alle pagina's, voor zoekmachines: elke pagina in elke taal, met de andere talen erbij
 * (xhtml:link), zodat een zoekmachine weet welke pagina's bij elkaar horen.
 */
export const GET: APIRoute = async ({ site, url: adres }) => {
  const { wortels, alle } = await laadBoom();
  const types = bunkertypes(wortels);
  const lijst = troepen(alle);
  const paden = [
    '/',
    '/kaart/',
    '/begrippen/',
    '/afkortingen/',
    '/posities/',
    ...(types.length ? ['/bunkertypes/'] : []),
    ...types.map((t) => `/bunkertypes/${t.slug}/`),
    ...(lijst.length ? ['/troepen/'] : []),
    ...lijst.map((t) => `/troepen/${t.slug}/`),
    ...(await buitenRoutes()).map(({ slug }) => buitenPad(slug)),
    ...alle.flatMap((e) => [`/${e.pad}/`, ...(heeftInfopagina(e) ? [`/${e.pad}/${INFOPAGINA}/`] : [])]),
  ];
  const volledig = (pad: string, taal: string) => new URL(link(pad, taal), site ?? adres).href;
  const regels = paden.flatMap((pad) => {
    const andere = [
      ...TALEN.map((taal) => `<xhtml:link rel="alternate" hreflang="${taal}" href="${volledig(pad, taal)}"/>`),
      `<xhtml:link rel="alternate" hreflang="x-default" href="${volledig(pad, STANDAARDTAAL)}"/>`,
    ].join('');
    return TALEN.map((taal) => `<url><loc>${volledig(pad, taal)}</loc>${andere}</url>`);
  });
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${regels.join('\n')}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml' } },
  );
};

import { getEntry } from 'astro:content';
import { eenheidHref, laadBoom, volleNaam, voorouders } from './boom';
import { verklein } from './fotos';
import { toegevoegdOp } from './geschiedenis.mjs';
import { vertaald } from './talen.mjs';
import { maakHtml } from './tekst.mjs';
import { link, url } from './url';
import { locale, vertaler } from './vertalingen.mjs';

/** Zoveel eenheden staan in de feed: de nieuwste eerst. */
const AANTAL = 40;

const xml = (s: string) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

/**
 * RSS van de nieuwste eenheden in één taal, volgens de datum waarop git ze zag binnenkomen
 * (src/lib/geschiedenis.mjs). Een feedlezer kent geen adressen van de site zelf: elke link en
 * afbeelding in de tekst wordt volledig gemaakt.
 */
export async function maakFeed(taal: string, site: URL) {
  const t = vertaler(taal);
  const volledig = (adres: string) => new URL(adres, site).href;
  const { data } = (await getEntry('startpagina', 'startpagina'))!;
  const siteTitel = vertaald(data, 'titel', taal)!.tekst;
  const ondertitel = vertaald(data, 'ondertitel', taal)?.tekst ?? '';

  const datums = toegevoegdOp();
  const { alle } = await laadBoom();
  const nieuwste = alle
    .filter((e) => datums.has(e.pad))
    .sort((a, b) => datums.get(b.pad)!.localeCompare(datums.get(a.pad)!))
    .slice(0, AANTAL);

  const items = await Promise.all(
    nieuwste.map(async (e) => {
      const adres = volledig(eenheidHref(e, taal));
      const tekst = vertaald(e, 'tekst', taal)?.tekst ?? '';
      // Links in de tekst wijzen naar Nederlandse paden ("/aok-15/..."): naar de taal van de feed.
      // Geüploade afbeeldingen in de tekst hebben geen vast adres: weg; de foto staat er al boven.
      const html = maakHtml(tekst)
        .replace(/<img\b[^>]*src="\/uploads\/[^"]*"[^>]*>/g, '')
        .replace(/href="\/(?!\/)([^"]*)"/g, (_, pad) => `href="${xml(volledig(link(`/${pad}`, taal)))}"`);
      const eerste = e.fotos[0] ?? e.infopagina.fotos[0];
      const beeld = eerste && volledig((await verklein(eerste.foto, 960)).src);
      const waar = voorouders(e).map((v) => v.titel).join(' › ');
      const inhoud = [
        beeld && `<p><img src="${xml(beeld)}" alt="" /></p>`,
        waar && `<p><small>${xml(waar)}</small></p>`,
        html,
      ]
        .filter(Boolean)
        .join('');
      return `<item>
<title>${xml(volleNaam(e))}</title>
<link>${xml(adres)}</link>
<guid isPermaLink="true">${xml(adres)}</guid>
<pubDate>${new Date(datums.get(e.pad)!).toUTCString()}</pubDate>
${e.type ? `<category>${xml(e.type)}</category>` : ''}
<description><![CDATA[${inhoud.replaceAll(']]>', ']]]]><![CDATA[>')}]]></description>
</item>`;
    }),
  );

  const zelf = volledig(url(taal === 'nl' ? '/rss.xml' : `/${taal}/rss.xml`));
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>${xml(`${siteTitel} – ${t('recent')}`)}</title>
<link>${xml(volledig(link('/', taal)))}</link>
<description>${xml(ondertitel)}</description>
<language>${locale(taal)}</language>
<atom:link href="${xml(zelf)}" rel="self" type="application/rss+xml" />
${items.join('\n')}
</channel>
</rss>
`,
    { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } },
  );
}

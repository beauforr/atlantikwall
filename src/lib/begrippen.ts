import { getEntry } from 'astro:content';
import { eenheidHref, laadBoom } from './boom';
import { maakKoppelaar } from './koppelingen.mjs';
import { POSITIE_TYPES } from './schema.mjs';
import { vertaald } from './talen.mjs';
import { uitleg } from './types.mjs';
import { link } from './url';
import { vereenvoudig } from './zoektekst.mjs';

/** De begrippenlijst, alfabetisch, elk met een eigen anker op /begrippen/. */
export async function laadBegrippen() {
  const { begrippen } = (await getEntry('begrippen', 'begrippen'))!.data;
  return begrippen
    .map((b) => ({ ...b, anker: vereenvoudig(b.naam).replaceAll(' ', '-') }))
    .sort((a, b) => a.naam.localeCompare(b.naam, 'de'));
}

/** Link naar de uitleg bij een type eenheid, als die in de lijst staat. */
export async function begripHref(type: string, taal: string) {
  const b = (await laadBegrippen()).find((b) => b.naam === uitleg[type] || b.afkorting === type);
  return b && link(`/begrippen/#${b.anker}`, taal);
}

const koppelaars = new Map<string, Promise<ReturnType<typeof maakKoppelaar>>>();

/**
 * Maakt links van begrippen en namen van posities in bijschriften en teksten, in de taal van de
 * pagina. Gebruik: koppel(html, { niet: href van de pagina zelf }).
 */
export function laadKoppelaar(taal: string) {
  const bewaard = import.meta.env.PROD ? koppelaars.get(taal) : undefined;
  if (bewaard) return bewaard;
  const nieuw = (async () => {
    const begrippen = (await laadBegrippen()).map((b) => ({
      woorden: [b.naam, b.afkorting ?? '', ...b.ook],
      href: link(`/begrippen/#${b.anker}`, taal),
      titel: vertaald(b, 'uitleg', taal)?.tekst,
    }));
    const { alle } = await laadBoom();
    const tellen = new Map<string, number>();
    for (const e of alle) tellen.set(e.titel.toLowerCase(), (tellen.get(e.titel.toLowerCase()) ?? 0) + 1);
    const posities = alle
      // Enkel namen die maar één keer voorkomen: anders is niet duidelijk welke bedoeld is.
      .filter((e) => POSITIE_TYPES.includes(e.type) && tellen.get(e.titel.toLowerCase()) === 1 && e.titel.length > 5)
      .map((e) => ({ woorden: [e.titel], href: eenheidHref(e, taal) }));
    // Posities eerst: "StP. Blei" is de Stp. Blei, niet het begrip "Stp.".
    return maakKoppelaar([...posities, ...begrippen]);
  })();
  koppelaars.set(taal, nieuw);
  return nieuw;
}

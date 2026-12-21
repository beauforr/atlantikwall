import { laadBegrippen } from './begrippen';
import { verklein } from './fotos';
import { bunkerHref, bunkertypes, eenheidHref, heeftInfopagina, laadBoom, troepen, troepHref } from './boom';
import { groepeer } from './fotogroepen.mjs';
import { vertaald } from './talen.mjs';
import { link } from './url';
import { vertaler } from './vertalingen.mjs';

/**
 * Wat het zoekvenster nodig heeft, in één taal: alle eenheden in de volgorde van de boom, de
 * bunkertypes, de troepen en de bijschriften. Klein gehouden: een bijschrift verwijst met het pad
 * naar zijn eenheid en het nummer van de foto; de browser maakt er het adres (#foto-12) van.
 */
export async function indeling(taal: string) {
  const t = vertaler(taal);
  const { alle, wortels } = await laadBoom();

  const eenheden = await Promise.all(alle.map(async (e) => {
    // Ook vindbaar op bunkertype, wapen en troepen, maar die staan achter de naam.
    const extra = [
      ...e.bunkers.map((b) => b.type),
      ...e.bewapening.map((b) => b.wapen),
      ...e.bezetting.map((r) => r.eenheid),
    ].join(' ');
    // Met een locatie: ook vindbaar door coördinaten in te typen (vijf decimalen is op de meter).
    const plek = e.locatie && { lat: Number(e.locatie.lat.toFixed(5)), lng: Number(e.locatie.lng.toFixed(5)) };
    // Een kleine foto bij de treffer: dezelfde als in de lijsten (176 px), dus geen nieuwe bestanden.
    const beeld = e.fotos[0] && (await verklein(e.fotos[0].foto, 176)).src;
    return {
      pad: e.pad,
      href: eenheidHref(e, taal),
      titel: e.titel,
      gebied: e.gebied,
      ...(beeld && { beeld }),
      ...(extra && { extra }),
      ...plek,
    };
  }));

  const types = bunkertypes(wortels).map(({ naam, eenheden }) => ({
    href: bunkerHref(naam, taal),
    titel: naam,
    k: 'type' as const,
    soort: t('bunkertype'),
    // "Regelbau 621" erbij, zodat ook zoeken op enkel het nummer lukt.
    gebied: [/^R\d/.test(naam) && `Regelbau ${naam.slice(1)}`, t('plaatsen', eenheden.length)].filter(Boolean).join(', '),
  }));

  const troep = troepen(alle).map((tr) => ({
    href: troepHref(tr.slug, taal),
    titel: tr.naam,
    k: 'troep' as const,
    soort: t('soortTroep'),
    // Andere schrijfwijzen vinden ook de pagina.
    ...(tr.schrijfwijzen.length > 1 && { extra: tr.schrijfwijzen.join(' ') }),
  }));

  // De begrippenlijst: ook vindbaar op afkorting en andere schrijfwijzen.
  const begrippen = (await laadBegrippen()).map((b) => ({
    href: link(`/begrippen/#${b.anker}`, taal),
    titel: b.naam,
    k: 'begrip' as const,
    soort: t('soortBegrip'),
    ...(b.afkorting && { gebied: b.afkorting }),
    ...(b.ook.length && { extra: b.ook.join(' ') }),
  }));

  // Per reeks foto's één regel per bijschrift; een herhaald bijschrift telt één keer.
  const fotos = alle.flatMap((e) => {
    const reeksen: [Record<string, unknown>[], boolean][] = [[e.fotos, false]];
    if (heeftInfopagina(e)) reeksen.push([e.infopagina.fotos, true]);
    return reeksen.flatMap(([reeks, info]) => {
      const gezien = new Set<string>();
      return groepeer(reeks).flatMap(({ fotos: [eerste], eerste: nr }) => {
        const tekst = vertaald(eerste, 'bijschrift', taal)?.tekst;
        if (!tekst || gezien.has(tekst)) return [];
        gezien.add(tekst);
        return [{ bij: e.pad, nr, titel: tekst, ...(info && { info: 1 }) }];
      });
    });
  });

  return { eenheden, types, troepen: troep, begrippen, fotos };
}

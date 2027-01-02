import { laadBegrippen } from './begrippen';
import { verklein } from './fotos';
import { bunkerHref, bunkertypes, eenheidHref, heeftInfopagina, laadBoom, troepen, troepHref, volleNaam } from './boom';
import { buitenHref, laadBuiten } from './buiten';
import { groepeer } from './fotogroepen.mjs';
import { andereNamen } from './plaatsen.mjs';
import { vertaald } from './talen.mjs';
import { uitleg } from './types.mjs';
import { link } from './url';
import { vertaler } from './vertalingen.mjs';

/**
 * Wat het zoekvenster nodig heeft, in één taal: alle eenheden in de volgorde van de boom, de
 * bunkertypes, de troepen, de rubriek "Buiten de Atlantikwall" en de bijschriften. Klein gehouden: een bijschrift verwijst met het pad
 * naar zijn eenheid en het nummer van de foto; de browser maakt er het adres (#foto-12) van.
 */
export async function indeling(taal: string) {
  const t = vertaler(taal);
  const { alle, wortels } = await laadBoom();

  const eenheden = await Promise.all(alle.map(async (e) => {
    // Ook vindbaar op bunkertype, wapen en troepen, maar die staan achter de naam. Met een punt ertussen:
    // het zoekvenster toont enkel het stuk waarop gevonden werd.
    const extra = [
      // "Brück WN a" vindt de WN a van Stp. Brück.
      ...(volleNaam(e) === e.titel ? [] : [volleNaam(e)]),
      ...e.bunkers.map((b) => b.type),
      ...e.bewapening.map((b) => b.wapen),
      ...e.bezetting.map((r) => r.eenheid),
    ].join(' · ');
    const plaatsen = andereNamen(e.titel, e.gemeente, e.gebied);
    // Met een locatie: ook vindbaar door coördinaten in te typen (vijf decimalen is op de meter).
    const plek = e.locatie && { lat: Number(e.locatie.lat.toFixed(5)), lng: Number(e.locatie.lng.toFixed(5)) };
    // Een kleine foto bij de treffer: dezelfde als in de lijsten (176 px), dus geen nieuwe bestanden.
    const beeld = e.fotos[0] && (await verklein(e.fotos[0].foto, 176)).src;
    return {
      pad: e.pad,
      href: eenheidHref(e, taal),
      titel: e.titel,
      type: e.type,
      wat: uitleg[e.type],
      gebied: e.plek,
      // Dezelfde plaats in andere talen: "Duinkerke" vindt ook wat in Dunkerque ligt.
      ...(plaatsen.length && { plaats: plaatsen.join(' ') }),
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
    ...(tr.schrijfwijzen.length > 1 && { extra: tr.schrijfwijzen.join(' · ') }),
  }));

  // De begrippenlijst: ook vindbaar op afkorting en andere schrijfwijzen.
  const begrippen = (await laadBegrippen()).map((b) => ({
    href: link(`/begrippen/#${b.anker}`, taal),
    titel: b.naam,
    k: 'begrip' as const,
    soort: t('soortBegrip'),
    ...(b.afkorting && { gebied: b.afkorting }),
    ...(b.ook.length && { extra: b.ook.join(' · ') }),
  }));

  // Buiten de Atlantikwall: ook vindbaar op de bijschriften van de foto's.
  const buiten = await Promise.all((await laadBuiten()).map(async (p) => {
    const bijschriften = new Set(p.fotos.map((f) => vertaald(f, 'bijschrift', taal)?.tekst).filter(Boolean));
    return {
      href: buitenHref(taal, p.slug),
      titel: vertaald(p, 'titel', taal)!.tekst,
      k: 'buiten' as const,
      soort: t('buiten'),
      ...(p.land && { gebied: t.keuze(p.land) }),
      ...(p.fotos[0] && { beeld: (await verklein(p.fotos[0].foto, 176)).src }),
      ...(bijschriften.size && { extra: [...bijschriften].join(' · ') }),
    };
  }));

  // Per reeks foto's één regel per bijschrift, met de foto klein erbij; een herhaald bijschrift telt één keer.
  const fotos = (await Promise.all(alle.flatMap((e) => {
    const reeksen: [Record<string, unknown>[], boolean][] = [[e.fotos, false]];
    if (heeftInfopagina(e)) reeksen.push([e.infopagina.fotos, true]);
    return reeksen.flatMap(([reeks, info]) => {
      const gezien = new Set<string>();
      return groepeer(reeks).map(async ({ fotos: [eerste], eerste: nr }) => {
        const tekst = vertaald(eerste, 'bijschrift', taal)?.tekst;
        if (!tekst || gezien.has(tekst)) return undefined;
        gezien.add(tekst);
        const beeld = (await verklein((eerste as { foto: string }).foto, 176)).src;
        return { bij: e.pad, nr, titel: tekst, beeld, ...(info && { info: 1 }) };
      });
    });
  }))).filter((f) => f !== undefined);

  return { eenheden, types, troepen: troep, begrippen, buiten, fotos };
}

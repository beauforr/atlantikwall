import { getCollection, getEntry, type CollectionEntry } from 'astro:content';
import { bunkerSlug } from './bunkers.mjs';
import { meters } from './locatie.mjs';
import { eenSchrijfwijze } from './plaatsen.mjs';
import { POSITIE_TYPES, zichtbaar } from './schema.mjs';
import { bundelTroepen, paginaNamen, troepSleutel } from './troepen.mjs';
import { link } from './url';

type Velden = CollectionEntry<'eenheden'>['data'];
export type Regel = Velden['bezetting'][number];

export interface Eenheid extends Omit<Velden, 'tekst_en' | 'tekst_fr'> {
  /** Mappenpad, tegelijk het adres: "aok-15/kva-a1". */
  pad: string;
  /** De Nederlandse beschrijving (de tekst onder de velden). */
  tekst: string;
  tekst_en?: string;
  tekst_fr?: string;
  ouder?: Eenheid;
  kinderen: Eenheid[];
  /** Waar het ligt, voor in de lijsten: de gemeente en het gebied, of undefined. */
  plek?: string;
}

const opVolgorde = (a: Eenheid, b: Eenheid) =>
  (a.volgorde ?? Infinity) - (b.volgorde ?? Infinity) ||
  a.titel.localeCompare(b.titel, 'nl', { numeric: true });

async function bouw() {
  const alle = new Map<string, Eenheid>();
  const bestanden = await getCollection('eenheden');
  const schrijfGemeente = eenSchrijfwijze(bestanden.map(({ data }) => data.gemeente));
  for (const { id, data, body } of bestanden) {
    const velden = zichtbaar(data, body ?? '') as Omit<Eenheid, 'pad' | 'kinderen'>;
    velden.gemeente = schrijfGemeente(velden.gemeente);
    const plek = [...new Set([velden.gemeente, velden.gebied])].filter(Boolean).join(' · ') || undefined;
    alle.set(id, { ...velden, plek, pad: id, kinderen: [] });
  }
  const wortels: Eenheid[] = [];
  for (const eenheid of alle.values()) {
    const ouderPad = eenheid.pad.split('/').slice(0, -1).join('/');
    if (!ouderPad) {
      wortels.push(eenheid);
      continue;
    }
    const ouder = alle.get(ouderPad);
    if (!ouder) throw new Error(`${eenheid.pad}: bovenliggende eenheid "${ouderPad}" ontbreekt`);
    eenheid.ouder = ouder;
    ouder.kinderen.push(eenheid);
  }
  for (const lijst of [wortels, ...[...alle.values()].map((e) => e.kinderen)]) lijst.sort(opVolgorde);
  // In de volgorde van de boom, zoals in de lijsten op de site.
  const opBoom: Eenheid[] = [];
  const bezoek = (e: Eenheid) => {
    opBoom.push(e);
    e.kinderen.forEach(bezoek);
  };
  wortels.forEach(bezoek);
  return { wortels, alle: opBoom };
}

let bewaard: ReturnType<typeof bouw> | undefined;
/** De volledige hiërarchie. Tijdens `astro dev` telkens opnieuw, zodat wijzigingen zichtbaar zijn. */
export const laadBoom = () => (import.meta.env.PROD ? (bewaard ??= bouw()) : bouw());

/** Adres van een eenheid in een taal. */
export const eenheidHref = (e: Pick<Eenheid, 'pad'>, taal: string) => link(`/${e.pad}/`, taal);

/** Van de wortel tot net boven deze eenheid. */
export function voorouders(eenheid: Eenheid): Eenheid[] {
  return eenheid.ouder ? [...voorouders(eenheid.ouder), eenheid.ouder] : [];
}

/** De naam zonder het type ervoor: "Arnika" voor Stp. Arnika. */
export const kaleNaam = ({ titel }: Pick<Eenheid, 'titel'>) => titel.replace(/^(Stp\.|WN)\s+/i, '');

/**
 * De naam zoals ze buiten haar plaats in de boom moet staan. "WN a" zegt op zich niets: elke
 * Stützpunkt kan er een hebben. Dan komt de naam erboven ervoor: "Brück - WN a".
 */
export const volleNaam = (e: Eenheid) =>
  e.ouder && POSITIE_TYPES.includes(e.ouder.type) && kaleNaam(e).length <= 2 ? `${kaleNaam(e.ouder)} - ${e.titel}` : e.titel;

/** Staat er iets over deze eenheid zelf op de site? */
export const heeftInhoud = (e: Eenheid) =>
  Boolean(
    e.tekst.trim() ||
      e.tekst_en ||
      e.tekst_fr ||
      e.fotos.length ||
      e.bunkers.length ||
      e.bezetting.length ||
      e.bewapening.length ||
      e.toestand ||
      e.toegang ||
      e.locatie ||
      heeftInfopagina(e),
  );

/** Niets over deze eenheid, en ook niets over wat eronder hangt: in de lijsten op de achtergrond. */
export const isLeeg = (e: Eenheid): boolean => !heeftInhoud(e) && e.kinderen.every(isLeeg);

/** De vorige en volgende eenheid onder dezelfde bovenliggende eenheid. */
export function buren(eenheid: Eenheid) {
  const rij = eenheid.ouder?.kinderen ?? [];
  const n = rij.findIndex((e) => e.pad === eenheid.pad);
  return { vorige: rij[n - 1], volgende: rij[n + 1] };
}

/**
 * Wat er onder een eenheid zit, in één regel: "Stp. Gruppe: Penly, Dieppe, Ste. Marguerite".
 * Een code als "KVA E2" zegt een bezoeker weinig, de namen eronder wel.
 */
export function voorproef({ kinderen }: Eenheid) {
  if (!kinderen.length) return '';
  const { type } = kinderen[0];
  const kort = (e: Eenheid) =>
    e.titel.startsWith(`${e.type} `) ? e.titel.slice(e.type.length + 1) : e.titel;
  const zelfde = kinderen.every((e) => e.type === type && kort(e) !== e.titel);
  return (zelfde ? `${type}: ` : '') + [...new Set(kinderen.map(kort))].join(', ');
}

type Typeuitleg = CollectionEntry<'bunkertypes'>['data']['types'][number];

/** Wat de redacteur over een bunkertype schreef (src/content/bunkertypes.md), of undefined. */
export async function typeuitleg(slug: string): Promise<Typeuitleg | undefined> {
  const alle = (await getEntry('bunkertypes', 'bunkertypes'))?.data.types ?? [];
  return alle.find((t) => bunkerSlug(t.type) === slug);
}

export interface Bunkertype {
  naam: string;
  slug: string;
  /** Alle eenheden waar dit type voorkomt, in de volgorde van de boom. */
  eenheden: Eenheid[];
}

export const bunkerHref = (type: string, taal: string) => link(`/bunkertypes/${bunkerSlug(type)}/`, taal);

/** Alle bunkertypes die ergens ingevuld zijn, op naam en nummer. */
export function bunkertypes(wortels: Eenheid[]): Bunkertype[] {
  const types = new Map<string, Bunkertype>();
  const bezoek = (e: Eenheid) => {
    for (const { type } of e.bunkers) {
      const slug = bunkerSlug(type);
      const gevonden = types.get(slug) ?? { naam: type, slug, eenheden: [] };
      types.set(slug, gevonden);
      if (!gevonden.eenheden.includes(e)) gevonden.eenheden.push(e);
    }
    e.kinderen.forEach(bezoek);
  };
  wortels.forEach(bezoek);
  return [...types.values()].sort((a, b) => a.naam.localeCompare(b.naam, 'nl', { numeric: true }));
}

/**
 * Een eigen pagina "Bezettende troepen": wie er iets over schreef, of een hogere eenheid (AOK, KVA)
 * met een bezetting. Bij een Stp. of WN staat de bezetting gewoon op de pagina zelf.
 */
export const heeftInfopagina = ({ infopagina, bezetting, type }: Eenheid) =>
  Boolean(
    infopagina.tekst ||
      infopagina.tekst_en ||
      infopagina.tekst_fr ||
      infopagina.fotos.length ||
      (bezetting.length && !POSITIE_TYPES.includes(type)),
  );

/** De dichtste hogere eenheid met een pagina "Bezettende troepen", voor een verwijzing. */
export const infopaginaBoven = (e: Eenheid) => voorouders(e).reverse().find(heeftInfopagina);

/** Deze eenheid en alles eronder, voor zover ze een positie hebben. */
export function posities(eenheden: Eenheid[]): (Eenheid & { locatie: { lat: number; lng: number } })[] {
  return eenheden.flatMap((e) => [
    ...(e.locatie ? [e as Eenheid & { locatie: { lat: number; lng: number } }] : []),
    ...posities(e.kinderen),
  ]);
}

/** Vanaf zoveel posities zegt een kaart altijd iets. */
const KAART_VANAF = 10;
/**
 * Is een kaart van deze eenheden de moeite? Niet als maar enkele van de vele posities een locatie
 * hebben: een bijna lege kaart lijkt te zeggen dat er verder niets is. Zonder posities is er geen kaart.
 */
export function kaartZinvol(eenheden: Eenheid[]) {
  const alle = metOnderliggende(eenheden).filter((e) => POSITIE_TYPES.includes(e.type)).length;
  const metPlek = posities(eenheden).length;
  return metPlek >= KAART_VANAF || (metPlek > 0 && metPlek * 2 >= alle);
}

/**
 * De dichtste andere posities rond een eenheid met een locatie, voor "In de buurt". Wat eronder
 * hangt telt niet mee: dat staat al bij "Onderliggend". Enkel binnen maxMeter.
 */
export function inDeBuurt(eenheid: Eenheid, wortels: Eenheid[], aantal = 5, maxMeter = 25_000) {
  const hier = eenheid.locatie;
  if (!hier) return [];
  const eronder = `${eenheid.pad}/`;
  return posities(wortels)
    .filter((e) => e.pad !== eenheid.pad && !e.pad.startsWith(eronder))
    .map((e) => ({ eenheid: e as Eenheid, meter: meters(hier, e.locatie) }))
    .filter(({ meter }) => meter <= maxMeter)
    .sort((a, b) => a.meter - b.meter)
    .slice(0, aantal);
}

/**
 * Andere posities die op deze lijken, voor "Meer zoals dit": eerst die met hetzelfde bunkertype (de
 * meeste gedeelde types voorop, dan die met foto's, dan uit een andere sector: afwisseling), daarna
 * van hetzelfde soort uit dezelfde sector. Wat al elders op de pagina staat (de buurt) telt niet mee,
 * en ook niet wat erboven of eronder hangt. Alleen posities met iets te zien (foto's of tekst).
 */
export function lijktOp(eenheid: Eenheid, alle: Eenheid[], uitsluiten: Set<string>, aantal = 4) {
  if (!POSITIE_TYPES.includes(eenheid.type)) return [];
  const hier = new Set(eenheid.bunkers.map((b) => bunkerSlug(b.type)));
  const sector = sectorVan(eenheid)?.pad;
  const boven = new Set(voorouders(eenheid).map((v) => v.pad));
  const kandidaten = alle
    .filter(
      (e) =>
        POSITIE_TYPES.includes(e.type) &&
        e.pad !== eenheid.pad &&
        !uitsluiten.has(e.pad) &&
        !boven.has(e.pad) &&
        !e.pad.startsWith(`${eenheid.pad}/`) &&
        (e.fotos.length || e.tekst.trim()),
    )
    .map((e) => {
      const gedeeld = [...new Map(e.bunkers.filter((b) => hier.has(bunkerSlug(b.type))).map((b) => [bunkerSlug(b.type), b.type]))].map(
        ([, naam]) => naam,
      );
      return { eenheid: e, gedeeld, ander: sectorVan(e)?.pad !== sector, zelfde: sectorVan(e)?.pad === sector && e.type === eenheid.type };
    });
  const metFoto = (r: { eenheid: Eenheid }) => Number(r.eenheid.fotos.length > 0);
  const opBunker = kandidaten
    .filter((r) => r.gedeeld.length)
    .sort((a, b) => b.gedeeld.length - a.gedeeld.length || metFoto(b) - metFoto(a) || Number(b.ander) - Number(a.ander));
  // Eén sector mag niet alle plaatsen innemen: hoogstens twee per sector, zolang er genoeg anderen zijn.
  const perSector = new Map<string | undefined, number>();
  const gekozen: typeof kandidaten = [];
  for (const r of opBunker) {
    const s = sectorVan(r.eenheid)?.pad;
    if ((perSector.get(s) ?? 0) >= 2) continue;
    perSector.set(s, (perSector.get(s) ?? 0) + 1);
    gekozen.push(r);
    if (gekozen.length === aantal) return gekozen;
  }
  const rest = kandidaten.filter((r) => r.zelfde && !gekozen.includes(r)).sort((a, b) => metFoto(b) - metFoto(a));
  return [...gekozen, ...rest].slice(0, aantal);
}

/** De KVA waaronder een eenheid valt (of zijzelf), voor het filter op de kaart. */
export const sectorVan = (e: Eenheid) => [...voorouders(e), e].find((v) => v.type === 'KVA');

/** Zoveel kleuren heeft de site voor de KVA's (zie [data-kleur] in site.css); daarna begint het opnieuw. */
const SECTORKLEUREN = 10;

/**
 * De KVA van een eenheid, als kenteken: de letter ("B", "A1") en een kleurnummer, volgens de volgorde
 * van de KVA's in de boom. Zo krijgt een nieuwe KVA vanzelf de volgende kleur.
 */
export async function sectorKenteken(e: Eenheid) {
  const sector = sectorVan(e);
  if (!sector) return;
  const kvas = (await laadBoom()).alle.filter((v) => v.type === 'KVA');
  return {
    letter: sector.titel.replace(/^KVA\s*/, ''),
    titel: sector.titel,
    kleur: String(kvas.findIndex((v) => v.pad === sector.pad) % SECTORKLEUREN),
  };
}

/** Deze eenheden en alles eronder. */
export const metOnderliggende = (eenheden: Eenheid[]): Eenheid[] =>
  eenheden.flatMap((e) => [e, ...metOnderliggende(e.kinderen)]);

export interface Vermelding {
  positie: Eenheid;
  regel: Regel;
}
export interface Troep {
  naam: string;
  sleutel: string;
  slug: string;
  /** Adressen van samengevoegde schrijfwijzen: die leiden naar deze pagina. */
  oudeSlugs: string[];
  schrijfwijzen: string[];
  vermeldingen: Vermelding[];
}

export const troepHref = (slug: string, taal: string) => link(`/troepen/${slug}/`, taal);

/** Alle militaire eenheden uit de velden "Bezetting", op naam. */
export function troepen(alle: Eenheid[]): Troep[] {
  const vermeldingen = alle.flatMap((positie) => positie.bezetting.map((regel) => ({ positie, regel })));
  return (bundelTroepen(vermeldingen) as Troep[]).sort((a, b) =>
    a.naam.localeCompare(b.naam, 'de', { numeric: true }),
  );
}

/** De pagina's waarop een regel uit "Bezetting" staat. */
export function troepenVan(regel: Regel, alleTroepen: Troep[]) {
  return paginaNamen(regel)
    .map((naam: string) => alleTroepen.find((t) => t.sleutel === troepSleutel(naam)))
    .filter((t): t is Troep => Boolean(t));
}

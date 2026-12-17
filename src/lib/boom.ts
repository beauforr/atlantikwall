import { getCollection, type CollectionEntry } from 'astro:content';
import { bunkerSlug } from './bunkers.mjs';
import { zichtbaar } from './schema.mjs';
import { url } from './url';

type Velden = CollectionEntry<'eenheden'>['data'];

export interface Eenheid extends Velden {
  /** Mappenpad, tegelijk het adres: "aok-15/kva-a1". */
  pad: string;
  href: string;
  tekst: string;
  ouder?: Eenheid;
  kinderen: Eenheid[];
}

const opVolgorde = (a: Eenheid, b: Eenheid) =>
  (a.volgorde ?? Infinity) - (b.volgorde ?? Infinity) ||
  a.titel.localeCompare(b.titel, 'nl', { numeric: true });

async function bouw() {
  const alle = new Map<string, Eenheid>();
  for (const { id, data, body } of await getCollection('eenheden')) {
    alle.set(id, { ...zichtbaar(data, body ?? ''), pad: id, href: url(`/${id}/`), kinderen: [] });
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
  return { wortels, alle: [...alle.values()] };
}

let bewaard: ReturnType<typeof bouw> | undefined;
/** De volledige hiërarchie. Tijdens `astro dev` telkens opnieuw, zodat wijzigingen zichtbaar zijn. */
export const laadBoom = () => (import.meta.env.PROD ? (bewaard ??= bouw()) : bouw());

/** Van de wortel tot net boven deze eenheid. */
export function voorouders(eenheid: Eenheid): Eenheid[] {
  return eenheid.ouder ? [...voorouders(eenheid.ouder), eenheid.ouder] : [];
}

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

export interface Bunkertype {
  naam: string;
  slug: string;
  href: string;
  /** Alle eenheden waar dit type voorkomt, in de volgorde van de boom. */
  eenheden: Eenheid[];
}

export const bunkerHref = (type: string) => url(`/bunkertypes/${bunkerSlug(type)}/`);

/** Alle bunkertypes die ergens ingevuld zijn, op naam en nummer. */
export function bunkertypes(wortels: Eenheid[]): Bunkertype[] {
  const types = new Map<string, Bunkertype>();
  const bezoek = (e: Eenheid) => {
    for (const { type } of e.bunkers) {
      const slug = bunkerSlug(type);
      const gevonden = types.get(slug) ?? { naam: type, slug, href: bunkerHref(type), eenheden: [] };
      types.set(slug, gevonden);
      if (!gevonden.eenheden.includes(e)) gevonden.eenheden.push(e);
    }
    e.kinderen.forEach(bezoek);
  };
  wortels.forEach(bezoek);
  return [...types.values()].sort((a, b) =>
    a.naam.localeCompare(b.naam, 'nl', { numeric: true }),
  );
}

export const heeftInfopagina = ({ infopagina }: Eenheid) =>
  Boolean(infopagina.tekst || infopagina.fotos.length);

/** Deze eenheid en alles eronder, voor zover ze een positie hebben. */
export function posities(eenheden: Eenheid[]): (Eenheid & { locatie: { lat: number; lng: number } })[] {
  return eenheden.flatMap((e) => [
    ...(e.locatie ? [e as Eenheid & { locatie: { lat: number; lng: number } }] : []),
    ...posities(e.kinderen),
  ]);
}

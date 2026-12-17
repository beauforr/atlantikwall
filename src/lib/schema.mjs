import { z } from 'astro/zod';
import { leesLocatie } from './locatie.mjs';
import { bunkerSlug, leesBunkertype } from './bunkers.mjs';
import { toegangen, toestanden, types, verbergbaar } from './types.mjs';

/** Enkel deze types krijgen een eigen positie; hogere eenheden leiden hun kaart daarvan af. */
export const POSITIE_TYPES = ['Stp.', 'WN'];

// Pages CMS bewaart een leeg veld soms als "" of null: behandel dat als "niet ingevuld".
const leegIsWeg = (v) => (v === null || (typeof v === 'string' && !v.trim()) ? undefined : v);
// Een naam als "1944" leest YAML als getal.
const alsTekst = (v) => (typeof v === 'number' ? String(v) : leegIsWeg(v));

const tekst = z.preprocess(alsTekst, z.string({ error: 'moet tekst zijn' }).trim().optional());
const verplichteTekst = (melding, max = 100) =>
  z.preprocess(
    alsTekst,
    // Uit de naam ontstaat een map, en die mag niet onbeperkt lang zijn.
    z.string({ error: melding }).trim().min(1, melding).max(max, `mag hoogstens ${max} tekens lang zijn`),
  );

export const fotos = z.preprocess(
  (v) => v ?? [],
  z.array(
    z.object({
      foto: verplichteTekst('kies een foto, of verwijder deze lege rij', 300),
      bijschrift: tekst,
    }),
    { error: 'moet een lijst van foto’s zijn' },
  ),
);

const locatie = tekst.transform((invoer, ctx) => {
  if (!invoer) return undefined;
  const punt = leesLocatie(invoer);
  if ('lat' in punt) return punt;
  ctx.addIssue({
    code: 'custom',
    message:
      'korteLink' in punt
        ? `de korte Google Maps-link ${punt.korteLink} kon niet gelezen worden. Plak de coördinaten zelf, bv. 51.40123, 3.54321`
        : punt.fout,
  });
  return z.NEVER;
});

const keuze = (waarden) =>
  z.preprocess(
    leegIsWeg,
    z.enum(waarden, { error: `moet een van deze zijn: ${waarden.join(', ')}` }).optional(),
  );

const bunkers = z.preprocess(
  (v) => v ?? [],
  z.array(
    z.object({
      type: verplichteTekst('vul een type in, of verwijder deze lege rij')
        .transform(leesBunkertype)
        .refine(bunkerSlug, { error: 'moet letters of cijfers bevatten' }),
      aantal: z.preprocess(
        leegIsWeg,
        z.int({ error: 'moet een geheel getal zijn' }).min(1, 'moet minstens 1 zijn').optional(),
      ),
    }),
    { error: 'moet een lijst van bunkertypes zijn' },
  ),
);

export const eenheidSchema = z
  .object({
    titel: verplichteTekst('is verplicht'),
    type: z.enum(types, { error: `is verplicht en moet een van deze zijn: ${types.join(', ')}` }),
    gebied: tekst,
    locatie,
    toestand: keuze(toestanden),
    toegang: keuze(toegangen),
    bunkers,
    verberg: z.preprocess(
      (v) => v ?? [],
      z.array(z.enum(verbergbaar, { error: 'bevat een onbekende keuze' })),
    ),
    volgorde: z.preprocess(leegIsWeg, z.number({ error: 'moet een getal zijn' }).optional()),
    fotos,
    infopagina: z.preprocess(
      (v) => v ?? {},
      z.object({ tekst, fotos }, { error: 'heeft een ongeldige inhoud' }),
    ),
  })
  .superRefine(({ type, locatie }, ctx) => {
    if (locatie && !POSITIE_TYPES.includes(type)) {
      ctx.addIssue({
        code: 'custom',
        path: ['locatie'],
        message: `kan enkel bij ${POSITIE_TYPES.join(' of ')} ingevuld worden, niet bij ${type}. De kaart van hogere eenheden volgt vanzelf uit de onderliggende posities. Maak het veld leeg of pas het type aan`,
      });
    }
  });

export const startpaginaSchema = z.object({
  titel: verplichteTekst('is verplicht'),
  ondertitel: tekst,
});

export const begrippenSchema = z.object({
  begrippen: z.preprocess(
    (v) => v ?? [],
    z.array(
      z.object({
        naam: verplichteTekst('is verplicht'),
        afkorting: tekst,
        uitleg: verplichteTekst('is verplicht', 2000),
      }),
      { error: 'moet een lijst van begrippen zijn' },
    ),
  ),
});

/**
 * Naar deze posities sturen we niemand met een routeknop. De waarden komen uit de keuzelijsten in
 * .pages.yml; een test bewaakt dat ze daar nog bestaan.
 */
export const GEEN_ROUTE = { toestand: ['Verdwenen'], toegang: ['Privéterrein'] };

/**
 * Laat weg wat de redacteur onder "Niet tonen op de site" aanvinkte. Alles op de site gaat hier
 * door, dus verborgen gegevens komen ook niet in de kaart of de zoekfunctie terecht.
 */
export function zichtbaar(velden, tekst) {
  const weg = new Set(velden.verberg);
  return {
    ...velden,
    gebied: weg.has('gebied') ? undefined : velden.gebied,
    locatie: weg.has('locatie') ? undefined : velden.locatie,
    // Ook als "Privéterrein" zelf verborgen is, komt er geen routeknop.
    route:
      Boolean(velden.locatie) &&
      !weg.has('locatie') &&
      !GEEN_ROUTE.toestand.includes(velden.toestand) &&
      !GEEN_ROUTE.toegang.includes(velden.toegang),
    toestand: weg.has('toestand') ? undefined : velden.toestand,
    toegang: weg.has('toegang') ? undefined : velden.toegang,
    bunkers: weg.has('bunkers') ? [] : velden.bunkers,
    fotos: weg.has('fotos') ? [] : velden.fotos,
    infopagina: weg.has('infopagina') ? { fotos: [] } : velden.infopagina,
    tekst: weg.has('beschrijving') ? '' : tekst,
  };
}

/** Namen op het hoogste niveau die al voor een eigen pagina van de site dienen. */
export const GERESERVEERD = ['kaart', 'bunkertypes', 'begrippen', 'deel'];

/** Pad van de infopagina onder een eenheid; mag dus geen naam van een eenheid zijn. */
export const INFOPAGINA = 'bezettende-troepen';

/**
 * Rangorde van hoog naar laag. Een eenheid mag nooit onder een lagere hangen, bv. een
 * Unterabschnitt onder een Stp. Gruppe. Types die hier niet staan (Festung, Verteidigungsbereich,
 * Verteidigungsstab, Stadtverteidigungsraum, Sector) hebben geen vaste rang en tellen niet mee.
 */
export const RANGORDE = [
  ['Wbfh.', 'AOK'],
  ['KVA'],
  ['Abschnitt'],
  ['Unterabschnitt'],
  ['K.V. Gruppe'],
  ['K.V. Untergruppe'],
  ['Stp. Gruppe'],
  ['Stp.'],
  ['WN'],
];

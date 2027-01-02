import { z } from 'astro/zod';
import { leesLocatie } from './locatie.mjs';
import { bunkerSlug, leesBunkertype } from './bunkers.mjs';
import { TALEN, veldVoor } from './talen.mjs';
import { vereenvoudig } from './zoektekst.mjs';
import { kenmerken, landen, toegangen, toestanden, types, verbergbaar } from './types.mjs';

/** Enkel deze types krijgen een eigen positie; hogere eenheden leiden hun kaart daarvan af. */
export const POSITIE_TYPES = ['Stp.', 'WN', 'Batterie'];

// Pages CMS bewaart een leeg veld soms als "" of null: behandel dat als "niet ingevuld".
const leegIsWeg = (v) => (v === null || (typeof v === 'string' && !v.trim()) ? undefined : v);
// Een naam als "1944" leest YAML als getal. Een bijschrift als 1944-06-06 leest Astro als datum (de
// controle niet): zonder deze regel mislukt de build zonder uitleg.
const alsTekst = (v) => {
  if (v instanceof Date) return v.toISOString().slice(0, 19).replace('T', ' ').replace(' 00:00:00', '');
  return typeof v === 'number' ? String(v) : leegIsWeg(v);
};
const lijst = (schema, melding) => z.preprocess((v) => v ?? [], z.array(schema, { error: melding }));

const tekst = z.preprocess(alsTekst, z.string({ error: 'moet tekst zijn' }).trim().optional());
/** Adressen in een tekst: ](/uploads/x.jpg), ](</uploads/x y.jpg>), [a]: /x, https://... en HTML-tags. */
const ADRES = String.raw`\]\(\s*(?:<[^>\n]*>|(?:[^()\s]|\([^()\s]*\))*)|^ {0,3}\[[^\]\n]+\]:\s*\S+|https?:\/\/[^\s<>]+|<\/?[a-zA-Z][^>]*>`;
const WN_OF_ADRES = new RegExp(String.raw`(${ADRES})|(?<![\p{L}\d])(?:W[Nn]\.(?=\s+[\p{L}\d])|Wn(?![\p{L}\d]))`, 'gmu');
/**
 * De site schrijft overal "WN", ook waar iemand "Wn." of "Wn" typte. Zo staat elke positie op
 * dezelfde manier in de lijsten; het webadres verandert niet mee. Bestandsnamen en links in een
 * tekst blijven zoals ze zijn, want anders bestaat de foto of de pagina niet meer.
 */
export const schrijfWN = (v) => (typeof v === 'string' ? v.replace(WN_OF_ADRES, (_, adres) => adres ?? 'WN') : v);

/** Een plaatsnaam zonder dubbele spaties of een komma die achteraan bleef staan ("Saint-Folquin,"). */
const plaatsnaam = tekst.transform((v) => v?.replace(/\s+/g, ' ').replace(/[\s,;]+$/, '') || undefined);

const verplichteTekst = (melding, max = 100) =>
  z.preprocess(
    alsTekst,
    // Uit de naam ontstaat een map, en die mag niet onbeperkt lang zijn.
    z.string({ error: melding }).trim().min(1, melding).max(max, `mag hoogstens ${max} tekens lang zijn`),
  );

/** Een veld in drie talen: basis (Nederlands of overal gelijk), basis_en en basis_fr. */
const inDrieTalen = (basis, soort = tekst) =>
  Object.fromEntries(TALEN.map((t) => [veldVoor(basis, t), soort]));

/** Alle taalvarianten van deze velden: ["bijschrift", "bijschrift_en", "bijschrift_fr"]. */
export const conceptVelden = (...basissen) =>
  basissen.flatMap((b) => TALEN.map((t) => veldVoor(b, t)));

/**
 * Velden die een machine vertaalde en die de eigenaar nog moet nalezen. De site toont er een
 * klein merkteken bij; wie de vertaling goedkeurt, haalt het veld hier weg.
 */
const concept = (...basissen) => {
  const velden = conceptVelden(...basissen);
  return lijst(
    z.enum(velden, { error: `mag enkel deze velden bevatten: ${velden.join(', ')}` }),
    'moet een lijst van velden zijn',
  );
};

export const fotos = lijst(
  z.object({
    foto: verplichteTekst('kies een foto, of verwijder deze lege rij', 300),
    ...inDrieTalen('bijschrift', tekst.transform(schrijfWN)),
    concept: concept('bijschrift'),
  }),
  'moet een lijst van foto’s zijn',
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

const aantal = z.preprocess(
  leegIsWeg,
  z.int({ error: 'moet een geheel getal zijn' }).min(1, 'moet minstens 1 zijn').optional(),
);

const bunkers = lijst(
  z.object({
    type: verplichteTekst('vul een type in, of verwijder deze lege rij')
      .transform(leesBunkertype)
      .refine(bunkerSlug, { error: 'moet letters of cijfers bevatten' }),
    aantal,
  }),
  'moet een lijst van bunkertypes zijn',
);

/**
 * Een datum als 1941-12-10. Het CMS bewaart zo; YAML leest dat soms als Date, en wie met de hand
 * typt, schrijft misschien 10.12.1941.
 */
export const datum = z.preprocess(
  (v) => {
    if (v instanceof Date) return v.toISOString().slice(0, 10);
    if (typeof v !== 'string') return leegIsWeg(v);
    const dmj = /^\s*(\d{1,2})[./-](\d{1,2})[./-](\d{4})\s*$/.exec(v);
    return dmj ? `${dmj[3]}-${dmj[2].padStart(2, '0')}-${dmj[1].padStart(2, '0')}` : leegIsWeg(v);
  },
  z
    .string({ error: 'moet een datum zijn' })
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'moet een datum zijn, bv. 1941-12-10')
    // Date.parse alleen volstaat niet: dat maakt van 30 februari stilletjes 1 maart.
    .refine((d) => new Date(`${d}T00:00:00Z`).toJSON()?.slice(0, 10) === d, 'is geen bestaande datum')
    .optional(),
);

const bezetting = lijst(
  z
    .object({
      eenheid: verplichteTekst('vul de eenheid in, of verwijder deze lege rij', 200),
      paginas: lijst(verplichteTekst('mag geen lege regel bevatten', 200), 'moet een lijst van namen zijn'),
      van: datum,
      tot: datum,
      ...inDrieTalen('opmerking'),
      embleem: tekst,
      concept: concept('opmerking'),
    })
    .refine(({ van, tot }) => !van || !tot || van <= tot, {
      path: ['tot'],
      error: 'ligt vóór de datum "Van"',
    }),
  'moet een lijst van eenheden zijn',
);

const bewapening = lijst(
  z.object({
    aantal,
    wapen: verplichteTekst('vul het wapen in, of verwijder deze lege rij', 200),
  }),
  'moet een lijst van wapens zijn',
);

export const eenheidSchema = z
  .object({
    titel: verplichteTekst('is verplicht').transform(schrijfWN),
    type: z.enum(types, { error: `is verplicht en moet een van deze zijn: ${types.join(', ')}` }),
    gemeente: plaatsnaam,
    gebied: tekst,
    locatie,
    toestand: keuze(toestanden),
    toegang: keuze(toegangen),
    bunkers,
    bezetting,
    bewapening,
    // De Nederlandse beschrijving is de tekst onder de velden (body); deze twee staan in de kop.
    tekst_en: tekst,
    tekst_fr: tekst,
    concept: concept('tekst'),
    verberg: lijst(z.enum(verbergbaar, { error: 'bevat een onbekende keuze' })),
    volgorde: z.preprocess(leegIsWeg, z.number({ error: 'moet een getal zijn' }).optional()),
    fotos,
    infopagina: z.preprocess(
      (v) => v ?? {},
      z.object(
        { ...inDrieTalen('tekst'), concept: concept('tekst'), fotos },
        { error: 'heeft een ongeldige inhoud' },
      ),
    ),
  })
  .superRefine(({ type, locatie }, ctx) => {
    if (locatie && !POSITIE_TYPES.includes(type)) {
      ctx.addIssue({
        code: 'custom',
        path: ['locatie'],
        message: `kan enkel bij ${POSITIE_TYPES.slice(0, -1).join(', ')} of ${POSITIE_TYPES.at(-1)} ingevuld worden, niet bij ${type}. De kaart van hogere eenheden volgt vanzelf uit de onderliggende posities. Maak het veld leeg of pas het type aan`,
      });
    }
  });

/** Een pagina van de rubriek "Buiten de Atlantikwall" (src/content/buiten/). */
export const buitenSchema = z.object({
  titel: verplichteTekst('is verplicht'),
  titel_en: tekst,
  titel_fr: tekst,
  land: keuze(landen),
  // De Nederlandse beschrijving is de tekst onder de velden (body).
  tekst_en: tekst,
  tekst_fr: tekst,
  concept: concept('titel', 'tekst'),
  fotos,
  volgorde: z.preprocess(leegIsWeg, z.number({ error: 'moet een getal zijn' }).optional()),
});

export const startpaginaSchema = z.object({
  titel: verplichteTekst('is verplicht'),
  titel_en: tekst,
  titel_fr: tekst,
  ...inDrieTalen('ondertitel'),
  // De Nederlandse inleiding is de tekst onder de velden (body).
  inleiding_en: tekst,
  inleiding_fr: tekst,
  // Staat klein onderaan elke pagina (Voet.astro).
  ...inDrieTalen('voettekst'),
  concept: concept('titel', 'ondertitel', 'inleiding', 'voettekst'),
});

export const begrippenSchema = z.object({
  begrippen: lijst(
    z.object({
      // Uit de naam ontstaat het anker op de begrippenpagina.
      naam: verplichteTekst('is verplicht').refine(vereenvoudig, { error: 'moet letters of cijfers bevatten' }),
      afkorting: tekst,
      ook: lijst(verplichteTekst('mag geen lege regel bevatten'), 'moet een lijst van woorden zijn'),
      ...inDrieTalen('uitleg', z.preprocess(alsTekst, z.string().trim().max(2000).optional())),
      concept: concept('uitleg'),
    }),
    'moet een lijst van begrippen zijn',
  ).superRefine((begrippen, ctx) => {
    begrippen.forEach((b, n) => {
      if (!b.uitleg && !b.uitleg_en && !b.uitleg_fr)
        ctx.addIssue({ code: 'custom', path: [n, 'uitleg'], message: 'is verplicht in minstens één taal' });
    });
  }),
});

/** Uitleg per bunkertype: alles is optioneel, en wat leeg is verschijnt niet op de site. */
export const bunkertypesSchema = z.object({
  types: lijst(
    z.object({
      type: verplichteTekst('vul een type in, of verwijder deze lege rij')
        .transform(leesBunkertype)
        .refine(bunkerSlug, { error: 'moet letters of cijfers bevatten' }),
      ...inDrieTalen('beschrijving'),
      kenmerken: lijst(
        z.object({
          kenmerk: z.enum(kenmerken, { error: `moet een van deze zijn: ${kenmerken.join(', ')}` }),
          waarde: verplichteTekst('vul een waarde in, of verwijder deze lege rij', 200),
        }),
        'moet een lijst van kenmerken zijn',
      ),
      plattegrond: tekst,
      plattegrond_bron: tekst,
      concept: concept('beschrijving'),
    }),
    'moet een lijst van bunkertypes zijn',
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
  const geenTekst = weg.has('beschrijving');
  return {
    ...velden,
    gemeente: weg.has('gemeente') ? undefined : velden.gemeente,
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
    bunkers: weg.has('bunkers') ? [] : (velden.bunkers ?? []),
    bezetting: weg.has('bezetting') ? [] : (velden.bezetting ?? []),
    bewapening: weg.has('bewapening') ? [] : (velden.bewapening ?? []),
    fotos: weg.has('fotos') ? [] : (velden.fotos ?? []),
    infopagina: weg.has('infopagina') ? { fotos: [], concept: [] } : velden.infopagina,
    tekst: geenTekst ? '' : schrijfWN(tekst),
    tekst_en: geenTekst ? undefined : schrijfWN(velden.tekst_en),
    tekst_fr: geenTekst ? undefined : schrijfWN(velden.tekst_fr),
  };
}

/** Het adres van de rubriek met plaatsen die niet bij de Atlantikwall horen. */
export const BUITEN = 'buiten-de-atlantikwall';

/** Namen op het hoogste niveau die al voor een eigen pagina van de site dienen. */
export const GERESERVEERD = [
  BUITEN,
  'kaart',
  'bunkertypes',
  'begrippen',
  'deel',
  'troepen',
  'afkortingen',
  'posities',
  ...TALEN.filter((t) => t !== 'nl'),
];

/** Pad van de infopagina onder een eenheid; mag dus geen naam van een eenheid zijn. */
export const INFOPAGINA = 'bezettende-troepen';

/**
 * Rangorde van hoog naar laag. Een eenheid mag nooit onder een lagere hangen, bv. een
 * Unterabschnitt onder een Stp. Gruppe. Types die hier niet staan (Festung, Verteidigungsbereich,
 * Verteidigungsstab, Stadtverteidigungsraum, Sector, Batterie) hebben geen vaste rang en tellen
 * niet mee.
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

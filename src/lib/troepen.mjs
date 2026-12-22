/**
 * Militaire eenheden uit de velden "Bezetting". Elke eenheid krijgt een pagina; schrijfwijzen
 * van dezelfde eenheid komen samen: "III./ Luftwaffenjäger-Rgt. 35" en
 * "III./Luftwaffenjäger-Regiment 35" zijn één pagina.
 */

const AFKORTING = [
  [/regiment/g, 'rgt'],
  [/division/g, 'div'],
  [/infanterie/g, 'inf'],
];

const plat = (naam) =>
  naam
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ß/g, 'ss')
    .toLowerCase();

/**
 * Voluit en afgekort zijn dezelfde eenheid. Enkel voor de sleutel, niet voor het webadres: een
 * woord toevoegen brengt schrijfwijzen samen zonder bestaande adressen te veranderen.
 */
const VOLUIT = [
  [/reserve/g, 'res'],
  [/grenadier/g, 'gren'],
  [/bataillon/g, 'btl'],
  [/artillerie/g, 'art'],
];

/**
 * Schrijfwijzen die enkel in de volgorde verschillen: [schrijfwijze, dezelfde eenheid als]. Zet hier
 * alleen een zuiver andere spelling, nooit een vermoeden: twijfelgevallen staan in REVIEW.md.
 */
export const ALIASSEN = [
  ['1./282 H.K.A.A.', '1./H.K.A.A. 282'],
  ['36 Inf. Rgt.', 'Inf. Rgt. 36'],
];

/**
 * Welke eenheid bij welke divisie hoort, voor de controle op de datums (controle.mjs): een onderdeel
 * kan niet vóór zijn divisie aankomen. De sleutel is een stuk uit de naam.
 */
export const DIVISIES = [{ onderdeel: /luftwaffenjager[^a-z0-9]*(regiment|rgt)[^a-z0-9]*35\b/, divisie: '18. Luftwaffen-Feld-Division' }];

/** De divisie waar een eenheid bij hoort, als die hierboven staat. */
export const divisieVan = (naam) => DIVISIES.find((d) => d.onderdeel.test(plat(naam)))?.divisie;

/** Webadres van de pagina: "III./Luftwaffenjäger-Regiment 35" → "iii-luftwaffenjager-rgt-35". */
export function troepSlug(naam) {
  let slug = plat(naam)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  for (const [lang, kort] of AFKORTING) slug = slug.replace(lang, kort);
  return slug;
}

/** Wat gelijk moet zijn om dezelfde eenheid te zijn: zonder spaties, punten en streepjes. */
const kaal = (naam) => {
  let s = plat(naam).replace(/[^a-z0-9]+/g, '');
  for (const [lang, kort] of [...AFKORTING, ...VOLUIT]) s = s.replace(lang, kort);
  return s;
};
const GELIJK = new Map(ALIASSEN.map(([anders, naam]) => [kaal(anders), kaal(naam)]));
export const troepSleutel = (naam) => GELIJK.get(kaal(naam)) ?? kaal(naam);

/** De namen van de pagina's waarop een regel uit "Bezetting" staat. */
export const paginaNamen = (regel) => (regel.paginas?.length ? regel.paginas : [regel.eenheid]);

/**
 * Bundelt alle vermeldingen per eenheid.
 * @template P
 * @param {{ positie: P, regel: { eenheid: string, paginas?: string[] } }[]} vermeldingen
 * oudeSlugs: de adressen van de andere schrijfwijzen; de site leidt ze om naar deze pagina.
 * @returns {{ naam: string, sleutel: string, slug: string, oudeSlugs: string[], schrijfwijzen: string[], vermeldingen: typeof vermeldingen }[]}
 */
export function bundelTroepen(vermeldingen) {
  const troepen = new Map();
  for (const v of vermeldingen) {
    for (const naam of paginaNamen(v.regel)) {
      const sleutel = troepSleutel(naam);
      if (!sleutel) continue;
      const troep = troepen.get(sleutel) ?? { tellingen: new Map(), vermeldingen: [] };
      troep.tellingen.set(naam, (troep.tellingen.get(naam) ?? 0) + 1);
      if (!troep.vermeldingen.includes(v)) troep.vermeldingen.push(v);
      troepen.set(sleutel, troep);
    }
  }
  return [...troepen].map(([sleutel, { tellingen, vermeldingen }]) => {
    // De meest gebruikte schrijfwijze wordt de naam; bij gelijkspel de eerste.
    const naam = [...tellingen].sort((a, b) => b[1] - a[1])[0][0];
    const slug = troepSlug(naam);
    const schrijfwijzen = [...tellingen.keys()];
    const oudeSlugs = [...new Set(schrijfwijzen.map(troepSlug))].filter((s) => s !== slug);
    return { naam, sleutel, slug, oudeSlugs, schrijfwijzen, vermeldingen };
  });
}

/**
 * Namen die op elkaar lijken maar niet samengevoegd zijn: dezelfde cijfers en letters in een andere
 * volgorde ("1./282 H.K.A.A." en "1./H.K.A.A. 282"). Voor de controle, niet om zelf samen te voegen.
 * @param {string[]} namen
 * @returns {string[][]}
 */
export function lijkenDubbel(namen) {
  const groepen = new Map();
  for (const naam of namen) {
    let tekst = plat(naam).replace(/(?<=[a-z])\.(?=[a-z])/g, '');
    for (const [lang, kort] of [...AFKORTING, ...VOLUIT]) tekst = tekst.replace(lang, kort);
    const delen = (tekst.match(/\d+|[a-z]+/g) ?? []).sort().join(' ');
    const groep = groepen.get(delen) ?? new Map();
    if (!groep.has(troepSleutel(naam))) groep.set(troepSleutel(naam), naam);
    groepen.set(delen, groep);
  }
  return [...groepen.values()].filter((g) => g.size > 1).map((g) => [...g.values()]);
}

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
 * alleen een zuiver andere spelling, nooit een vermoeden: twijfelgevallen staan in vragen/.
 */
export const ALIASSEN = [
  ['1./282 H.K.A.A.', '1./H.K.A.A. 282'],
  ['36 Inf. Rgt.', 'Inf. Rgt. 36'],
];

/**
 * Namen die geen eigen pagina meer hebben, omdat de redacteur ze verbeterde of ze bij hun regiment
 * zette: [oude naam, pagina van nu]. Enkel voor de omleiding: het oude adres blijft werken.
 */
export const OUDE_NAMEN = [
  ['Inf. Rgt. 35', 'Luftwaffenjäger-Regiment 35'],
  ['7./II./JR 35', 'Luftwaffenjäger-Regiment 35'],
  ['8./18. Lw Art.', '18 Luftw. Art. Rgt.'],
  ['8./III/18 AR', '18 Luftw. Art. Rgt.'],
  ['2./18 Luftw. Art. Rgt.', '18 Luftw. Art. Rgt.'],
  ['III/18 Art. Abt.', '18 Luftw. Art. Rgt.'],
  ['6./18', '18 Luftw. Art. Rgt.'],
  ['5./Artillerie Regiment 304', 'Artillerie Regiment 304'],
  ['Btte. 8/304', 'Artillerie Regiment 304'],
  ['4./1244 HKAR', 'HKAA 1244'],
  ['6./HKAA 1244', 'HKAA 1244'],
  ['8./204 MAA', 'M.A.A. 244'],
  ['Flak 1./402', '1/s.Flakabteilung 401'],
  ['Flak 3./765', 'lei. Flak. Abt. 765'],
  ['Lei. FlaK I/4/765', 'lei. Flak. Abt. 765'],
  ['4./1 Komp./765 Flak Abt.', 'lei. Flak. Abt. 765'],
  ['II/B (Plehn)/182 Res. Div.', '182. Inf. Div.'],
  ['3./Res. Gren. Btl. 412', '3./Grenadierbataillon 412'],
  ['3./Reservegrenadierbataillon 412', '3./Grenadierbataillon 412'],
  ['4./Res. Gren. Btl. 366', '4./Grenadierbataillon 366'],
  ['4./Reservegrenadierbataillon 366', '4./Grenadierbataillon 366'],
  ['14./Reservegrenadierregiment 227', '14./Grenadierregiment 227'],
  ['15./Reservegrenadierregiment 227', '15./Grenadierregiment 227'],
  ['Stabskompanie Hafenkommando', 'Stabskompanie Hafenkommandant'],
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
 * oudeSlugs: de adressen van de andere schrijfwijzen en van OUDE_NAMEN; de site leidt ze om naar
 * deze pagina.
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
  const paginas = [...troepen].map(([sleutel, { tellingen, vermeldingen }]) => {
    // De meest gebruikte schrijfwijze wordt de naam; bij gelijkspel de eerste.
    const naam = [...tellingen].sort((a, b) => b[1] - a[1])[0][0];
    const slug = troepSlug(naam);
    const schrijfwijzen = [...tellingen.keys()];
    const vroeger = OUDE_NAMEN.filter(([, nu]) => troepSleutel(nu) === sleutel).map(([oud]) => oud);
    const oudeSlugs = [...new Set([...schrijfwijzen, ...vroeger].map(troepSlug))];
    return { naam, sleutel, slug, oudeSlugs, schrijfwijzen, vermeldingen };
  });
  // Een pagina gaat voor op een omleiding: iemand kan een oude naam opnieuw invullen.
  const inGebruik = new Set(paginas.map((p) => p.slug));
  return paginas.map((p) => ({ ...p, oudeSlugs: p.oudeSlugs.filter((s) => !inGebruik.has(s)) }));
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

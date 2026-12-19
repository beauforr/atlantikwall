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

/** Webadres van de pagina: "III./Luftwaffenjäger-Regiment 35" → "iii-luftwaffenjager-rgt-35". */
export function troepSlug(naam) {
  let slug = plat(naam)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  for (const [lang, kort] of AFKORTING) slug = slug.replace(lang, kort);
  return slug;
}

/** Wat gelijk moet zijn om dezelfde eenheid te zijn: zonder spaties, punten en streepjes. */
export const troepSleutel = (naam) => {
  let s = plat(naam).replace(/[^a-z0-9]+/g, '');
  for (const [lang, kort] of AFKORTING) s = s.replace(lang, kort);
  return s;
};

/** De namen van de pagina's waarop een regel uit "Bezetting" staat. */
export const paginaNamen = (regel) => (regel.paginas?.length ? regel.paginas : [regel.eenheid]);

/**
 * Bundelt alle vermeldingen per eenheid.
 * @template P
 * @param {{ positie: P, regel: { eenheid: string, paginas?: string[] } }[]} vermeldingen
 * @returns {{ naam: string, sleutel: string, slug: string, schrijfwijzen: string[], vermeldingen: typeof vermeldingen }[]}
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
    return { naam, sleutel, slug: troepSlug(naam), schrijfwijzen: [...tellingen.keys()], vermeldingen };
  });
}

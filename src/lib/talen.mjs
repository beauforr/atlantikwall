/**
 * Talen van de site. Elke pagina bestaat in het Nederlands (zonder voorvoegsel), in het Engels
 * (/en/) en in het Frans (/fr/). Teksten uit het CMS staan per taal in een eigen veld: het
 * basisveld is Nederlands (of een term die in elke taal gelijk is, zoals R 621), en daarnaast
 * <veld>_en en <veld>_fr.
 */
export const TALEN = ['nl', 'en', 'fr'];
export const STANDAARDTAAL = 'nl';

/** Naam van het veld voor een taal: bijschrift, bijschrift_en, bijschrift_fr. */
export const veldVoor = (basis, taal) => (taal === STANDAARDTAAL ? basis : `${basis}_${taal}`);

/** De ingevulde teksten van een veld, per taal. */
export const inTalen = (object, basis) =>
  Object.fromEntries(
    TALEN.map((t) => [t, object?.[veldVoor(basis, t)]])
      .filter(([, v]) => typeof v === 'string' && v.trim())
      .map(([t, v]) => [t, v.trim()]),
  );

/** Oude naam, nog gebruikt door de foto's: de bijschriften per taal. */
export const bijschriften = (foto) => inTalen(foto, 'bijschrift');

/**
 * Welke taal een bezoeker te zien krijgt: de gekozen taal als die er is, anders Engels, anders
 * wat er wel is (Nederlands vóór Frans). Undefined als er niets is.
 */
export function kiesTaal(beschikbaar, gekozen) {
  if (beschikbaar.includes(gekozen)) return gekozen;
  if (beschikbaar.includes('en')) return 'en';
  return TALEN.find((t) => beschikbaar.includes(t));
}

/**
 * De tekst van een veld in de taal van de pagina, volgens de regel hierboven.
 * Geeft ook de taal waarin de tekst echt staat (voor lang=""), en of het een conceptvertaling is.
 * @returns {{ tekst: string, taal: string, concept: boolean } | undefined}
 */
export function vertaald(object, basis, taal) {
  const teksten = inTalen(object, basis);
  const gekozen = kiesTaal(Object.keys(teksten), taal);
  if (!gekozen) return undefined;
  const veld = veldVoor(basis, gekozen);
  return { tekst: teksten[gekozen], taal: gekozen, concept: (object.concept ?? []).includes(veld) };
}

/**
 * Staat er in deze taal minstens één tekst op de pagina die nog nagekeken moet worden?
 * @param {[object | undefined, string][]} teksten elke tekst: het object en de naam van het veld
 * @param {string} taal
 */
export const conceptIn = (teksten, taal) => teksten.some(([object, basis]) => object && vertaald(object, basis, taal)?.concept);

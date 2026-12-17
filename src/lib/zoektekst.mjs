/** Vergelijkbare vorm: "Zeebrügge" wordt "zeebrugge", "St.-Malo" wordt "st malo". */
export const vereenvoudig = (tekst) =>
  tekst
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/**
 * Elk woord van de vraag moet het begin van een woord in de naam of het gebied zijn.
 * Namen gaan voor gebieden, en kortere namen (hogere eenheden) voor langere.
 * @template {{ titel: string, gebied?: string }} T
 * @param {T[]} eenheden
 * @param {string} vraag
 * @returns {T[]}
 */
export function zoek(eenheden, vraag) {
  const woorden = vereenvoudig(vraag).split(' ').filter(Boolean);
  if (!woorden.length) return [];
  const past = (tekst) => woorden.every((w) => ` ${tekst}`.includes(` ${w}`));
  return eenheden
    .map((eenheid) => {
      const naam = vereenvoudig(eenheid.titel);
      const score = past(naam) ? 0 : past(`${naam} ${vereenvoudig(eenheid.gebied ?? '')}`) ? 1 : -1;
      return { eenheid, score, lengte: naam.length };
    })
    .filter((r) => r.score >= 0)
    .sort((a, b) => a.score - b.score || a.lengte - b.lengte)
    .map((r) => r.eenheid);
}

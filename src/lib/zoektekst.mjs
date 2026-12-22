/** Vergelijkbare vorm: "Zeebrügge" wordt "zeebrugge", "St.-Malo" wordt "st malo". */
export const vereenvoudig = (tekst) =>
  tekst
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ß/g, 'ss')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/**
 * Elk woord van de vraag moet het begin van een woord zijn. Eerst in de naam, dan in naam en
 * gebied, dan in wat er nog bij hoort (bunkertypes, bewapening); een bijschrift (achter = true)
 * komt na de eenheden. Binnen dezelfde rang gaan kortere namen (hogere eenheden) voor. Een plaatsnaam
 * in een andere taal (plaats) telt zoals de naam zelf.
 * @template {{ titel: string, gebied?: string, plaats?: string, soort?: string, extra?: string, achter?: boolean }} T
 * @param {T[]} items
 * @param {string} vraag
 * @returns {T[]}
 */
export function zoek(items, vraag) {
  const woorden = vereenvoudig(vraag).split(' ').filter(Boolean);
  if (!woorden.length) return [];
  const past = (tekst) => woorden.every((w) => ` ${tekst}`.includes(` ${w}`));
  return items
    .map((item) => {
      const naam = vereenvoudig(item.titel);
      // Het soort ("Bunkertype", "Troep") telt als gebied: "troep" vindt dan de troepen.
      const metGebied = `${naam} ${vereenvoudig(`${item.gebied ?? ''} ${item.plaats ?? ''} ${item.soort ?? ''}`)}`;
      const score = past(naam) || (item.plaats && past(`${naam} ${vereenvoudig(item.plaats)}`))
        ? 0
        : past(metGebied)
          ? 1
          : item.extra && past(`${metGebied} ${vereenvoudig(item.extra)}`)
            ? 2
            : -1;
      return { item, score: score < 0 ? -1 : score + (item.achter ? 3 : 0), lengte: naam.length };
    })
    .filter((r) => r.score >= 0)
    .sort((a, b) => a.score - b.score || a.lengte - b.lengte)
    .map((r) => r.item);
}

/** Hoeveel tikfouten een woord mag hebben: geen bij korte woorden, één of twee bij langere. */
const toegestaan = (lengte) => (lengte >= 8 ? 2 : lengte >= 4 ? 1 : 0);

/**
 * Bewerkingsafstand (Damerau-Levenshtein, beperkt): hoeveel letters weg, erbij, anders of
 * omgewisseld. Stopt zodra de afstand groter wordt dan `max`.
 */
export function afstand(a, b, max = Infinity) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let vorige2 = [];
  let vorige = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const rij = [i];
    let kleinste = i;
    for (let j = 1; j <= b.length; j++) {
      const kost = a[i - 1] === b[j - 1] ? 0 : 1;
      let d = Math.min(vorige[j] + 1, rij[j - 1] + 1, vorige[j - 1] + kost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d = Math.min(d, vorige2[j - 2] + 1);
      rij.push(d);
      kleinste = Math.min(kleinste, d);
    }
    if (kleinste > max) return max + 1;
    vorige2 = vorige;
    vorige = rij;
  }
  return vorige[b.length];
}

/**
 * Voor als zoek() niets vindt: dezelfde vraag, maar met tikfouten ("Zeebrugee", "Arnicka"). Elk
 * woord van de vraag moet lijken op een woord (of het begin ervan) in de naam of het gebied.
 * Minst fouten eerst, dan korte namen.
 * @template {{ titel: string, gebied?: string, plaats?: string, soort?: string, achter?: boolean }} T
 * @param {T[]} items
 * @param {string} vraag
 * @returns {T[]}
 */
export function zoekBijna(items, vraag) {
  const woorden = vereenvoudig(vraag).split(' ').filter(Boolean);
  if (!woorden.length || woorden.every((w) => !toegestaan(w.length))) return [];
  return items
    .map((item) => {
      const naam = vereenvoudig(item.titel);
      const inNaam = naam.split(' ').filter(Boolean);
      const inGebied = vereenvoudig(`${item.gebied ?? ''} ${item.plaats ?? ''} ${item.soort ?? ''}`).split(' ').filter(Boolean);
      let fouten = 0;
      let enkelNaam = true;
      for (const w of woorden) {
        const max = toegestaan(w.length);
        // Heel het woord, of een begin van ongeveer dezelfde lengte (tijdens het typen).
        const lijkt = (k) =>
          Math.min(afstand(w, k, max), afstand(w, k.slice(0, w.length), max), afstand(w, k.slice(0, w.length + 1), max));
        const naamFouten = Math.min(max + 1, ...inNaam.map(lijkt));
        const gebiedFouten = Math.min(max + 1, ...inGebied.map(lijkt));
        const beste = Math.min(naamFouten, gebiedFouten);
        if (beste > max) return { item, rang: -1, lengte: 0 };
        if (naamFouten > beste) enkelNaam = false;
        fouten += beste;
      }
      // Zoals bij zoek(): wat in de naam staat, gaat voor wat enkel in het gebied staat; een
      // bijschrift komt achteraan.
      return { item, rang: fouten + (enkelNaam ? 0 : 3) + (item.achter ? 10 : 0), lengte: naam.length };
    })
    .filter((r) => r.rang >= 0)
    .sort((a, b) => a.rang - b.rang || a.lengte - b.lengte)
    .map((r) => r.item);
}

/**
 * Welke letters van de naam bij de vraag horen, om ze in de resultaten te markeren. Geeft stukken
 * [begin, einde) in de oorspronkelijke tekst. Zoals zoek(): het begin van een woord. Met bijna
 * (de vraag had tikfouten, zie zoekBijna): de hele woorden die erop lijken.
 * @param {string} titel
 * @param {string} vraag
 * @param {boolean} [bijna]
 * @returns {[number, number][]}
 */
export function markeer(titel, vraag, bijna = false) {
  const woorden = vereenvoudig(vraag).split(' ').filter(Boolean);
  // Letter per letter vereenvoudigen, en onthouden van welke letter elk stuk komt ("ß" wordt "ss").
  let tekst = '';
  const bron = [];
  let plek = 0;
  for (const letter of titel) {
    for (const k of vereenvoudig(letter) || ' ') {
      tekst += k;
      bron.push([plek, plek + letter.length]);
    }
    plek += letter.length;
  }
  const aan = new Array(tekst.length).fill(false);
  const woordenInNaam = [...tekst.matchAll(/[a-z0-9]+/g)];
  for (const w of woorden) {
    for (const { 0: woord, index } of woordenInNaam) {
      if (woord.startsWith(w)) aan.fill(true, index, index + w.length);
      else if (bijna) {
        const max = toegestaan(w.length);
        const lijkt = Math.min(
          afstand(w, woord, max),
          afstand(w, woord.slice(0, w.length), max),
          afstand(w, woord.slice(0, w.length + 1), max),
        );
        if (max && lijkt <= max) aan.fill(true, index, index + Math.min(woord.length, w.length + 1));
      }
    }
  }
  /** @type {[number, number][]} */
  const stukken = [];
  aan.forEach((ja, i) => {
    if (!ja) return;
    const [van, tot] = bron[i];
    const laatste = stukken.at(-1);
    if (laatste && laatste[1] >= van) laatste[1] = Math.max(laatste[1], tot);
    else stukken.push([van, tot]);
  });
  return stukken;
}

import { vereenvoudig } from './zoektekst.mjs';

/**
 * Namen van dezelfde plaats in het Nederlands, Frans, Engels en Duits, zodat wie "Duinkerke" zoekt
 * ook "Dunkerque" vindt. Enkel gangbare namen; een plaats die hier niet staat, is gewoon vindbaar
 * onder de naam die in het veld "Gemeente" staat.
 */
const PLAATSEN = [
  ['Duinkerke', 'Dunkerque', 'Dunkirk', 'Dünkirchen'],
  ['Calais', 'Kales'],
  ['Grevelingen', 'Gravelines', 'Gravelingen'],
  ['Zuidkote', 'Zuydcoote'],
  ['Boulogne-sur-Mer', 'Bonen'],
  ['Sint-Omaars', 'Saint-Omer'],
  ['De Panne', 'La Panne'],
  ['Koksijde', 'Coxyde'],
  ['Oostduinkerke', 'Oost-Duinkerke'],
  ['Nieuwpoort', 'Nieuport'],
  ['Veurne', 'Furnes'],
  ['Oostende', 'Ostend', 'Ostende'],
  ['Brugge', 'Bruges', 'Brügge'],
  ['Zeebrugge', 'Zeebruges', 'Zeebrügge'],
  ['Gent', 'Gand', 'Ghent'],
  ['Antwerpen', 'Anvers', 'Antwerp'],
  ['Vlissingen', 'Flessingue', 'Flushing'],
  ['Den Haag', '’s-Gravenhage', 'La Haye', 'The Hague'],
  ['Hoek van Holland', 'Hook of Holland'],
].map((namen) => namen.map((naam) => ({ naam, kort: vereenvoudig(naam) })));

/** Een plaatsnaam telt niet mee als hij het einde is van een andere: Oost-Duinkerke is Duinkerke niet. */
const staatIn = (kort, tekst) => new RegExp(`(?<!\\b(?:oost|west|noord|zuid|nieuw|petit|grand) )\\b${kort}\\b`).test(tekst);

/**
 * De andere namen van elke plaats die in deze teksten voorkomt.
 * @param {(string | undefined)[]} teksten
 * @returns {string[]}
 */
export function andereNamen(...teksten) {
  const tekst = vereenvoudig(teksten.filter(Boolean).join(' | '));
  return PLAATSEN.filter((namen) => namen.some(({ kort }) => staatIn(kort, tekst))).flatMap((namen) =>
    namen.filter(({ kort }) => !staatIn(kort, tekst)).map(({ naam }) => naam),
  );
}

/**
 * Eén schrijfwijze per gemeente, anders staat ze twee keer in "Per gemeente". "Bray Dunes" en
 * "bray-dunes" worden "Bray-Dunes" als dat het vaakst voorkomt; bij gelijke stand wint die met de
 * meeste hoofdletters en streepjes. Enkel voor de weergave: het bestand verandert niet.
 * @param {(string | undefined)[]} namen
 * @returns {(naam: string | undefined) => string | undefined}
 */
export function eenSchrijfwijze(namen) {
  /** @type {Map<string, Map<string, number>>} */
  const telling = new Map();
  for (const naam of namen) {
    if (!naam) continue;
    const sleutel = vereenvoudig(naam);
    const vormen = telling.get(sleutel) ?? new Map();
    telling.set(sleutel, vormen.set(naam, (vormen.get(naam) ?? 0) + 1));
  }
  const verzorgd = (naam) => naam.match(/[\p{Lu}-]/gu)?.length ?? 0;
  const beste = new Map(
    [...telling].map(([sleutel, vormen]) => [
      sleutel,
      [...vormen].sort(([a, n], [b, m]) => m - n || verzorgd(b) - verzorgd(a))[0][0],
    ]),
  );
  return (naam) => naam && (beste.get(vereenvoudig(naam)) ?? naam);
}

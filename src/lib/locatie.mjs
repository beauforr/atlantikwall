// Leest het veld "Locatie" uit het CMS: coördinaten in allerlei schrijfwijzen,
// of een geplakte Google Maps-link.

/**
 * Het gebied waarin posities mogen liggen: van de Wadden tot de Spaanse grens.
 * Breid dit uit als er ooit posities in Denemarken of Noorwegen bijkomen.
 */
export const GEBIED = { zuid: 43, noord: 54, west: -6, oost: 9 };

const KORTE_LINK = /^https?:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps|g\.co\/kgs)\//i;
const HULP =
  'Klik in Google Maps met de rechtermuisknop op de plek, klik op de coördinaten bovenaan en plak ze hier, bv. 51.40123, 3.54321';

const inGebied = ({ lat, lng }) =>
  lat >= GEBIED.zuid && lat <= GEBIED.noord && lng >= GEBIED.west && lng <= GEBIED.oost;

const toon = ({ lat, lng }) => `${lat}, ${lng}`;

function decodeer(tekst) {
  try {
    return decodeURIComponent(tekst.replace(/\+/g, ' '));
  } catch {
    return tekst;
  }
}

/** Twee getallen uit vrije tekst, of undefined. */
function leesPaar(tekst) {
  let t = tekst
    .trim()
    .replace(/[′’´`]/g, "'")
    .replace(/[″”“]|''/g, '"')
    .replace(/−/g, '-');

  // Nederlandse komma's: "51,40123 3,54321" of "51,40123, 3,54321"
  if (!t.includes('.') && /\d,\d+\s*[;,\s]\s*[NESW-]?\s*\d+,\d/i.test(t)) {
    t = t.replace(/(\d),(\d)/g, '$1.$2');
  }

  // Een getal, eventueel met graden/minuten/seconden. De windletter staat overal ervoor
  // ("N 51.4 E 3.5") of overal erna ("51.4 N 3.5 E").
  const dms =
    /([-+]?\d+(?:\.\d+)?)\s*(?:°\s*(?:(\d+(?:\.\d+)?)\s*'\s*)?(?:(\d+(?:\.\d+)?)\s*"\s*)?)?/.source;
  const letterEerst = /^[(\s]*[NESW]/i.test(t);
  const getal = new RegExp(letterEerst ? `([NESW])\\s*${dms}` : `()${dms}([NESW](?![a-z]))?`, 'gi');
  const delen = [...t.matchAll(getal)].map(([, voor, graden, min = 0, sec = 0, na]) => {
    const g = Number(graden);
    const grootte = Math.abs(g) + min / 60 + sec / 3600;
    const letter = (letterEerst ? voor : na)?.toUpperCase();
    const negatief = g < 0 || letter === 'S' || letter === 'W';
    return { waarde: Number((negatief ? -grootte : grootte).toFixed(6)), letter };
  });
  if (delen.length !== 2) return;
  // Na het weghalen van de getallen mag er enkel leesteken overblijven.
  if (/[^\s,;()/]/.test(t.replace(getal, ''))) return;
  // "51,3" is dubbelzinnig: één getal met komma of twee gehele getallen?
  if (!/[.°]/.test(t)) return;

  const [a, b] = delen;
  const omgekeerd = /[EW]/.test(a.letter ?? '') || /[NS]/.test(b.letter ?? '');
  return omgekeerd ? { lat: b.waarde, lng: a.waarde } : { lat: a.waarde, lng: b.waarde };
}

/** Coördinaten uit een volledige Google Maps-URL, of undefined. */
function leesLink(link) {
  let url;
  try {
    url = new URL(link);
  } catch {
    return;
  }
  // Toestemmingspagina van Google: de echte link zit erin verpakt.
  const verpakt = url.searchParams.get('continue');
  if (verpakt) return leesLink(verpakt);

  // 1. De speld zelf (nauwkeuriger dan het midden van het kaartbeeld).
  const speld = [...decodeer(link).matchAll(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/g)].at(-1);
  if (speld) return { lat: Number(speld[1]), lng: Number(speld[2]) };

  // 2. Coördinaten als zoekopdracht.
  for (const naam of ['q', 'query', 'll', 'destination', 'center']) {
    const paar = leesPaar(url.searchParams.get(naam)?.replace(/^loc:/, '') ?? '');
    if (paar) return paar;
  }
  const inPad = /\/maps\/(?:place|search)\/([^/@]+)/.exec(url.pathname);
  const uitPad = inPad && leesPaar(decodeer(inPad[1]));
  if (uitPad) return uitPad;

  // 3. Het midden van het kaartbeeld.
  const midden = /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/.exec(decodeer(url.pathname));
  if (midden) return { lat: Number(midden[1]), lng: Number(midden[2]) };
}

/**
 * @param {string} invoer
 * @returns {{ lat: number, lng: number } | { korteLink: string } | { fout: string }}
 */
export function leesLocatie(invoer) {
  const link = /https?:\/\/\S+/i.exec(invoer)?.[0];
  if (link && KORTE_LINK.test(link)) return { korteLink: link };

  const punt = link ? leesLink(link) : leesPaar(invoer);
  if (!punt) {
    return {
      fout: link
        ? `in deze link staan geen coördinaten (${link}). ${HULP}`
        : `"${invoer}" is geen geldige locatie. ${HULP}`,
    };
  }
  if (inGebied(punt)) return punt;

  const omgewisseld = { lat: punt.lng, lng: punt.lat };
  if (inGebied(omgewisseld)) {
    return {
      fout: `breedte- en lengtegraad lijken omgewisseld: er staat "${toon(punt)}", bedoel je "${toon(omgewisseld)}"?`,
    };
  }
  return {
    fout:
      `${toon(punt)} ligt buiten het gebied van deze site ` +
      `(breedtegraad ${GEBIED.zuid} tot ${GEBIED.noord}, lengtegraad ${GEBIED.west} tot ${GEBIED.oost}). ` +
      'Controleer de cijfers; ten westen van Greenwich (bv. Bretagne) hoort er een min voor het tweede getal.',
  };
}

/** Zo dicht moet een herstelde locatie bij een andere positie uit dezelfde tak liggen, in meter. */
const BUURT = 50_000;

/**
 * Herstelt een tikfout in een locatie die leesLocatie weigert: een punt, een komma of niets tussen
 * de twee getallen, geen punt in het tweede getal, of de twee getallen omgewisseld.
 * Gebruikt precies de getypte cijfers. Vaak kan dat op meer dan één manier: "51.038147.2348595" is
 * 51.038147, 2.348595 (Duinkerke) of 51.03814, 7.2348595 (Duitsland). Daarom telt enkel een lezing
 * in de buurt van andere posities, en gebeurt er niets als er geen of meer dan één overblijft.
 * @param {string} invoer
 * @param {{ lat: number, lng: number }[]} buren
 * @returns {{ lat: number, lng: number } | undefined}
 */
export function herstelLocatie(invoer, buren) {
  const t = invoer.trim();
  const paar = leesPaar(t);
  const lezingen = paar ? [{ lat: paar.lng, lng: paar.lat }] : [];
  // In GEBIED heeft de lengtegraad altijd één cijfer voor het punt.
  for (const vorm of [
    /^(\d\d)[.,](\d{3,})[\s.,;]+(-?\d)[.,]?(\d{3,})$/, // 51.038147.2348595
    /^(\d\d)[.,](\d{3,})(\d)[.,](\d{3,})$/, // 51.0381472.348595
  ]) {
    const m = vorm.exec(t);
    if (m) lezingen.push(leesPaar(`${m[1]}.${m[2]}, ${m[3]}.${m[4]}`));
  }
  const mogelijk = lezingen.filter((p) => inGebied(p) && buren.some((b) => meters(p, b) < BUURT));
  return mogelijk.length === 1 ? mogelijk[0] : undefined;
}

/**
 * Afstand in meter tussen twee punten op aarde (haversine).
 * @param {{ lat: number, lng: number }} a
 * @param {{ lat: number, lng: number }} b
 */
export function meters(a, b) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(h));
}

/**
 * Een afstand om te lezen: "350 m", "1,2 km", "24 km".
 * @param {number} m
 * @param {string} locale
 */
export const toonAfstand = (m, locale) =>
  m < 950
    ? `${Math.max(10, Math.round(m / 10) * 10)} m`
    : `${new Intl.NumberFormat(locale, { maximumFractionDigits: m < 20_000 ? 1 : 0 }).format(m / 1000)} km`;

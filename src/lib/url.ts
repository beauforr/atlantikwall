import { STANDAARDTAAL, TALEN } from './talen.mjs';

const basis = import.meta.env.BASE_URL.replace(/\/$/, '');

/**
 * Maakt van een pad binnen de site ("/aok-15/") een URL die ook onder /<repo>/ werkt. Letters als
 * ß en œ worden gecodeerd zoals de browser het doet; wat al gecodeerd was, blijft zo.
 */
export const url = (pad: string) =>
  `${basis}/${encodeURI(pad.replace(/^\//, '')).replaceAll('%25', '%')}`;

/** De talen met een eigen voorvoegsel in het adres: /en/, /fr/. */
export const ANDERE_TALEN = TALEN.filter((t) => t !== STANDAARDTAAL);

/** Hetzelfde pad in een taal: "/kaart/" wordt "/en/kaart/". Nederlands heeft geen voorvoegsel. */
export const taalPad = (pad: string, taal: string) =>
  taal === STANDAARDTAAL ? pad : `/${taal}${pad.startsWith('/') ? pad : `/${pad}`}`;

/** URL van een pad in een taal. */
export const link = (pad: string, taal: string) => url(taalPad(pad, taal));

/** Voor getStaticPaths van de pagina's onder src/pages/[taal]/. */
export const andereTalen = () => ANDERE_TALEN.map((taal) => ({ params: { taal } }));

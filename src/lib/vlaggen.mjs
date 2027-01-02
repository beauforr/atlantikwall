/**
 * Kleine vlaggen, zelf getekend in een vak van 18 bij 12: Windows toont vlag-emoji als letters. Op deze
 * grootte zijn wapenschilden vereenvoudigd. Enkel waar een land iets uitlegt: bij een buitgemaakt wapen, bij
 * de letters op de pagina Afkortingen en bij Buiten de Atlantikwall. Niet bij talen, en niet bij Duitse troepen.
 */
const vlak = (x, y, b, h, kleur) => `<path fill="${kleur}" d="M${x} ${y}h${b}v${h}h-${b}z"/>`;
const staand = (...kleuren) => kleuren.map((k, n) => vlak(n * 6, 0, 6, 12, k)).join('');
const liggend = (...kleuren) => kleuren.map((k, n) => vlak(0, (n * 12) / kleuren.length, 18, 12 / kleuren.length, k)).join('');
/** Een Scandinavisch kruis: [dikte, kleur], de breedste eerst. */
const kruis = (grond, ...armen) =>
  vlak(0, 0, 18, 12, grond) + armen.map(([d, k]) => vlak(0, 6 - d / 2, 18, d, k) + vlak(6.5 - d / 2, 0, d, 12, k)).join('');

/** Per land, zoals in de keuzelijst "Land" in .pages.yml; daarnaast twee landen die niet meer bestaan. */
export const VLAGGEN = {
  België: staand('#000', '#fdda24', '#ef3340'),
  Denemarken: kruis('#c8102e', [1.8, '#fff']),
  Duitsland: liggend('#000', '#d00', '#ffce00'),
  Finland: kruis('#fff', [3, '#002f6c']),
  Frankrijk: staand('#0055a4', '#fff', '#ef4135'),
  Griekenland:
    liggend(...Array.from({ length: 9 }, (_, n) => (n % 2 ? '#fff' : '#0d5eaf'))) +
    vlak(0, 0, 6.67, 6.67, '#0d5eaf') +
    vlak(0, 2.67, 6.67, 1.33, '#fff') +
    vlak(2.67, 0, 1.33, 6.67, '#fff'),
  Italië: staand('#008c45', '#fff', '#cd212a'),
  Kroatië:
    liggend('#f00', '#fff', '#171796') +
    '<path fill="#fff" d="M6.6 3.2h4.8v3.6a2.4 2.4 0 01-4.8 0z"/>' +
    '<path fill="#f00" d="M6.6 3.2h1.2v1.2H6.6zM9 3.2h1.2v1.2H9zM7.8 4.4H9v1.2H7.8zM10.2 4.4h1.2v1.2h-1.2zM6.6 5.6h1.2v1.2H6.6zM9 5.6h1.2v1.2H9zM7.8 6.8H9V8H7.8zM10.2 6.8h1.2a2.4 2.4 0 01-1.2 2.08z"/>',
  Luxemburg: liggend('#ef3340', '#fff', '#00a3e0'),
  Nederland: liggend('#ae1c28', '#fff', '#21468b'),
  Noorwegen: kruis('#ba0c2f', [3.2, '#fff'], [1.6, '#00205b']),
  Oostenrijk: liggend('#c8102e', '#fff', '#c8102e'),
  Polen: liggend('#fff', '#dc143c'),
  Slovenië:
    liggend('#fff', '#005da4', '#ed1c24') +
    '<path fill="#ed1c24" d="M3 2.2h3.6v3.2c0 1.4-.9 2.1-1.8 2.5C3.9 7.5 3 6.8 3 5.4z"/>' +
    '<path fill="#005da4" d="M3.3 2.2h3v3.2c0 1.2-.7 1.8-1.5 2.1-.8-.3-1.5-.9-1.5-2.1z"/>' +
    '<path fill="#fff" d="M4.8 3.7l1.4 2.3c-.2.6-.7 1-1.4 1.3-.7-.3-1.2-.7-1.4-1.3z"/>',
  Spanje: vlak(0, 0, 18, 12, '#aa151b') + vlak(0, 3, 18, 6, '#f1bf00'),
  Tsjechië: liggend('#fff', '#d7141a') + '<path fill="#11457e" d="M0 0l9 6-9 6z"/>',
  'Verenigd Koninkrijk':
    vlak(0, 0, 18, 12, '#012169') +
    '<path stroke="#fff" stroke-width="2.4" d="M0 0l18 12M18 0L0 12"/>' +
    // De rode armen liggen telkens aan één kant van de diagonaal.
    '<path fill="#c8102e" d="M9 6L-1.5-1l-.44.67L8.56 6.67zM9 6L-1.5 13l.44.67L9.44 6.67zM9 6L19.5 13l.44-.67L9.44 5.33zM9 6L19.5-1l-.44-.67L8.56 5.33z"/>' +
    '<path stroke="#fff" stroke-width="4" d="M9 0v12M0 6h18"/><path stroke="#c8102e" stroke-width="2.4" d="M9 0v12M0 6h18"/>',
  Zwitserland: vlak(0, 0, 18, 12, '#da291c') + vlak(7.9, 2.4, 2.2, 7.2, '#fff') + vlak(5.4, 4.9, 7.2, 2.2, '#fff'),
  Joegoslavië: liggend('#003893', '#fff', '#de0000'),
  'Sovjet-Unie':
    vlak(0, 0, 18, 12, '#c00') +
    '<path fill="#ffd700" d="M4.5 .7l.3 .9h.9l-.7 .55 .27 .9-.77-.55-.77 .55 .27-.9-.7-.55h.9z"/>' +
    '<path fill="none" stroke="#ffd700" stroke-width=".7" d="M4.9 3.5c1.7 .7 1.7 3.3-.3 3.5-.7 0-1.2-.3-1.6-.7M3.3 4.3l2.9 2.9M2.9 4.9l1.1-1.1"/>',
};

/** De letter achter een buitgemaakt wapen (zie afkortingen.mjs), en de vlag van dat land toen. */
export const HERKOMST = {
  b: 'België',
  d: 'Denemarken',
  e: 'Verenigd Koninkrijk',
  f: 'Frankrijk',
  h: 'Nederland',
  i: 'Italië',
  j: 'Joegoslavië',
  n: 'Noorwegen',
  p: 'Polen',
  // De Russische wapens op deze site zijn modellen uit de jaren 30.
  r: 'Sovjet-Unie',
  // De vlag van Tsjecho-Slowakije is die van het huidige Tsjechië.
  t: 'Tsjechië',
};

/**
 * De letters van de landen in de naam van een wapen: "7,5 cm FK (b)" geeft ["b"]. Bij een radar
 * (Fu.MG, Fu.SE) is het geen land: de T van "Fu.MG 39 (T)" is de maker, Telefunken.
 */
export function herkomst(wapen) {
  if (/fu\.?\s*(mg|se)\b|würzburg/i.test(wapen)) return [];
  return [...new Set([...wapen.matchAll(/\(([a-z])\)/g)].map(([, letter]) => letter))].filter((l) => l in HERKOMST);
}

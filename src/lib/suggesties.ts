import { STANDAARDTAAL } from './talen.mjs';
import { afstand, zoek, zoekBijna } from './zoektekst.mjs';

interface Treffer {
  href: string;
  titel: string;
  gebied?: string;
  pad?: string;
}
/** Zoveel suggesties toont de 404-pagina. */
const MAX = 5;

/**
 * Op de 404-pagina: het adres dat niet bestaat als zoekvraag. Wie /stp-arnica/ typt, krijgt
 * Stp. Arnika voorgesteld. Eerst het laatste deel van het adres, dan de delen erboven.
 */
export async function startSuggesties(blok: HTMLElement) {
  const talen = JSON.parse(blok.dataset.talen!) as Record<string, { bron: string; kop: string }>;
  const basis = blok.dataset.basis!;
  let pad = location.pathname.startsWith(basis) ? location.pathname.slice(basis.length) : location.pathname;
  try {
    pad = decodeURIComponent(pad);
  } catch {
    // Een kapot gecodeerd adres: zoek dan op wat er staat.
  }
  const delen = pad.split('/').filter(Boolean);
  const taal = delen[0] in talen && delen[0] !== STANDAARDTAAL ? delen.shift()! : STANDAARDTAAL;
  if (!delen.length) return;

  let alles: Treffer[];
  try {
    const antwoord = await fetch(talen[taal].bron);
    if (!antwoord.ok) return;
    const bron = (await antwoord.json()) as { eenheden: Treffer[]; types: Treffer[]; troepen: Treffer[] };
    alles = [...bron.eenheden, ...bron.types, ...bron.troepen];
  } catch {
    return;
  }

  // Wat het meest op het gevraagde adres lijkt: dezelfde tak in de boom gaat voor.
  const gevraagd = delen.join('/');
  const gedeeld = (t: Treffer) => {
    const a = (t.pad ?? '').split('/');
    const b = gevraagd.split('/');
    let n = 0;
    while (n < a.length && a[n] === b[n]) n++;
    return n;
  };
  // Eerst het adres zelf: het laatste deel met een tikfout ("stp-arnica" voor "stp-arnika").
  const laatste = delen.at(-1)!.toLowerCase();
  const max = Math.max(1, Math.floor(laatste.length / 4));
  const slug = (t: Treffer) => {
    try {
      return decodeURIComponent(new URL(t.href, location.href).pathname.split('/').filter(Boolean).at(-1) ?? '');
    } catch {
      return '';
    }
  };
  const opAdres = alles
    .map((t) => ({ t, d: afstand(laatste, slug(t).toLowerCase(), max) }))
    .filter(({ d }) => d <= max)
    .sort((a, b) => a.d - b.d)
    .map(({ t }) => t);
  // Dan als zoekvraag, deel per deel van onder naar boven.
  let opNaam: Treffer[] = [];
  for (const deel of [...delen].reverse()) {
    const vraag = deel.replace(/[-_.+]+/g, ' ');
    opNaam = zoek(alles, vraag);
    if (!opNaam.length) opNaam = zoekBijna(alles, vraag);
    if (opNaam.length) break;
  }
  let gevonden = [...new Set([...opAdres, ...opNaam])];
  if (!gevonden.length) return;
  gevonden = gevonden
    .map((t, i) => ({ t, i, n: gedeeld(t), adres: opAdres.includes(t) }))
    .sort((a, b) => Number(b.adres) - Number(a.adres) || b.n - a.n || a.i - b.i)
    .map(({ t }) => t)
    .slice(0, MAX);

  const kop = blok.querySelector('h2')!;
  kop.textContent = talen[taal].kop;
  kop.lang = taal;
  blok.querySelector('ul')!.replaceChildren(...gevonden.map(rij));
  blok.hidden = false;
}

function rij(t: Treffer) {
  const li = document.createElement('li');
  const a = document.createElement('a');
  a.href = t.href;
  const tekst = document.createElement('span');
  tekst.className = 'plank-tekst';
  const naam = document.createElement('span');
  naam.className = 'plank-naam';
  const duits = document.createElement('span');
  duits.lang = 'de';
  duits.textContent = t.titel;
  naam.append(duits);
  tekst.append(naam);
  if (t.gebied) {
    const onder = document.createElement('span');
    onder.className = 'plank-onder';
    onder.textContent = t.gebied;
    tekst.append(onder);
  }
  a.append(tekst);
  a.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 2l6 6-6 6"/></svg>');
  li.append(a);
  return li;
}

import { STANDAARDTAAL, TALEN } from './talen.mjs';

/**
 * Een kaartje bij een link naar een bunkertype ("R 622"): een foto van het type, de naam en op
 * hoeveel plaatsen het voorkomt, zodra de muis op de link rust of het toetsenbord erop staat. Zelfde
 * gedrag als het kaartje bij een eenheid (eenheidkaart.ts). De gegevens komen uit
 * /bunkertypes.json in de taal van de pagina, pas bij de eerste link. Zonder JavaScript blijft het
 * een gewone link.
 */

interface Voorbeeld {
  naam: string;
  plaatsen: string;
  foto?: string;
}

const basis = import.meta.env.BASE_URL.replace(/\/$/, '');

/** Van een link naar een bunkertype de slug: "/en/bunkertypes/r622/" wordt "r622". */
export function bunkerVan(link: HTMLAnchorElement) {
  if (link.origin !== location.origin || link.hash) return;
  let pad = decodeURI(link.pathname);
  if (basis && pad.startsWith(basis)) pad = pad.slice(basis.length);
  const delen = pad.split('/').filter(Boolean);
  if (TALEN.includes(delen[0])) delen.shift();
  return delen.length === 2 && delen[0] === 'bunkertypes' ? delen[1] : undefined;
}

let gegevens: Promise<Record<string, Voorbeeld>> | undefined;
/** Eén keer ophalen, in de taal van de pagina: het aantal plaatsen staat er al vertaald in. */
const laad = () => {
  const taal = document.documentElement.lang;
  const voor = taal && taal !== STANDAARDTAAL && TALEN.includes(taal) ? `/${taal}` : '';
  return (gegevens ??= fetch(`${basis}${voor}/bunkertypes.json`)
    .then((r) => (r.ok ? r.json() : {}))
    .catch(() => ({})));
};

export function startBunkerkaart() {
  // Niet in de lijst met alle types (daar staan de plaatsen al) en niet in de balk of het menu.
  const links = [...document.querySelectorAll<HTMLAnchorElement>('main a[href]')].filter(
    (a) => bunkerVan(a) && !a.closest('.planken, .kaart-vlak') && a.pathname !== location.pathname,
  );
  if (!links.length) return;

  const kaart = document.createElement('div');
  kaart.className = 'begripkaart eenheidkaart bunkerkaart';
  kaart.id = 'bunkerkaart';
  kaart.setAttribute('role', 'tooltip');
  kaart.hidden = true;
  const beeld = document.createElement('img');
  beeld.alt = '';
  beeld.decoding = 'async';
  beeld.className = 'vervaagt';
  const naam = document.createElement('strong');
  naam.lang = 'de';
  const plaatsen = document.createElement('p');
  kaart.append(beeld, naam, plaatsen);
  document.body.append(kaart);

  let huidig: HTMLAnchorElement | undefined;
  let wacht: number | undefined;

  /** Vult het kaartje en zet het bij de link; niets als het type (nog) niet in de gegevens staat. */
  async function toon(link: HTMLAnchorElement) {
    huidig = link;
    const v = (await laad())[bunkerVan(link)!];
    if (huidig !== link || !v) return;
    beeld.hidden = !v.foto;
    // Een andere foto: opnieuw laten invloeien (startBeeldenIn in bediening.ts).
    if (v.foto && beeld.getAttribute('src') !== v.foto) {
      beeld.classList.remove('geladen');
      beeld.src = v.foto;
    } else if (!v.foto) beeld.removeAttribute('src');
    naam.textContent = v.naam;
    plaatsen.textContent = v.plaatsen;
    link.setAttribute('aria-describedby', kaart.id);
    kaart.hidden = false;
    kaart.classList.remove('open');
    plaats(link);
    requestAnimationFrame(() => kaart.classList.add('open'));
  }
  function verberg() {
    clearTimeout(wacht);
    huidig?.removeAttribute('aria-describedby');
    huidig = undefined;
    kaart.hidden = true;
    kaart.classList.remove('open');
  }

  /** Onder de link, of erboven als daar geen plaats is; nooit buiten het venster. */
  function plaats(link: HTMLAnchorElement) {
    const r = link.getBoundingClientRect();
    const k = kaart.getBoundingClientRect();
    // De foto is er nog niet altijd: reken met haar vaste hoogte (zie .eenheidkaart img).
    const hoogte = Math.max(k.height, beeld.hidden ? 0 : 160);
    const marge = 8;
    const left = Math.min(Math.max(marge, r.left), innerWidth - k.width - marge);
    const opOnder = r.bottom + 8 + hoogte < innerHeight;
    const top = opOnder ? r.bottom + 8 : r.top - 8 - k.height;
    kaart.style.left = `${left + scrollX}px`;
    kaart.style.top = `${top + scrollY}px`;
    kaart.dataset.kant = opOnder ? 'onder' : 'boven';
  }

  // Met een muis die kan zweven; op een aanraakscherm gaat een tik meteen naar de pagina.
  const zweeft = matchMedia('(hover: hover)').matches;
  for (const link of links) {
    if (zweeft) {
      link.addEventListener('mouseenter', () => {
        clearTimeout(wacht);
        void laad();
        wacht = window.setTimeout(() => void toon(link), 300);
      });
      link.addEventListener('mouseleave', () => {
        clearTimeout(wacht);
        wacht = window.setTimeout(verberg, 120);
      });
    }
    link.addEventListener('focus', () => link.matches(':focus-visible') && void toon(link));
    link.addEventListener('blur', verberg);
  }
  kaart.addEventListener('mouseenter', () => clearTimeout(wacht));
  kaart.addEventListener('mouseleave', verberg);
  document.addEventListener('keydown', (e) => e.key === 'Escape' && verberg());
  addEventListener('scroll', () => huidig && !kaart.hidden && !kaart.matches(':hover') && plaats(huidig), {
    passive: true,
  });
}

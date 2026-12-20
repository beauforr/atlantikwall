import { bunkerVan } from './bunkerkaart';
import { TALEN } from './talen.mjs';

/**
 * Een kaartje bij een link naar een andere eenheid in de tekst: foto, naam, soort en waar ze onder
 * hangt, zodra de muis op de link rust of het toetsenbord erop staat. Zo zie je waar je heen gaat
 * zonder de pagina te verlaten. De gegevens komen uit /voorbeelden.json, pas bij de eerste link.
 */

interface Voorbeeld {
  titel: string;
  type?: string;
  onder: string;
  bunkers?: string;
  foto?: string;
}

const basis = import.meta.env.BASE_URL.replace(/\/$/, '');

/** Van een adres op deze site naar het pad van een eenheid: "/en/aok-15/kva-b/" wordt "aok-15/kva-b". */
function padVan(link: HTMLAnchorElement) {
  if (link.origin !== location.origin || link.hash) return;
  let pad = decodeURI(link.pathname);
  if (basis && pad.startsWith(basis)) pad = pad.slice(basis.length);
  const delen = pad.split('/').filter(Boolean);
  if (TALEN.includes(delen[0])) delen.shift();
  return delen.join('/');
}

let gegevens: Promise<Record<string, Voorbeeld>> | undefined;
const laad = () =>
  (gegevens ??= fetch(`${basis}/voorbeelden.json`)
    .then((r) => (r.ok ? r.json() : {}))
    .catch(() => ({})));

export function startEenheidkaart() {
  const hier = padVan(Object.assign(document.createElement('a'), { href: location.pathname }));
  const links = [...document.querySelectorAll<HTMLAnchorElement>('.tekst a[href]:not(.begrip)')].filter((a) => {
    const pad = padVan(a);
    // Een link naar een bunkertype krijgt haar eigen kaartje (bunkerkaart.ts).
    return pad && pad !== hier && !bunkerVan(a);
  });
  if (!links.length) return;

  const kaart = document.createElement('div');
  kaart.className = 'begripkaart eenheidkaart';
  kaart.id = 'eenheidkaart';
  kaart.setAttribute('role', 'tooltip');
  kaart.hidden = true;
  const beeld = document.createElement('img');
  beeld.alt = '';
  beeld.decoding = 'async';
  beeld.className = 'vervaagt';
  const soort = document.createElement('small');
  soort.lang = 'de';
  const naam = document.createElement('strong');
  naam.lang = 'de';
  const onder = document.createElement('p');
  onder.lang = 'de';
  kaart.append(beeld, soort, naam, onder);
  document.body.append(kaart);

  let huidig: HTMLAnchorElement | undefined;
  let wacht: number | undefined;

  async function toon(link: HTMLAnchorElement) {
    huidig = link;
    const v = (await laad())[padVan(link)!];
    // Intussen naar een andere link gegaan, of de eenheid bestaat niet (meer).
    if (huidig !== link || !v) return;
    beeld.hidden = !v.foto;
    // Een andere foto: opnieuw laten invloeien (startBeeldenIn in bediening.ts).
    if (v.foto && beeld.getAttribute('src') !== v.foto) {
      beeld.classList.remove('geladen');
      beeld.src = v.foto;
    } else if (!v.foto) beeld.removeAttribute('src');
    soort.textContent = [v.type, v.bunkers].filter(Boolean).join(' · ');
    soort.hidden = !soort.textContent;
    naam.textContent = v.titel;
    onder.textContent = v.onder;
    onder.hidden = !v.onder;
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

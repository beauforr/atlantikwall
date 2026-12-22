/**
 * Een reeks foto's in rijen die precies de breedte vullen, elke foto in haar eigen vorm (niets
 * bijgesneden), zoals een fotoboek. Een groep foto's met één bijschrift blijft samen: in één rij, of
 * over meer rijen als ze anders te klein zou worden. Op een telefoon staan er hoogstens twee naast elkaar.
 *
 * Per rij een hoogte zodat de groepen samen de breedte vullen; die hoogte blijft dicht bij --rij
 * (fotos.css). Een laatste rij die niet vol raakt, wordt niet uitgerekt. Ingeklapt vult de laatste rij
 * zich aan met foto's van achter "Alle foto's tonen" (data-aanvulling), zodat ze toch vol is.
 * De breedte van elke groep (--b) en de verhouding van elke foto (--r) gaan via CSSOM: de Content
 * Security Policy laat geen style-attributen in de HTML toe.
 *
 * Zonder JavaScript staan alle foto's in een eenvoudig rooster, ook die van "Alle foto's tonen".
 */

interface Groep {
  el: HTMLElement;
  links: HTMLElement[];
  /** Som van de verhoudingen (breedte / hoogte) van de foto's. */
  s: number;
  n: number;
}

/** Hoeveel hoger dan --rij een rij mag worden om de breedte te vullen. */
const MAX_HOGER = 1.6;
/** Wordt een groep op één rij lager dan dit deel van --rij, dan gaat ze over meer rijen. */
const MIN_LAGER = 0.7;
/** Op een telefoon: hoe hoog een foto hoogstens wordt (in keer --rij), en hoe smal ze mag zijn (px). */
const SMAL_HOOGSTE = 2.8;
const SMAL_SMALST = 130;
const telefoon = matchMedia('(width <= 40rem)');

const px = (el: HTMLElement, naam: string) => {
  const waarde = getComputedStyle(el).getPropertyValue(naam).trim();
  const getal = parseFloat(waarde);
  return waarde.endsWith('rem') ? getal * parseFloat(getComputedStyle(document.documentElement).fontSize) : getal;
};

export function startFotos(reeks: HTMLElement) {
  if (reeks.dataset.klaar) return;
  reeks.dataset.klaar = '';
  if (!reeks.classList.contains('enkel')) {
    const groepen: Groep[] = [...reeks.querySelectorAll<HTMLElement>('.fotogroep')].map((el) => {
      const links = [...el.querySelectorAll<HTMLElement>('a[data-r]')];
      let s = 0;
      for (const a of links) {
        const r = Number(a.dataset.r) || 1.5;
        a.style.setProperty('--r', String(r));
        s += r;
      }
      return { el, links, s, n: links.length };
    });
    reeks.classList.add('rijen');
    const schik = () => verdeel(reeks, groepen);
    let breedte = 0;
    new ResizeObserver(([item]) => {
      // Enkel bij een andere breedte: een hogere reeks (bv. na openklappen) verandert niets.
      if (Math.abs(item.contentRect.width - breedte) < 1) return;
      breedte = item.contentRect.width;
      schik();
    }).observe(reeks);
    reeks.addEventListener('opengeklapt', schik);
  }

  const meer = reeks.querySelector<HTMLButtonElement>('button.meer');
  if (!meer) return;
  reeks.classList.add('ingeklapt');
  meer.hidden = false;
  meer.addEventListener('click', () => toonAlles(reeks, true, true));
}

const verhouding = (a: HTMLElement) => Number(a.dataset.r) || 1.5;

/**
 * Een groep over de volle breedte, haar foto's gelijk verdeeld over dit aantal rijen (en hoogstens
 * perRij naast elkaar). Geen foto wordt hoger dan hoogste.
 */
function overRijen(groep: Groep, W: number, g: number, rijen: number, perRij: number, hoogste: number) {
  const zet = (rij: HTMLElement[], h: number) => {
    for (const a of rij) a.style.setProperty('--fb', `${Math.floor(verhouding(a) * h)}px`);
  };
  const vol = (rij: HTMLElement[]) => (W - (rij.length - 1) * g) / rij.reduce((t, a) => t + verhouding(a), 0);
  let rij: HTMLElement[] = [];
  let gehad = 0;
  let klaar = 0;
  for (const a of groep.links) {
    rij.push(a);
    gehad += verhouding(a);
    // De rij is vol als ze haar deel van de totale breedte heeft (op een halve foto na).
    if (rij.length < perRij && gehad + verhouding(a) / 2 < (groep.s * (klaar + 1)) / rijen) continue;
    zet(rij, Math.min(vol(rij), hoogste));
    rij = [];
    klaar++;
  }
  if (rij.length) zet(rij, Math.min(vol(rij), hoogste));
  groep.el.classList.add('meerrij');
  groep.el.style.setProperty('--b', `${Math.floor(W)}px`);
}

/** Op een telefoon: twee losse foto's naast elkaar als ze er de plaats voor hebben, anders onder elkaar. */
function verdeelSmal(groepen: Groep[], W: number, g: number, H: number) {
  for (let n = 0; n < groepen.length; n++) {
    const [een, twee] = [groepen[n], groepen[n + 1]];
    if (een.n === 1 && twee?.n === 1) {
      const h = (W - g) / (een.s + twee.s);
      if (Math.min(een.s, twee.s) * h >= SMAL_SMALST) {
        for (const x of [een, twee]) {
          x.el.classList.remove('meerrij');
          x.el.style.setProperty('--b', `${Math.floor(x.s * h)}px`);
        }
        n++;
        continue;
      }
    }
    overRijen(een, W, g, 1, 2, H * SMAL_HOOGSTE);
  }
}

/** Verdeelt de zichtbare groepen over rijen en geeft elke groep haar breedte. */
function verdeel(reeks: HTMLElement, alle: Groep[]) {
  const W = reeks.clientWidth;
  if (!W) return;
  const H = px(reeks, '--rij') || 176;
  const g = px(reeks, '--tussen') || 12;
  const ingeklapt = reeks.classList.contains('ingeklapt');
  for (const x of alle) {
    x.el.removeAttribute('data-aanvulling');
    x.el.classList.remove('meerrij');
  }
  const later = (x: Groep) => ingeklapt && x.el.hasAttribute('data-later');
  const groepen = alle.filter((x) => !later(x));
  // Wat achter de knop zit: daarmee wordt de laatste zichtbare rij aangevuld.
  const reserve = alle.filter(later);
  if (telefoon.matches) {
    verdeelSmal(groepen, W, g, H);
    const knop = reeks.querySelector<HTMLButtonElement>('button.meer');
    if (knop && ingeklapt) knop.hidden = !reserve.length;
    return;
  }
  // Breedte van een rij op hoogte h, en de hoogte waarop een rij precies W breed is.
  const vast = (rij: Groep[]) => rij.reduce((t, x) => t + (x.n - 1) * g, 0) + (rij.length - 1) * g;
  const som = (rij: Groep[]) => rij.reduce((t, x) => t + x.s, 0);
  const hoogte = (rij: Groep[]) => (W - vast(rij)) / som(rij);

  const zet = (rij: Groep[], h: number) => {
    for (const x of rij) x.el.style.setProperty('--b', `${Math.floor(x.s * h + (x.n - 1) * g)}px`);
  };

  let rij: Groep[] = [];
  for (const groep of groepen) {
    if (groep.n > 1 && hoogte([groep]) < H * MIN_LAGER) {
      if (rij.length) zet(rij, Math.min(hoogte(rij), H * MAX_HOGER));
      rij = [];
      overRijen(groep, W, g, Math.ceil(H / hoogte([groep])), Infinity, H * MAX_HOGER);
      continue;
    }
    const met = [...rij, groep];
    if (rij.length && hoogte(met) < H) {
      // Vol: met of zonder deze groep, wat het dichtst bij de gewenste hoogte blijft.
      const zonder = hoogte(rij);
      if (Math.abs(Math.log(hoogte(met) / H)) < Math.abs(Math.log(zonder / H))) {
        zet(met, hoogte(met));
        rij = [];
      } else {
        zet(rij, Math.min(zonder, H * MAX_HOGER));
        rij = [groep];
      }
    } else {
      rij = met;
    }
  }
  // Ingeklapt: de laatste rij aanvullen met verborgen groepen tot ze vol is. Een groep die een nieuwe
  // rij zou beginnen, blijft verborgen.
  for (const groep of reserve) {
    if (!rij.length) break;
    const met = [...rij, groep];
    if (hoogte(met) >= H) {
      groep.el.setAttribute('data-aanvulling', '');
      rij = met;
      continue;
    }
    const zonder = hoogte(rij);
    if (Math.abs(Math.log(hoogte(met) / H)) < Math.abs(Math.log(zonder / H))) {
      groep.el.setAttribute('data-aanvulling', '');
      zet(met, hoogte(met));
    } else {
      zet(rij, Math.min(zonder, H * MAX_HOGER));
    }
    rij = [];
  }
  // De laatste rij: niet uitrekken, enkel kleiner maken als ze niet past.
  if (rij.length) zet(rij, Math.min(hoogte(rij), H));
  // Alles wat verborgen zat, staat al in de laatste rij: dan valt er niets meer te tonen.
  const meer = reeks.querySelector<HTMLButtonElement>('button.meer');
  if (meer && ingeklapt) meer.hidden = reserve.every((x) => x.el.hasAttribute('data-aanvulling'));
}

/**
 * Klapt de reeks open, bv. omdat de fotoviewer een verborgen foto toont. Met zacht (een klik op
 * "Alle foto's tonen") groeit de reeks naar haar nieuwe hoogte in plaats van te verspringen.
 */
export function toonAlles(reeks: HTMLElement, focus = false, zacht = false) {
  if (!reeks.classList.contains('ingeklapt')) return;
  // De eerste foto die er echt bij komt (niet een die de laatste rij al aanvulde).
  const eerste = reeks.querySelector<HTMLElement>('[data-later]:not([data-aanvulling]) a');
  const voor = reeks.offsetHeight;
  reeks.classList.remove('ingeklapt');
  const meer = reeks.querySelector<HTMLButtonElement>('button.meer');
  if (meer) meer.hidden = true;
  reeks.dispatchEvent(new Event('opengeklapt'));
  if (zacht) groei(reeks, voor);
  // Wie met het toetsenbord werkt, gaat verder bij de eerste foto die erbij kwam.
  if (focus) eerste?.focus();
}

/**
 * Van de oude naar de nieuwe hoogte; wat eronder komt, glijdt mee in plaats van te springen. Hoogstens
 * één scherm ver: de rest ligt toch buiten beeld, en zo blijft het even vlot bij honderd foto's.
 */
function groei(reeks: HTMLElement, voor: number) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const na = Math.min(reeks.offsetHeight, voor + innerHeight);
  if (Math.abs(na - voor) < 2) return;
  reeks.animate([{ height: `${voor}px`, overflow: 'clip' }, { height: `${na}px`, overflow: 'clip' }], {
    duration: Math.min(500, 250 + (na - voor) / 4),
    easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
  });
}

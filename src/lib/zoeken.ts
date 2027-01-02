import { leesLocatie, meters, toonAfstand } from './locatie.mjs';
import { markeer, zoek, zoekBijna } from './zoektekst.mjs';

interface Treffer {
  href: string;
  titel: string;
  gebied?: string;
  /** De plaats in andere talen. */
  plaats?: string;
  /** Wat voor treffer het is, als het geen eenheid is: "Bunkertype", "Troep", "Begrip", "Buiten de Atlantikwall". */
  soort?: string;
  /** Welke soort, voor het filter: zonder dit een eenheid (of een foto, zie `bij`). */
  k?: 'type' | 'troep' | 'begrip' | 'buiten';
  /** Een eenheid: het type ("WN") en voluit ("Widerstandsnest"). */
  type?: string;
  wat?: string;
  /** Een kleine foto van de eenheid, of de foto bij het bijschrift. */
  beeld?: string;
  /** Waarop ze ook te vinden is (bunkertypes, wapens, troepen), gescheiden door " · ". */
  extra?: string;
  /** Ontbreekt bij een bunkertype of troep: die hangen niet in de boom. */
  pad?: string;
  /** Bij een bijschrift: het pad van de eenheid waar de foto bij hoort. */
  bij?: string;
  /** Een bijschrift: komt na de eenheden. */
  achter?: boolean;
  /** Enkel bij een eenheid met een locatie. */
  lat?: number;
  lng?: number;
}
type Eenheid = Treffer & { pad: string };
interface Bron {
  eenheden: Eenheid[];
  types: Treffer[];
  troepen: Treffer[];
  begrippen: Treffer[];
  buiten: Treffer[];
  fotos: { bij: string; nr: number; titel: string; beeld: string; info?: 1 }[];
}
type Teksten = Record<
  | 'fout'
  | 'niets'
  | 'bijna'
  | 'plek'
  | 'geenPlek'
  | 'meer'
  | 'onder'
  | 'recent'
  | 'wissen'
  | 'bekeken'
  | 'alles'
  | 'soort'
  | 'aantalEen'
  | 'aantalMeer'
  | 'toonAlle'
  | 'posities'
  | 'types'
  | 'troepen'
  | 'begrippen'
  | 'buiten'
  | 'fotos',
  string
>;
/** De soorten treffers waarop het venster kan filteren, in de volgorde van de knoppen. */
const SOORTEN = ['pos', 'type', 'troep', 'begrip', 'buiten', 'foto'] as const;
type Soort = (typeof SOORTEN)[number];
const soortVan = (e: Treffer): Soort => (e.bij ? 'foto' : (e.k ?? 'pos'));
const SOORT_TEKST: Record<Soort, keyof Teksten> = {
  pos: 'posities',
  type: 'types',
  troep: 'troepen',
  begrip: 'begrippen',
  buiten: 'buiten',
  foto: 'fotos',
};
/** Een teken voor wat geen foto heeft: niveaus onder elkaar, een kazemat, een schild, een boek en een wereldbol. */
const TEKENS = {
  eenheid: 'M6 1.5h4v3H6zM1.5 11.5h4v3h-4zM10.5 11.5h4v3h-4zM8 4.5V8M3.5 11.5V8h9v3.5',
  type: 'M1 13V8l3-4h8l3 4v5zM5 9.5h6',
  troep: 'M8 1.5l5.5 2v4.5c0 3.5-2.5 5.5-5.5 6.5-3-1-5.5-3-5.5-6.5V3.5z',
  begrip: 'M3 2h10v12H3zM6 5.5h4M6 8.5h4',
  buiten: 'M8 1.5a6.5 6.5 0 100 13 6.5 6.5 0 000-13zM1.5 8h13M8 1.5c-3.5 3.5-3.5 9.5 0 13 3.5-3.5 3.5-9.5 0-13',
};

/**
 * De vraag waarmee je een treffer koos: de volgende keer dat het venster opengaat (op de pagina van
 * die treffer), staat ze er weer, om een andere treffer te kiezen. Eén keer, voor deze sessie.
 */
const VRAAG = 'zoekvraag';
const bewaarVraag = (vraag: string) => {
  try {
    sessionStorage.setItem(VRAAG, vraag);
  } catch {
    // Geen opslag: de vraag komt niet terug.
  }
};
const haalVraag = () => {
  try {
    const vraag = sessionStorage.getItem(VRAAG);
    sessionStorage.removeItem(VRAAG);
    return vraag ?? '';
  } catch {
    return '';
  }
};
/** Vult {naam} in een tekst uit de vertalingen. */
const vul = (tekst: string, waarden: Record<string, string | number>) =>
  tekst.replace(/\{(\w+)\}/g, (_, k: string) => String(waarden[k] ?? ''));

const MAX = 40;
/** Zoveel treffers per soort, zolang er meer dan één soort staat. */
const PER_SOORT = 5;
/** Zoveel posities toont het venster bij een zoekopdracht op coördinaten. */
const DICHTBIJ = 8;

/** Zoveel eerdere zoekopdrachten onthoudt het venster (in localStorage). */
const RECENT = 5;
const leesRecent = (): string[] => {
  try {
    const lijst: unknown = JSON.parse(localStorage.getItem('zoekopdrachten') ?? '[]');
    return Array.isArray(lijst) ? lijst.filter((v): v is string => typeof v === 'string').slice(0, RECENT) : [];
  } catch {
    return [];
  }
};
const bewaarRecent = (lijst: string[]) => {
  try {
    if (lijst.length) localStorage.setItem('zoekopdrachten', JSON.stringify(lijst));
    else localStorage.removeItem('zoekopdrachten');
  } catch {
    // Opslag uitgeschakeld: dan geen lijst.
  }
};

/** Zoveel pagina's onthoudt het venster als "Laatst bekeken" (in localStorage, enkel op dit toestel). */
const BEKEKEN = 6;
const leesLijst = (sleutel: string): string[] => {
  try {
    const lijst: unknown = JSON.parse(localStorage.getItem(sleutel) ?? '[]');
    return Array.isArray(lijst) ? lijst.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
};
const bewaarLijst = (sleutel: string, lijst: string[]) => {
  try {
    if (lijst.length) localStorage.setItem(sleutel, JSON.stringify(lijst));
    else localStorage.removeItem(sleutel);
  } catch {
    // Opslag uitgeschakeld: dan geen lijst.
  }
};

/**
 * Na een klik op een treffer: de zoekterm even oplichten op de pagina die opent. De vraag gaat via
 * sessionStorage mee naar die pagina (enkel voor die ene keer). Met de CSS Custom Highlight API:
 * niets in de pagina verandert, en zonder die API gebeurt er gewoon niets.
 */
const MARKEER = 'zoekterm';
/** Zo lang licht de zoekterm op; het laatste stuk bleker, als uitdoven. */
const MARKEER_DUUR = 3000;
const MARKEER_BLEEK = 500;

function onthoudZoekterm(vraag: string, href: string) {
  try {
    sessionStorage.setItem(MARKEER, JSON.stringify({ vraag, pad: new URL(href, location.href).pathname }));
  } catch {
    // Geen opslag: geen markering.
  }
}

function markeerZoekterm() {
  let bewaard: { vraag?: string; pad?: string } | null = null;
  try {
    bewaard = JSON.parse(sessionStorage.getItem(MARKEER) ?? 'null');
    sessionStorage.removeItem(MARKEER);
  } catch {
    return;
  }
  if (!bewaard?.vraag || bewaard.pad !== location.pathname || !('highlights' in CSS)) return;
  // Vergelijkbare vorm per teken, zoals vereenvoudig in zoektekst.mjs: accenten weg, ß wordt ss.
  const eenvoudig = (c: string) => c.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').toLowerCase();
  const woorden = eenvoudig(bewaard.vraag)
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 2);
  if (!woorden.length) return;
  const main = document.querySelector('main');
  const kop = document.querySelector('header h1');
  const bereiken: Range[] = [];
  for (const wortel of [kop, main]) {
    if (!wortel) continue;
    const loper = document.createTreeWalker(wortel, NodeFilter.SHOW_TEXT);
    for (let knoop = loper.nextNode() as Text | null; knoop; knoop = loper.nextNode() as Text | null) {
      if (knoop.parentElement?.closest('script, style, svg, [hidden], .buren')) continue;
      // De vereenvoudigde tekst, met voor elk teken waar het in de echte tekst staat.
      const echt = knoop.data;
      let tekst = '';
      const plaats: number[] = [];
      for (let i = 0; i < echt.length; i++) {
        const e = eenvoudig(echt[i]);
        for (const c of e) {
          tekst += c;
          plaats.push(i);
        }
      }
      for (const w of woorden) {
        // Enkel aan het begin van een woord, zoals bij het zoeken zelf.
        for (let i = tekst.indexOf(w); i >= 0; i = tekst.indexOf(w, i + 1)) {
          if (i > 0 && /[a-z0-9]/.test(tekst[i - 1])) continue;
          const r = new Range();
          r.setStart(knoop, plaats[i]);
          r.setEnd(knoop, plaats[i + w.length - 1] + 1);
          bereiken.push(r);
        }
      }
    }
  }
  if (!bereiken.length) return;
  CSS.highlights.set(MARKEER, new Highlight(...bereiken));
  // Staat er niets in beeld (en opent er geen foto), dan naar de eerste treffer.
  const inBeeld = bereiken.some((r) => {
    const b = r.getBoundingClientRect();
    return b.bottom > 0 && b.top < innerHeight;
  });
  if (!inBeeld && !location.hash) bereiken[0].startContainer.parentElement?.scrollIntoView({ block: 'center' });
  setTimeout(() => {
    CSS.highlights.delete(MARKEER);
    CSS.highlights.set(`${MARKEER}-bleek`, new Highlight(...bereiken));
  }, MARKEER_DUUR - MARKEER_BLEEK);
  setTimeout(() => CSS.highlights.delete(`${MARKEER}-bleek`), MARKEER_DUUR);
}

/** Zoveel eenheden toont de startpagina onder "Laatst bekeken". */
const OP_START = 4;

/**
 * Op de startpagina: de eenheden die je laatst opende (de lijst van het zoekvenster, enkel op dit
 * toestel), als planken met foto. Zonder eerdere bezoeken blijft het blok verborgen.
 */
export async function startBekekenOpStart(sectie: HTMLElement) {
  const bron = document.querySelector<HTMLElement>('dialog.zoek')?.dataset.bron;
  const hrefs = leesLijst('bekeken').filter((h) => h !== location.pathname);
  if (!bron || !hrefs.length) return;
  let eenheden: Eenheid[];
  try {
    const antwoord = await fetch(bron, { cache: 'no-cache' });
    if (!antwoord.ok) return;
    eenheden = ((await antwoord.json()) as Bron).eenheden;
  } catch {
    return;
  }
  const opHref = new Map(eenheden.map((e) => [e.href, e]));
  const opPad = new Map(eenheden.map((e) => [e.pad, e]));
  const lijst = hrefs
    .map((h) => opHref.get(h))
    .filter((e): e is Eenheid => Boolean(e))
    .slice(0, OP_START);
  if (!lijst.length) return;
  const ul = sectie.querySelector('ul')!;
  for (const e of lijst) {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = e.href;
    if (e.beeld) {
      const beeld = document.createElement('span');
      beeld.className = 'plank-beeld';
      const img = document.createElement('img');
      img.src = e.beeld;
      img.alt = '';
      img.width = 88;
      img.height = 88;
      img.loading = 'lazy';
      img.decoding = 'async';
      beeld.append(img);
      a.append(beeld);
    }
    const tekst = document.createElement('span');
    tekst.className = 'plank-tekst';
    const naam = document.createElement('span');
    naam.className = 'plank-naam';
    const titel = document.createElement('span');
    titel.lang = 'de';
    titel.textContent = e.titel;
    naam.append(titel);
    tekst.append(naam);
    // Waar de eenheid onder hangt: namen komen meermaals voor.
    const delen = e.pad.split('/');
    const route = delen
      .slice(0, -1)
      .map((_, n) => opPad.get(delen.slice(0, n + 1).join('/'))?.titel)
      .filter(Boolean)
      .join(' › ');
    const onder = [e.gebied, route].filter(Boolean).join(' · ');
    if (onder) {
      const regel = document.createElement('span');
      regel.className = 'plank-onder';
      regel.textContent = onder;
      tekst.append(regel);
    }
    a.append(tekst);
    a.insertAdjacentHTML('beforeend', PIJL);
    li.append(a);
    ul.append(li);
  }
  sectie.hidden = false;
}

const PIJL =
  '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 2l6 6-6 6"/></svg>';

/** Eén venster om te springen: typen om te zoeken, of de volledige boom openklappen. */
export function startZoeken(venster: HTMLDialogElement) {
  const invoer = venster.querySelector('input')!;
  const vak = venster.querySelector<HTMLElement>('.zoek-vak')!;
  const teksten = JSON.parse(venster.dataset.teksten!) as Teksten;
  let alles: Treffer[] | undefined;
  /** Enkel deze soort tonen (de knoppen boven de resultaten). */
  let filter: Soort | undefined;
  // Een vaste plek om het aantal resultaten voor te lezen: een melding die er al staat, wordt gehoord.
  const teller = document.createElement('p');
  teller.className = 'onzichtbaar';
  teller.setAttribute('role', 'status');
  vak.before(teller);
  const opNaam = new Map<string, Eenheid>();
  const opHref = new Map<string, Eenheid>();

  markeerZoekterm();
  // Deze pagina bovenaan "Laatst bekeken"; of het een eenheid is, blijkt pas bij het tonen.
  bewaarLijst('bekeken', [location.pathname, ...leesLijst('bekeken').filter((h) => h !== location.pathname)].slice(0, BEKEKEN + 1));
  const onder = new Map<string, Eenheid[]>();

  document.querySelectorAll('[data-zoek]').forEach((knop) =>
    knop.addEventListener('click', (e) => {
      e.preventDefault();
      venster.showModal();
      // Na een gekozen treffer: de vorige vraag terug, geselecteerd, zodat typen ze vervangt.
      const eerder = haalVraag();
      if (eerder && !invoer.value.trim()) invoer.value = eerder;
      invoer.select();
      void laad().then(() => eerder && toon());
    }),
  );
  venster.querySelector('button')!.addEventListener('click', () => venster.close());
  // Een klik naast het venster sluit het.
  venster.addEventListener('click', (e) => e.target === venster && venster.close());
  invoer.addEventListener('input', () => glijdend(toon));
  // Een treffer op dezelfde pagina (een foto, #foto-12) laadt geen nieuwe pagina: zelf sluiten.
  vak.addEventListener('click', (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('a');
    if (!a) return;
    onthoud(invoer.value);
    if (invoer.value.trim()) bewaarVraag(invoer.value.trim());
    if (invoer.value.trim() && !('lat' in leesLocatie(invoer.value))) onthoudZoekterm(invoer.value, a.href);
    // Op de grote kaart: naar de positie vliegen in plaats van haar pagina te openen.
    const nieuwTabblad = e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0;
    if (a.dataset.pad && !nieuwTabblad && document.querySelector('[data-kaart][data-vol][data-klaar]')) {
      e.preventDefault();
      document.dispatchEvent(new CustomEvent('naar-positie', { detail: { pad: a.dataset.pad, href: a.href } }));
    }
    venster.close();
  });
  venster.querySelector('form')!.addEventListener('submit', (e) => {
    e.preventDefault();
    if (invoer.value.trim()) vak.querySelector<HTMLAnchorElement>('a')?.click();
  });
  venster.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const halte = [invoer, ...vak.querySelectorAll<HTMLElement>('a, .recent button, .zoek-soorten button, .zoek-alles')];
    const nu = halte.indexOf(document.activeElement as HTMLElement);
    const doel = halte[nu + (e.key === 'ArrowDown' ? 1 : -1)];
    if (!doel) return;
    e.preventDefault();
    doel.focus();
  });

  async function laad() {
    if (alles) return;
    let eenheden: Eenheid[];
    try {
      // no-cache: zie kaart.ts
      const antwoord = await fetch(venster.dataset.bron!, { cache: 'no-cache' });
      if (!antwoord.ok) throw new Error(String(antwoord.status));
      const bron = (await antwoord.json()) as Bron;
      eenheden = bron.eenheden;
      for (const e of eenheden) {
        opNaam.set(e.pad, e);
        opHref.set(e.href, e);
        const ouder = e.pad.split('/').slice(0, -1).join('/');
        onder.set(ouder, [...(onder.get(ouder) ?? []), e]);
      }
      // Een bijschrift linkt naar de foto zelf: die opent meteen groot.
      const fotos = bron.fotos.flatMap(({ bij, nr, titel, beeld, info }) => {
        const e = opNaam.get(bij);
        if (!e) return [];
        const pagina = info ? `${e.href}bezettende-troepen/` : e.href;
        return [{ href: `${pagina}#foto-${nr}`, titel, beeld, bij, gebied: e.titel, achter: true }];
      });
      alles = [...bron.eenheden, ...bron.types, ...bron.troepen, ...bron.begrippen, ...bron.buiten, ...fotos];
    } catch {
      melding(teksten.fout);
      return;
    }
    toon();
  }

  let groei: Animation | undefined;
  /**
   * Typen: het venster groeit of krimpt zacht naar de hoogte van de nieuwe lijst, in plaats van te
   * verspringen (enkel waar het venster zich naar de lijst schikt, zie .zoek in zoek.css). Wie snel
   * typt, gaat verder vanaf de hoogte van dat moment.
   */
  function glijdend(doe: () => void) {
    const voor = venster.offsetHeight;
    groei?.cancel();
    doe();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const na = venster.offsetHeight;
    if (Math.abs(na - voor) < 2) return;
    groei = venster.animate([{ height: `${voor}px` }, { height: `${na}px` }], {
      duration: 220,
      easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
    });
  }

  function toon() {
    if (!alles) return;
    if (!invoer.value.trim()) {
      teller.textContent = '';
      const eerder = [...recent(), ...bekeken()];
      vak.replaceChildren(...eerder, takken(''));
      // De huidige pagina in beeld, tenzij er eerdere zoekopdrachten bovenaan staan.
      if (eerder.length) vak.scrollTop = 0;
      else vak.querySelector('[aria-current]')?.scrollIntoView({ block: 'center' });
      return;
    }
    // Coördinaten (of een Google Maps-link): de dichtste posities, met hun afstand.
    const plek = leesLocatie(invoer.value);
    if ('lat' in plek) {
      toonDichtbij(plek);
      return;
    }
    let gevonden = zoek(alles, invoer.value);
    let kop: string | undefined;
    if (!gevonden.length) {
      // Bijschriften niet: daar staat de naam van de positie bij, dus die zouden haar herhalen.
      gevonden = zoekBijna(alles.filter((e) => !e.achter), invoer.value);
      if (!gevonden.length) {
        melding(vul(teksten.niets, { vraag: invoer.value.trim() }));
        return;
      }
      kop = vul(teksten.bijna, { vraag: invoer.value.trim() });
    }
    // Hoeveel van elke soort, voor de knoppen. Een gekozen soort zonder treffers telt niet meer mee.
    const aantallen = new Map<Soort, number>();
    for (const e of gevonden) aantallen.set(soortVan(e), (aantallen.get(soortVan(e)) ?? 0) + 1);
    const actief = filter && aantallen.has(filter) ? filter : undefined;
    const totaal = gevonden.length;
    if (actief) gevonden = gevonden.filter((e) => soortVan(e) === actief);
    const aantalTekst = gevonden.length === 1 ? teksten.aantalEen : vul(teksten.aantalMeer, { n: gevonden.length });
    teller.textContent = aantalTekst;

    // Alles samen: per soort een kop met de beste treffers, de soort met de beste treffer eerst. Eén
    // soort: gewoon de lijst.
    const groepen = new Map<Soort, Treffer[]>();
    for (const e of gevonden) groepen.set(soortVan(e), [...(groepen.get(soortVan(e)) ?? []), e]);
    const kort = groepen.size > 1;
    const kies = (soort: Soort | undefined) => {
      filter = soort;
      toon();
      vak.querySelector<HTMLElement>(`.zoek-soorten [data-soort="${soort ?? ''}"]`)?.focus();
    };
    const blokken: HTMLElement[] = [];
    for (const [soort, treffers] of groepen) {
      const lijst = document.createElement('ul');
      lijst.className = 'resultaten';
      for (const e of treffers.slice(0, kort ? PER_SOORT : MAX)) {
        const li = document.createElement('li');
        li.append(resultaat(e, invoer.value, Boolean(kop)));
        lijst.append(li);
      }
      if (!kort) {
        blokken.push(lijst);
        continue;
      }
      const blok = document.createElement('section');
      blok.className = 'zoek-groep';
      const h = document.createElement('h2');
      h.textContent = teksten[SOORT_TEKST[soort]];
      blok.append(h, lijst);
      if (treffers.length > PER_SOORT) {
        const meer = document.createElement('button');
        meer.type = 'button';
        meer.className = 'knop klein zoek-alles';
        meer.textContent = vul(teksten.toonAlle, { n: treffers.length });
        meer.setAttribute('aria-label', `${meer.textContent}: ${h.textContent}`);
        meer.addEventListener('click', () => kies(soort));
        blok.append(meer);
      }
      blokken.push(blok);
    }
    vak.replaceChildren(...blokken);
    // Het aantal, en bij meer dan één soort de knoppen om er één te kiezen.
    const info = document.createElement('div');
    info.className = 'zoek-info';
    const getal = document.createElement('p');
    getal.className = 'zoek-teller';
    getal.setAttribute('aria-hidden', 'true');
    getal.textContent = aantalTekst;
    info.append(getal);
    if (aantallen.size > 1) {
      const knoppen = document.createElement('div');
      knoppen.className = 'zoek-soorten';
      knoppen.setAttribute('role', 'group');
      knoppen.setAttribute('aria-label', teksten.soort);
      const maak = (soort: Soort | undefined, naam: string, n: number) => {
        const knop = document.createElement('button');
        knop.type = 'button';
        knop.className = 'knop klein';
        knop.dataset.soort = soort ?? '';
        knop.setAttribute('aria-pressed', String(actief === soort));
        knop.textContent = `${naam} ${n}`;
        knop.addEventListener('click', () => kies(soort));
        return knop;
      };
      knoppen.append(maak(undefined, teksten.alles, totaal));
      for (const s of SOORTEN) if (aantallen.has(s)) knoppen.append(maak(s, teksten[SOORT_TEKST[s]], aantallen.get(s)!));
      info.append(knoppen);
    }
    vak.prepend(info);
    if (kop) {
      const p = document.createElement('p');
      p.setAttribute('role', 'status');
      p.textContent = kop;
      vak.prepend(p);
    }
    if (!kort && gevonden.length > MAX) {
      const p = document.createElement('p');
      p.textContent = vul(teksten.meer, { n: gevonden.length - MAX });
      vak.append(p);
    }
    vak.scrollTop = 0;
  }

  /**
   * Eén treffer: een kleine foto (of een teken voor het soort), de naam en eronder wat het is en waar het
   * hangt. Namen komen meermaals voor (KVA A1); bij een bijschrift hoort de eenheid zelf erbij. De
   * letters waarop gezocht werd, zijn overal gemarkeerd. Zat de vraag enkel in wat er nog bij hoort (een
   * bunkertype, een wapen, een troep), dan staat dat stuk erbij: zo zie je waarom iets gevonden is.
   */
  function resultaat(e: Treffer, vraag = '', bijna = false) {
    const a = link(e);
    const naam = document.createElement('span');
    naam.className = 'treffer-naam';
    if (!e.k && !e.bij) naam.lang = 'de';
    naam.append(...gemarkeerd(e.titel, vraag, bijna));

    const delen = e.bij?.split('/') ?? e.pad?.split('/') ?? [];
    const tot = e.bij ? delen.length : delen.length - 1;
    const route = delen.slice(0, tot).map((_, n) => opNaam.get(delen.slice(0, n + 1).join('/'))?.titel);
    const regel = [e.wat, e.bij ? '' : e.gebied, route.join(' › ')].filter((d): d is string => Boolean(d));
    if (vraag && e.extra) {
      // De woorden die nergens anders staan, en de stukken waarin ze wel staan.
      const elders = [e.titel, ...regel].join(' ');
      const over = vraag.split(/\s+/).filter((w) => w && !markeer(elders, w).length);
      if (over.length) regel.splice(1, 0, ...e.extra.split(' · ').filter((x) => over.some((w) => markeer(x, w).length)).slice(0, 2));
    }
    const onderregel = document.createElement('span');
    onderregel.className = 'treffer-onder';
    regel.forEach((deel, n) => onderregel.append(n ? ' · ' : '', ...gemarkeerd(deel, vraag, bijna)));

    const tekst = document.createElement('span');
    tekst.className = 'treffer-tekst';
    tekst.append(naam);
    if (regel.length) tekst.append(onderregel);
    a.replaceChildren(beeld(e), tekst);
    return a;
  }

  /** De tekst, met de letters die bij de vraag horen in een mark. */
  function gemarkeerd(tekst: string, vraag: string, bijna: boolean): (string | HTMLElement)[] {
    const uit: (string | HTMLElement)[] = [];
    let tot = 0;
    for (const [van, einde] of vraag ? markeer(tekst, vraag, bijna) : []) {
      const mark = document.createElement('mark');
      mark.textContent = tekst.slice(van, einde);
      uit.push(tekst.slice(tot, van), mark);
      tot = einde;
    }
    uit.push(tekst.slice(tot));
    return uit.filter(Boolean);
  }

  /** Links in de treffer: de foto; anders het soort eenheid in sjabloonletters, of een teken. */
  function beeld(e: Treffer): HTMLElement {
    if (e.beeld) {
      const img = document.createElement('img');
      img.className = 'treffer-beeld';
      img.src = e.beeld;
      img.alt = '';
      img.width = 56;
      img.height = 44;
      img.loading = 'lazy';
      img.decoding = 'async';
      return img;
    }
    const vakje = document.createElement('span');
    vakje.className = 'treffer-beeld';
    vakje.setAttribute('aria-hidden', 'true');
    // "Stp. Gruppe" wordt "Stp."; een lang type ("Unterabschnitt") past niet en krijgt een teken.
    const kort = e.k ? '' : (e.type ?? '').split(' ')[0];
    if (kort && kort.length <= 6) vakje.textContent = kort;
    else vakje.innerHTML = `<svg viewBox="0 0 16 16"><path d="${TEKENS[e.k ?? 'eenheid']}"/></svg>`;
    return vakje;
  }

  /** Onder de eerdere zoekopdrachten: de eenheden die je laatst opende, behalve deze pagina. */
  function bekeken(): HTMLElement[] {
    const eenheden = leesLijst('bekeken')
      .filter((h) => h !== location.pathname)
      .map((h) => opHref.get(h))
      .filter((e): e is Eenheid => Boolean(e))
      .slice(0, BEKEKEN - 1);
    if (!eenheden.length) return [];
    const blok = document.createElement('div');
    blok.className = 'recent bekeken';
    const kop = document.createElement('p');
    kop.textContent = teksten.bekeken;
    const wis = document.createElement('button');
    wis.type = 'button';
    wis.className = 'wis';
    wis.textContent = teksten.wissen;
    wis.addEventListener('click', () => {
      bewaarLijst('bekeken', [location.pathname]);
      blok.remove();
      invoer.focus();
    });
    kop.append(wis);
    const lijst = document.createElement('ul');
    lijst.className = 'resultaten';
    for (const e of eenheden) {
      const li = document.createElement('li');
      li.append(resultaat(e));
      lijst.append(li);
    }
    blok.append(kop, lijst);
    return [blok];
  }

  function toonDichtbij(plek: { lat: number; lng: number }) {
    const metPlek = [...opNaam.values()].filter((e) => e.lat !== undefined && e.lng !== undefined);
    if (!metPlek.length) {
      melding(teksten.geenPlek);
      return;
    }
    const kop = document.createElement('p');
    kop.setAttribute('role', 'status');
    kop.textContent = vul(teksten.plek, { plek: `${plek.lat}, ${plek.lng}` });
    const lijst = document.createElement('ul');
    lijst.className = 'resultaten';
    for (const { e, m } of metPlek
      .map((e) => ({ e, m: meters(plek, e as { lat: number; lng: number }) }))
      .sort((a, b) => a.m - b.m)
      .slice(0, DICHTBIJ)) {
      const li = document.createElement('li');
      const a = resultaat(e);
      const onderregel = document.createElement('span');
      onderregel.className = 'treffer-onder';
      onderregel.textContent = [toonAfstand(m, document.documentElement.lang), e.gebied].filter(Boolean).join(' · ');
      a.querySelector('.treffer-onder')?.remove();
      a.querySelector('.treffer-tekst')!.append(onderregel);
      li.append(a);
      lijst.append(li);
    }
    vak.replaceChildren(kop, lijst);
    vak.scrollTop = 0;
  }

  /** Eén niveau van de boom. Diepere niveaus ontstaan pas bij het openklappen. */
  function takken(ouder: string): HTMLUListElement {
    const lijst = document.createElement('ul');
    lijst.className = 'takken';
    for (const e of onder.get(ouder) ?? []) {
      const li = document.createElement('li');
      const rij = document.createElement('div');
      rij.className = 'tak-rij';
      li.append(rij);
      if (onder.has(e.pad)) {
        const knop = document.createElement('button');
        knop.type = 'button';
        knop.innerHTML = PIJL;
        knop.setAttribute('aria-label', vul(teksten.onder, { naam: e.titel }));
        const zet = (open: boolean) => {
          knop.setAttribute('aria-expanded', String(open));
          if (open) li.append(takken(e.pad));
          else li.querySelector('ul')?.remove();
        };
        knop.addEventListener('click', () => zet(knop.getAttribute('aria-expanded') !== 'true'));
        // De tak van de huidige pagina staat al open.
        zet(location.pathname.startsWith(e.href));
        rij.append(knop, link(e));
      } else {
        rij.append(document.createElement('i'), link(e));
      }
      lijst.append(li);
    }
    return lijst;
  }

  /** Een link naar een treffer. */
  function link(e: Treffer) {
    const a = document.createElement('a');
    a.href = e.href;
    a.textContent = e.titel;
    // Een positie met een plek: de grote kaart kan erheen vliegen.
    if (e.pad && e.lat !== undefined) a.dataset.pad = e.pad;
    if (location.pathname === e.href) a.setAttribute('aria-current', 'page');
    return a;
  }

  /** Onthoudt een zoekopdracht die tot een keuze leidde; de nieuwste eerst, zonder dubbels. */
  function onthoud(vraag: string) {
    const v = vraag.trim().replace(/\s+/g, ' ');
    if (!v) return;
    bewaarRecent([v, ...leesRecent().filter((r) => r.toLowerCase() !== v.toLowerCase())].slice(0, RECENT));
  }

  /** Boven de boom: de laatste zoekopdrachten, om ze opnieuw te doen. */
  function recent(): HTMLElement[] {
    const lijst = leesRecent();
    if (!lijst.length) return [];
    const blok = document.createElement('div');
    blok.className = 'recent';
    const kop = document.createElement('p');
    kop.textContent = teksten.recent;
    const wis = document.createElement('button');
    wis.type = 'button';
    wis.className = 'wis';
    wis.textContent = teksten.wissen;
    wis.addEventListener('click', () => {
      bewaarRecent([]);
      blok.remove();
      invoer.focus();
    });
    kop.append(wis);
    const rij = document.createElement('ul');
    for (const vraag of lijst) {
      const li = document.createElement('li');
      const knop = document.createElement('button');
      knop.type = 'button';
      knop.className = 'knop klein';
      knop.textContent = vraag;
      knop.addEventListener('click', () => {
        invoer.value = vraag;
        invoer.focus();
        toon();
      });
      li.append(knop);
      rij.append(li);
    }
    blok.append(kop, rij);
    return [blok];
  }

  function melding(tekst: string) {
    teller.textContent = '';
    const p = document.createElement('p');
    p.setAttribute('role', 'status');
    p.textContent = tekst;
    vak.replaceChildren(p);
  }
}

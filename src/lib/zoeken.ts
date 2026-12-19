import { leesLocatie, meters, toonAfstand } from './locatie.mjs';
import { markeer, zoek, zoekBijna } from './zoektekst.mjs';

interface Treffer {
  href: string;
  titel: string;
  gebied?: string;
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
  fotos: { bij: string; nr: number; titel: string; info?: 1 }[];
}
type Teksten = Record<
  'fout' | 'niets' | 'bijna' | 'plek' | 'geenPlek' | 'meer' | 'onder' | 'foto' | 'recent' | 'wissen',
  string
>;
/** Vult {naam} in een tekst uit de vertalingen. */
const vul = (tekst: string, waarden: Record<string, string | number>) =>
  tekst.replace(/\{(\w+)\}/g, (_, k: string) => String(waarden[k] ?? ''));

const MAX = 40;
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

const PIJL =
  '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 2l6 6-6 6"/></svg>';

/** Eén venster om te springen: typen om te zoeken, of de volledige boom openklappen. */
export function startZoeken(venster: HTMLDialogElement) {
  const invoer = venster.querySelector('input')!;
  const vak = venster.querySelector<HTMLElement>('.zoek-vak')!;
  const teksten = JSON.parse(venster.dataset.teksten!) as Teksten;
  let alles: Treffer[] | undefined;
  const opNaam = new Map<string, Eenheid>();
  const onder = new Map<string, Eenheid[]>();

  document.querySelectorAll('[data-zoek]').forEach((knop) =>
    knop.addEventListener('click', (e) => {
      e.preventDefault();
      venster.showModal();
      invoer.select();
      void laad();
    }),
  );
  venster.querySelector('button')!.addEventListener('click', () => venster.close());
  // Een klik naast het venster sluit het.
  venster.addEventListener('click', (e) => e.target === venster && venster.close());
  invoer.addEventListener('input', toon);
  // Een treffer op dezelfde pagina (een foto, #foto-12) laadt geen nieuwe pagina: zelf sluiten.
  vak.addEventListener('click', (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('a');
    if (!a) return;
    onthoud(invoer.value);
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
    const halte = [invoer, ...vak.querySelectorAll<HTMLElement>('a, .recent button')];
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
        const ouder = e.pad.split('/').slice(0, -1).join('/');
        onder.set(ouder, [...(onder.get(ouder) ?? []), e]);
      }
      // Een bijschrift linkt naar de foto zelf: die opent meteen groot.
      const fotos = bron.fotos.flatMap(({ bij, nr, titel, info }) => {
        const e = opNaam.get(bij);
        if (!e) return [];
        const pagina = info ? `${e.href}bezettende-troepen/` : e.href;
        return [{ href: `${pagina}#foto-${nr}`, titel, bij, gebied: e.titel, achter: true }];
      });
      alles = [...bron.eenheden, ...bron.types, ...bron.troepen, ...fotos];
    } catch {
      melding(teksten.fout);
      return;
    }
    toon();
  }

  function toon() {
    if (!alles) return;
    if (!invoer.value.trim()) {
      const eerder = recent();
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
    const lijst = document.createElement('ul');
    lijst.className = 'resultaten';
    for (const e of gevonden.slice(0, MAX)) {
      const li = document.createElement('li');
      const a = link(e, markeer(e.titel, invoer.value, Boolean(kop)));
      if (e.bij) {
        a.classList.add('foto-treffer');
        const label = document.createElement('small');
        label.textContent = teksten.foto;
        a.prepend(label);
      }
      // Namen komen meermaals voor (KVA A1): toon altijd waar de eenheid onder hangt. Bij een
      // bijschrift hoort de eenheid zelf erbij.
      const delen = e.bij?.split('/') ?? e.pad?.split('/') ?? [];
      const tot = e.bij ? delen.length : delen.length - 1;
      const route = delen.slice(0, tot).map((_, n) => opNaam.get(delen.slice(0, n + 1).join('/')));
      const regel = [e.bij ? '' : e.gebied, route.map((r) => r?.titel).join(' › ')].filter(Boolean).join(' · ');
      if (regel) {
        const span = document.createElement('span');
        span.textContent = regel;
        a.append(span);
      }
      li.append(a);
      lijst.append(li);
    }
    vak.replaceChildren(lijst);
    if (kop) {
      const p = document.createElement('p');
      p.setAttribute('role', 'status');
      p.textContent = kop;
      vak.prepend(p);
    }
    if (gevonden.length > MAX) {
      const p = document.createElement('p');
      p.textContent = vul(teksten.meer, { n: gevonden.length - MAX });
      vak.append(p);
    }
    vak.scrollTop = 0;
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
      const a = link(e);
      const span = document.createElement('span');
      span.textContent = [toonAfstand(m, document.documentElement.lang), e.gebied].filter(Boolean).join(' · ');
      a.append(span);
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

  /** Een link naar een treffer; de letters in stukken (zie markeer) staan in het vet. */
  function link(e: Treffer, stukken: [number, number][] = []) {
    const a = document.createElement('a');
    a.href = e.href;
    let tot = 0;
    for (const [van, einde] of stukken) {
      const mark = document.createElement('mark');
      mark.textContent = e.titel.slice(van, einde);
      a.append(e.titel.slice(tot, van), mark);
      tot = einde;
    }
    a.append(e.titel.slice(tot));
    a.normalize();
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
    const p = document.createElement('p');
    p.setAttribute('role', 'status');
    p.textContent = tekst;
    vak.replaceChildren(p);
  }
}

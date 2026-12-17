import { zoek } from './zoektekst.mjs';

interface Treffer {
  href: string;
  titel: string;
  gebied?: string;
  /** Ontbreekt bij een bunkertype: dat hangt niet in de boom. */
  pad?: string;
}
type Eenheid = Treffer & { pad: string };

const MAX = 40;
const PIJL =
  '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 2l6 6-6 6"/></svg>';

/** Eén venster om te springen: typen om te zoeken, of de volledige boom openklappen. */
export function startZoeken(venster: HTMLDialogElement) {
  const invoer = venster.querySelector('input')!;
  const vak = venster.querySelector<HTMLElement>('.zoek-vak')!;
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
  venster.querySelector('form')!.addEventListener('submit', (e) => {
    e.preventDefault();
    if (invoer.value.trim()) vak.querySelector<HTMLAnchorElement>('a')?.click();
  });
  venster.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const halte = [invoer, ...vak.querySelectorAll<HTMLElement>('a')];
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
      const bron = (await antwoord.json()) as { eenheden: Eenheid[]; types: Treffer[] };
      eenheden = bron.eenheden;
      alles = [...bron.eenheden, ...bron.types];
    } catch {
      melding('De indeling kon niet geladen worden. Probeer het later opnieuw.');
      return;
    }
    for (const e of eenheden) {
      opNaam.set(e.pad, e);
      const ouder = e.pad.split('/').slice(0, -1).join('/');
      onder.set(ouder, [...(onder.get(ouder) ?? []), e]);
    }
    toon();
  }

  function toon() {
    if (!alles) return;
    if (!invoer.value.trim()) {
      vak.replaceChildren(takken(''));
      vak.querySelector('[aria-current]')?.scrollIntoView({ block: 'center' });
      return;
    }
    const gevonden = zoek(alles, invoer.value);
    if (!gevonden.length) {
      melding(`Niets gevonden voor "${invoer.value.trim()}". Probeer een deel van de naam.`);
      return;
    }
    const lijst = document.createElement('ul');
    lijst.className = 'resultaten';
    for (const e of gevonden.slice(0, MAX)) {
      const li = document.createElement('li');
      const a = link(e);
      // Namen komen meermaals voor (KVA A1): toon altijd waar de eenheid onder hangt.
      const delen = e.pad?.split('/') ?? [];
      const route = delen.slice(0, -1).map((_, n) => opNaam.get(delen.slice(0, n + 1).join('/')));
      const regel = [e.gebied, route.map((r) => r?.titel).join(' › ')].filter(Boolean).join(' · ');
      if (regel) {
        const span = document.createElement('span');
        span.textContent = regel;
        a.append(span);
      }
      li.append(a);
      lijst.append(li);
    }
    vak.replaceChildren(lijst);
    if (gevonden.length > MAX) {
      const p = document.createElement('p');
      p.textContent = `Nog ${gevonden.length - MAX} andere. Typ meer om te verfijnen.`;
      vak.append(p);
    }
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
        knop.setAttribute('aria-label', `Onder ${e.titel}`);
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

  function link(e: Treffer) {
    const a = document.createElement('a');
    a.href = e.href;
    a.textContent = e.titel;
    if (location.pathname === e.href) a.setAttribute('aria-current', 'page');
    return a;
  }

  function melding(tekst: string) {
    const p = document.createElement('p');
    p.setAttribute('role', 'status');
    p.textContent = tekst;
    vak.replaceChildren(p);
  }
}

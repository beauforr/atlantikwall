import { toonAlles } from './fotoreeks';

/** Hoe ver je kunt inzoomen, en hoeveel een kleine foto hoogstens vergroot wordt om het scherm te vullen. */
const MAX_ZOOM = 6;
const MAX_OPROKKEN = 3;
/** Wie de vinger of muis verder dan dit beweegt, sleept of zoomt: dat is geen klik om te sluiten. */
const KLIK = 6;
/** Zo ver vegen (niet ingezoomd) gaat naar de vorige of volgende foto. */
const VEEG = 60;

/**
 * Een foto groot bekijken, over de pagina heen. Zoomen met wiel, trackpad of twee vingers; slepen
 * om te verschuiven; pijlen, pijltjestoetsen of vegen voor de vorige en volgende foto van dezelfde
 * reeks. Eén klik of tik sluit.
 *
 * Openen zet #foto-12 in het adres, met een eigen stap in de geschiedenis: de terugknop van een
 * telefoon sluit de foto weer. Een adres met #foto-12 opent die foto meteen.
 */
export function startVergroot(venster: HTMLDialogElement) {
  const img = venster.querySelector('img')!;
  const bijschrift = venster.querySelector<HTMLElement>('.bijschrift')!;
  const teller = venster.querySelector<HTMLElement>('.teller')!;
  const vorige = venster.querySelector<HTMLButtonElement>('.vorige')!;
  const volgende = venster.querySelector<HTMLButtonElement>('.volgende')!;
  let breed = 0;
  let hoog = 0;
  let schaal = 1;
  let x = 0;
  let y = 0;
  let reeks: HTMLAnchorElement[] = [];
  let nu = 0;
  /** Of het openen een stap in de geschiedenis zette (die sluiten dan terugneemt). */
  let eigenStap = false;

  const toon = () => {
    img.style.transform = `translate(${x}px, ${y}px) scale(${schaal})`;
    venster.classList.toggle('ingezoomd', schaal > 1.01);
  };

  /** Zo groot mogelijk binnen het scherm, maar een kleine foto niet eindeloos uitrekken. */
  const pas = () => {
    const ruimte = bijschrift.hidden ? 0.84 : 0.72;
    const f = Math.min((innerWidth * 0.94) / breed, (innerHeight * ruimte) / hoog, MAX_OPROKKEN);
    img.style.width = `${Math.round(breed * f)}px`;
    img.style.height = `${Math.round(hoog * f)}px`;
  };

  /** Niet verder schuiven dan de rand van de ingezoomde foto. */
  const begrens = () => {
    const mx = Math.max(0, (img.offsetWidth * schaal - innerWidth) / 2 + 40);
    const my = Math.max(0, (img.offsetHeight * schaal - innerHeight) / 2 + 40);
    x = schaal > 1 ? Math.min(mx, Math.max(-mx, x)) : 0;
    y = schaal > 1 ? Math.min(my, Math.max(-my, y)) : 0;
  };

  /** Zoomen rond een punt op het scherm: dat punt blijft onder de muis of de vingers. */
  const zoom = (nieuw: number, px: number, py: number) => {
    nieuw = Math.min(MAX_ZOOM, Math.max(1, nieuw));
    const cx = img.offsetLeft + img.offsetWidth / 2;
    const cy = img.offsetTop + img.offsetHeight / 2;
    x = px - cx - ((px - cx - x) * nieuw) / schaal;
    y = py - cy - ((py - cy - y) * nieuw) / schaal;
    schaal = nieuw;
    begrens();
    toon();
  };

  const nummer = (link: HTMLAnchorElement) => link.dataset.nr ?? '';
  const adres = (hash: string) => `${location.pathname}${location.search}${hash}`;

  /** Toont foto nr. n van de huidige reeks. */
  const laad = (n: number) => {
    nu = n;
    const link = reeks[n];
    const klein = link.querySelector('img')!;
    // De attributen geven de ware grootte, niet die van het kleine beeld op de pagina.
    breed = Number(klein.getAttribute('width')) || klein.naturalWidth;
    hoog = Number(klein.getAttribute('height')) || klein.naturalHeight;
    // Eerst het kleine beeld, dat al geladen is: zo is er meteen iets te zien (en te laten groeien).
    // De grote foto neemt het over zodra ze binnen is.
    if (klein.complete && klein.currentSrc) {
      img.src = klein.currentSrc;
      const groot = new Image();
      groot.onload = () => {
        if (reeks[nu] === link && venster.open) img.src = link.href;
      };
      groot.src = link.href;
    } else img.src = link.href;
    img.alt = klein.alt;
    const tekst = link.closest('figure')?.querySelector('figcaption .tekst');
    bijschrift.textContent = tekst?.textContent ?? '';
    bijschrift.lang = tekst?.getAttribute('lang') ?? '';
    bijschrift.hidden = !tekst;
    teller.textContent = reeks.length > 1 ? `${n + 1} / ${reeks.length}` : '';
    teller.hidden = reeks.length < 2;
    vorige.hidden = volgende.hidden = reeks.length < 2;
    vorige.disabled = n === 0;
    volgende.disabled = n === reeks.length - 1;
    schaal = 1;
    x = y = 0;
    toon();
    pas();
    // De volgende alvast ophalen, zodat bladeren vlot gaat.
    const verder = reeks[n + 1];
    if (verder) new Image().src = verder.href;
  };

  const open = (link: HTMLAnchorElement, stap: boolean) => {
    const container = link.closest<HTMLElement>('[data-fotos]');
    reeks = container ? [...container.querySelectorAll<HTMLAnchorElement>('a[data-nr]')] : [link];
    laad(Math.max(0, reeks.indexOf(link)));
    if (stap) history.pushState({ foto: true }, '', adres(`#foto-${nummer(link)}`));
    eigenStap = stap;
    if (venster.open) return;
    venster.showModal();
    // Na een klik groeit de foto uit haar plaats op de pagina; bij een adres met #foto-12 niet.
    if (stap) groei(link, 'open');
  };

  const rustig = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** Alles in het venster behalve de foto: knoppen, teller, bijschrift. */
  const rest = () => [...venster.children].filter((el) => el !== img) as HTMLElement[];

  /**
   * Laat de grote foto groeien uit het kleine beeld op de pagina, of er weer in krimpen. Geeft
   * een belofte die klaar is als de beweging gedaan is (meteen, als er niets te bewegen valt).
   */
  const groei = (link: HTMLAnchorElement, richting: 'open' | 'dicht') => {
    const klein = link.querySelector('img');
    const van = klein?.getBoundingClientRect();
    const groot = img.getBoundingClientRect();
    if (rustig() || !van?.width || !groot.width) return Promise.resolve();
    const s = van.width / groot.width;
    const dx = van.left + van.width / 2 - (groot.left + groot.width / 2);
    const dy = van.top + van.height / 2 - (groot.top + groot.height / 2);
    const alsKlein = { transform: `translate(${dx}px, ${dy}px) scale(${s})`, borderRadius: `${0.6 / s}rem` };
    const alsGroot = { transform: 'translate(0px, 0px) scale(1)', borderRadius: '0.6rem' };
    const open = richting === 'open';
    const duur = open ? 340 : 260;
    const zacht = open ? 'cubic-bezier(0.2, 0.8, 0.2, 1)' : 'cubic-bezier(0.4, 0, 0.6, 1)';
    // Het kleine beeld "verhuist": even onzichtbaar op de pagina.
    klein!.style.visibility = 'hidden';
    const beweging = img.animate(open ? [alsKlein, alsGroot] : [alsGroot, alsKlein], { duration: duur, easing: zacht });
    for (const el of rest())
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: open ? 250 : 120, delay: open ? 120 : 0, direction: open ? 'normal' : 'reverse', fill: 'both', easing: 'ease' });
    return beweging.finished
      .catch(() => {})
      .finally(() => {
        klein!.style.visibility = '';
        for (const el of rest()) el.getAnimations().forEach((a) => a.cancel());
      });
  };

  const blader = (richting: number) => {
    const n = nu + richting;
    if (!venster.open || n < 0 || n >= reeks.length) return;
    laad(n);
    // Geen nieuwe stap: terug sluit de foto, het bladert niet terug.
    history.replaceState(history.state, '', adres(`#foto-${nummer(reeks[n])}`));
  };

  /** Sluit zonder iets aan de geschiedenis te doen; bv. na de terugknop. */
  let sluitend = false;
  const sluitVenster = () => {
    if (!venster.open || sluitend) return;
    // Een foto die ingeklapt zat, of buiten beeld ligt: eerst tonen waar je gebleven was (achter
    // het venster), dan krimpt de foto daar naartoe.
    const link = reeks[nu];
    if (link) {
      const container = link.closest<HTMLElement>('[data-fotos]');
      if (container) toonAlles(container);
      const plek = link.getBoundingClientRect();
      if (plek.bottom < 0 || plek.top > innerHeight) link.scrollIntoView({ block: 'center' });
    }
    // Ingezoomd terugkrimpen zou eerst verspringen: dan gewoon sluiten.
    if (!link || schaal > 1.01) {
      venster.close();
      return;
    }
    sluitend = true;
    void groei(link, 'dicht').then(() => {
      sluitend = false;
      venster.close();
    });
  };

  /** Sluiten met klik, ×, of Escape: de stap van het openen terugnemen in plaats van er een toe te voegen. */
  const sluit = () => {
    if (eigenStap && history.state?.foto) {
      history.back();
      return;
    }
    if (location.hash.startsWith('#foto-')) history.replaceState(history.state, '', adres(''));
    sluitVenster();
  };

  /** Een adres met #foto-12: die foto openen (bij het laden, of met de vooruitknop). */
  const volgHash = () => {
    const m = /^#foto-(\d+)$/.exec(location.hash);
    if (!m) {
      sluitVenster();
      return;
    }
    const link = document.querySelector<HTMLAnchorElement>(`a[data-nr="${m[1]}"]`);
    if (link) open(link, false);
  };

  document.addEventListener('click', (e) => {
    // Ctrl- of middelklik: gewoon de foto openen in een nieuw tabblad.
    if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const link = (e.target as Element).closest<HTMLAnchorElement>('.fotos a[data-nr]');
    if (!link || venster.open) return;
    e.preventDefault();
    open(link, true);
  });

  addEventListener('popstate', volgHash);
  volgHash();

  venster.addEventListener('close', () => img.removeAttribute('src'));
  // Escape: zelf sluiten, zodat ook de geschiedenis klopt.
  venster.addEventListener('cancel', (e) => {
    e.preventDefault();
    sluit();
  });
  venster.querySelector('.sluit')!.addEventListener('click', sluit);
  vorige.addEventListener('click', () => blader(-1));
  volgende.addEventListener('click', () => blader(1));
  venster.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') blader(-1);
    else if (e.key === 'ArrowRight') blader(1);
    else return;
    e.preventDefault();
  });
  addEventListener('resize', () => {
    if (!venster.open) return;
    pas();
    begrens();
    toon();
  });

  venster.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      // Een trackpad geeft kleine stappen, een muiswiel grote: beide even vlot.
      zoom(schaal * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0025)), e.clientX, e.clientY);
    },
    { passive: false },
  );

  // Slepen, vegen en knijpen met muis, pen of vingers.
  const punten = new Map<number, { x: number; y: number }>();
  let bewogen = false;
  let begin = { x: 0, y: 0 };
  let veegt = false;
  let knijp: { afstand: number; schaal: number; mx: number; my: number } | null = null;

  const midden = () => {
    const [a, b] = [...punten.values()];
    return { mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, afstand: Math.hypot(a.x - b.x, a.y - b.y) };
  };

  venster.addEventListener('pointerdown', (e) => {
    if ((e.target as Element).closest('button')) return;
    venster.setPointerCapture(e.pointerId);
    punten.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (punten.size === 1) {
      bewogen = false;
      veegt = false;
      begin = { x: e.clientX, y: e.clientY };
    } else if (punten.size === 2) {
      bewogen = true;
      veegt = false;
      x = y = 0;
      const m = midden();
      knijp = { afstand: m.afstand, schaal, mx: m.mx, my: m.my };
    }
  });

  venster.addEventListener('pointermove', (e) => {
    const vorig = punten.get(e.pointerId);
    if (!vorig) return;
    punten.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (punten.size === 2 && knijp) {
      const m = midden();
      // Mee verschuiven met de vingers, en zoomen rond hun midden.
      x += m.mx - knijp.mx;
      y += m.my - knijp.my;
      knijp.mx = m.mx;
      knijp.my = m.my;
      zoom((knijp.schaal * m.afstand) / knijp.afstand, m.mx, m.my);
    } else if (punten.size === 1) {
      const dx = e.clientX - begin.x;
      const dy = e.clientY - begin.y;
      if (Math.hypot(dx, dy) > KLIK) bewogen = true;
      if (!bewogen) return;
      if (schaal > 1.01) {
        x += e.clientX - vorig.x;
        y += e.clientY - vorig.y;
        begrens();
        toon();
      } else if (reeks.length > 1 && (veegt || Math.abs(dx) > Math.abs(dy))) {
        // Niet ingezoomd: de foto volgt de vinger opzij, als teken dat er vegen kan.
        veegt = true;
        x = dx;
        toon();
      }
    }
  });

  const los = (e: PointerEvent) => {
    if (!punten.delete(e.pointerId)) return;
    if (punten.size < 2) knijp = null;
    if (!veegt || punten.size) return;
    veegt = false;
    const dx = e.clientX - begin.x;
    const richting = dx < -VEEG ? 1 : dx > VEEG ? -1 : 0;
    x = 0;
    if (richting && reeks[nu + richting]) blader(richting);
    else toon();
  };
  venster.addEventListener('pointerup', los);
  venster.addEventListener('pointercancel', los);
  // Een gewone klik of tik, zonder slepen of knijpen: sluiten. Op de klik zelf, niet al bij het
  // loslaten: anders komt de klik op de foto eronder terecht en gaat die meteen weer open.
  venster.addEventListener('click', (e) => {
    if ((e.target as Element).closest('button')) return;
    if (!bewogen) sluit();
  });
}

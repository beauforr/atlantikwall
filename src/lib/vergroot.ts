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
 * Bij de laatste foto staat er een kaartje naar de volgende eenheid op hetzelfde niveau, als die
 * foto's heeft: dat opent haar pagina met de eerste foto meteen groot, zodat je door een hele
 * groep kunt blijven bladeren.
 *
 * Openen zet #foto-12 in het adres, met een eigen stap in de geschiedenis: de terugknop van een
 * telefoon sluit de foto weer. Een adres met #foto-12 opent die foto meteen.
 */
export function startVergroot(venster: HTMLDialogElement) {
  const img = venster.querySelector('img')!;
  const bijschrift = venster.querySelector<HTMLElement>('.bijschrift')!;
  const teller = venster.querySelector<HTMLElement>('.teller')!;
  const tellerTekst = teller.querySelector<HTMLElement>('[aria-live]')!;
  const tellerRol = teller.querySelector<HTMLElement>('.rol')!;
  const vorige = venster.querySelector<HTMLButtonElement>('.vorige')!;
  const volgende = venster.querySelector<HTMLButtonElement>('.volgende')!;
  const verder = venster.querySelector<HTMLAnchorElement>('.verder')!;
  const strook = venster.querySelector<HTMLElement>('.strook')!;
  /** De link naar de volgende eenheid onderaan de pagina, als die foto's heeft. */
  const buur = document.querySelector<HTMLAnchorElement>('.buren a[rel="next"][data-met-fotos]');
  if (buur) {
    verder.href = `${buur.pathname}${buur.search}#foto-1`;
    // De naam, zonder het "Volgende →" ervoor.
    verder.querySelector('strong')!.textContent = [...buur.childNodes]
      .filter((n) => n.nodeType === Node.TEXT_NODE)
      .map((n) => n.textContent)
      .join('')
      .trim();
  }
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
    // De strook met kleine foto's eronder neemt haar eigen hoogte in, plus de tussenruimte.
    // Vóór het openen is ze nog niet opgemeten: dan haar hoogte uit fotos.css (4,5rem). Open en
    // toch 0: verborgen op een lage telefoon (fotos.css).
    const hoogte = venster.open ? strook.offsetHeight : 72;
    const onder = strook.hidden || !hoogte ? 0 : hoogte + 16;
    const f = Math.min((innerWidth * 0.94) / breed, (innerHeight * ruimte - onder) / hoog, MAX_OPROKKEN);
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

  /**
   * De teller: elk cijfer dat verandert, rolt op (verder bladeren) of neer (terug), zoals een
   * telwerk. Zonder richting, of voor wie minder beweging wil, staat het nieuwe getal er meteen.
   */
  const rol = (nr: number, totaal: number, richting: number) => {
    const oud = tellerRol.dataset.nr ?? '';
    const nieuw = String(nr);
    tellerRol.dataset.nr = nieuw;
    const zacht = richting !== 0 && oud.length === nieuw.length && !rustig();
    const vakken = [...nieuw].map((cijfer, i) => {
      const vak = document.createElement('span');
      vak.className = 'cijfer';
      if (!zacht || oud[i] === cijfer) {
        vak.textContent = cijfer;
        return vak;
      }
      // Het oude en het nieuwe cijfer onder elkaar; het vak toont er één, de strook schuift.
      const strook = document.createElement('span');
      for (const c of richting > 0 ? [oud[i], cijfer] : [cijfer, oud[i]])
        strook.append(Object.assign(document.createElement('span'), { textContent: c }));
      vak.append(strook);
      const [van, naar] = richting > 0 ? ['0', '-50%'] : ['-50%', '0'];
      strook
        .animate([{ translate: `0 ${van}` }, { translate: `0 ${naar}` }], {
          duration: 280,
          easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
          fill: 'forwards',
        })
        .finished.then(() => vak.replaceChildren(cijfer))
        .catch(() => {});
      return vak;
    });
    tellerRol.replaceChildren(...vakken, ` / ${totaal}`);
  };

  /**
   * Bij het bladeren: de vorige foto blijft even op haar plaats staan en vervaagt, terwijl de nieuwe
   * erdoor verschijnt en een klein stukje uit de richting van het bladeren komt.
   */
  const vervaag = (richting: number) => {
    if (!richting || rustig() || !img.getAttribute('src')) return;
    const r = img.getBoundingClientRect();
    if (!r.width) return;
    const spook = img.cloneNode() as HTMLImageElement;
    spook.classList.add('spook');
    spook.removeAttribute('alt');
    spook.setAttribute('aria-hidden', 'true');
    for (const [naam, waarde] of Object.entries({ left: r.left, top: r.top, width: r.width, height: r.height }))
      spook.style.setProperty(naam, `${waarde}px`);
    spook.style.transform = 'none';
    venster.append(spook);
    spook
      .animate([{ opacity: 1 }, { opacity: 0, translate: `${-richting * 1.5}rem 0` }], { duration: 260, easing: 'ease-out' })
      .finished.catch(() => {})
      .finally(() => spook.remove());
    img.animate([{ opacity: 0, translate: `${richting * 1.5}rem 0` }, { opacity: 1, translate: '0 0' }], {
      duration: 300,
      easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
    });
  };

  /** Een kleine versie van een foto op de pagina: de kleinste breedte uit haar srcset. */
  const kleinste = (klein: HTMLImageElement) =>
    klein.getAttribute('srcset')?.split(',')[0]?.trim().split(/\s+/)[0] || klein.currentSrc || klein.src;

  /** Bouwt de strook met kleine foto's voor de huidige reeks; enkel bij een reeks van meer dan één. */
  const vulStrook = () => {
    strook.hidden = reeks.length < 2;
    if (strook.hidden) return strook.replaceChildren();
    const label = strook.dataset.fotoNr!;
    strook.replaceChildren(
      ...reeks.map((link, i) => {
        const knop = document.createElement('button');
        knop.type = 'button';
        // Eén tabstop: de pijltjestoetsen bladeren al; Tab springt over de strook heen naar wat erna komt.
        knop.tabIndex = -1;
        knop.setAttribute('aria-label', label.replace('{n}', String(i + 1)));
        const klein = link.querySelector('img');
        const beeld = document.createElement('img');
        beeld.alt = '';
        beeld.loading = 'lazy';
        beeld.decoding = 'async';
        beeld.className = 'vervaagt';
        if (klein) {
          beeld.src = kleinste(klein);
          // Het wazige voorbeeld onder de kleine foto, tot die geladen is en invloeit.
          if (klein.dataset.wazig) knop.style.backgroundImage = `url("${klein.dataset.wazig}")`;
        }
        knop.append(beeld);
        knop.addEventListener('click', () => ga(i));
        return knop;
      }),
    );
  };

  /** De huidige foto aangeduid in de strook, en in beeld geschoven. */
  const kiesInStrook = (n: number) => {
    if (strook.hidden) return;
    [...strook.children].forEach((knop, i) => {
      if (i === n) {
        knop.setAttribute('aria-current', 'true');
        (knop as HTMLElement).tabIndex = 0;
      } else {
        knop.removeAttribute('aria-current');
        (knop as HTMLElement).tabIndex = -1;
      }
    });
    const knop = strook.children[n] as HTMLElement | undefined;
    if (!knop) return;
    const links = knop.offsetLeft - strook.clientWidth / 2 + knop.offsetWidth / 2;
    strook.scrollTo({ left: links, behavior: rustig() || !venster.open ? 'instant' : 'smooth' });
  };

  /** Toont foto nr. n van de huidige reeks; richting (-1 of 1) als je bladert, voor de teller. */
  const laad = (n: number, richting = 0) => {
    vervaag(richting);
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
    tellerTekst.textContent = reeks.length > 1 ? `${n + 1} / ${reeks.length}` : '';
    if (reeks.length > 1) rol(n + 1, reeks.length, richting);
    teller.hidden = reeks.length < 2;
    vorige.hidden = volgende.hidden = reeks.length < 2;
    vorige.disabled = n === 0;
    volgende.disabled = n === reeks.length - 1;
    verder.hidden = !buur || n !== reeks.length - 1;
    schaal = 1;
    x = y = 0;
    toon();
    pas();
    kiesInStrook(n);
    // De volgende en de vorige alvast ophalen, zodat bladeren in beide richtingen vlot gaat.
    for (const buur of [reeks[n + 1], reeks[n - 1]]) if (buur) new Image().src = buur.href;
  };

  const open = (link: HTMLAnchorElement, stap: boolean) => {
    const container = link.closest<HTMLElement>('[data-fotos]');
    const nieuw = container ? [...container.querySelectorAll<HTMLAnchorElement>('a[data-nr]')] : [link];
    // Een andere reeks: een nieuwe strook. Dezelfde reeks (bv. de terugknop): de strook blijft.
    if (nieuw.length !== reeks.length || nieuw.some((a, i) => a !== reeks[i])) {
      reeks = nieuw;
      vulStrook();
    }
    laad(Math.max(0, reeks.indexOf(link)));
    if (stap) history.pushState({ foto: true }, '', adres(`#foto-${nummer(link)}`));
    eigenStap = stap;
    if (venster.open) return;
    venster.showModal();
    // Pas nu is de strook opgemeten: de foto passend maken en de huidige foto in de strook in beeld.
    pas();
    kiesInStrook(nu);
    // Na een klik groeit de foto uit haar plaats op de pagina; bij een adres met #foto-12 niet.
    if (stap) groei(link, 'open');
  };

  const rustig = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** Alles in het venster behalve de foto: knoppen, teller, bijschrift. */
  const rest = () => [...venster.children].filter((el) => el !== img && !el.classList.contains('spook')) as HTMLElement[];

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

  /** Voorbij de laatste foto: het kaartje naar de volgende eenheid wijst zichzelf aan. */
  const duw = () => {
    if (verder.hidden) return;
    verder.focus({ preventScroll: true });
    if (!rustig()) verder.animate([{ translate: '0' }, { translate: '-0.6rem' }, { translate: '0' }], { duration: 320, easing: 'ease-out' });
  };

  /** Naar foto nr. n van de reeks (pijl, vegen of een klik in de strook). */
  function ga(n: number) {
    if (!venster.open || n < 0 || n >= reeks.length || n === nu) return;
    laad(n, Math.sign(n - nu));
    // Geen nieuwe stap: terug sluit de foto, het bladert niet terug.
    history.replaceState(history.state, '', adres(`#foto-${nummer(reeks[n])}`));
  }

  const blader = (richting: number) => {
    if (venster.open && nu + richting === reeks.length) duw();
    ga(nu + richting);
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

  venster.addEventListener('close', () => {
    img.removeAttribute('src');
    venster.querySelectorAll('.spook').forEach((el) => el.remove());
  });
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
      // Op de strook: opzij schuiven in plaats van zoomen.
      if ((e.target as Element).closest('.strook')) {
        strook.scrollLeft += e.deltaX || e.deltaY;
        return;
      }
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
    if ((e.target as Element).closest('button, a, .strook')) return;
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
    else {
      if (richting === 1) duw();
      toon();
    }
  };
  venster.addEventListener('pointerup', los);
  venster.addEventListener('pointercancel', los);
  // Een gewone klik of tik, zonder slepen of knijpen: sluiten. Op de klik zelf, niet al bij het
  // loslaten: anders komt de klik op de foto eronder terecht en gaat die meteen weer open.
  venster.addEventListener('click', (e) => {
    if ((e.target as Element).closest('button, a, .strook')) return;
    if (!bewogen) sluit();
  });
}

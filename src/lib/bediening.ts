import { startBegripkaart } from './begripkaart';

/** De knoppen in de balk en de knop "Naar boven". Zelfde sleutels als src/lib/taalkeuze.mjs. */

const bewaar = (sleutel: string, waarde: string | null) => {
  try {
    if (waarde === null) localStorage.removeItem(sleutel);
    else localStorage.setItem(sleutel, waarde);
  } catch {
    // Opslag uitgeschakeld: de keuze geldt dan enkel voor deze pagina.
  }
};

export function startBediening() {
  startMenus();
  startTaalkeuze();
  startThema();
  startNaarBoven();
  startInhoudstafel();
  startBegripkaart();
  startVoorbeelden();
  startSneltoetsen();
  startKopieren();
  startTellers();
  startTijdlijnen();
}

const rustig = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** "/" opent het zoekvenster; pijl links en rechts gaan naar de vorige en volgende eenheid. */
function startSneltoetsen() {
  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
    // Niet tijdens het typen, in een open venster of menu, of op de kaart (die schuift met de pijlen).
    const doel = e.target as Element;
    if (doel.closest('input, textarea, select, [contenteditable], details[open], .kaart-vlak')) return;
    if (document.querySelector('dialog[open]')) return;
    if (e.key === '/') {
      const zoek = document.querySelector<HTMLElement>('.balk [data-zoek]');
      if (!zoek) return;
      e.preventDefault();
      zoek.click();
    } else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.shiftKey) {
      const rel = e.key === 'ArrowLeft' ? 'prev' : 'next';
      const buur = document.querySelector<HTMLAnchorElement>(`.buren a[rel='${rel}']`);
      if (!buur) return;
      e.preventDefault();
      buur.click();
    }
  });
}

/** De knop naast de coördinaten: kopiëren, en even "Gekopieerd ✓". */
function startKopieren() {
  if (!navigator.clipboard?.writeText) return;
  for (const knop of document.querySelectorAll<HTMLButtonElement>('button[data-kopieer]')) {
    const label = knop.querySelector('span')!;
    const gewoon = label.textContent;
    // Voor schermlezers: de knop heeft een eigen naam, de bevestiging komt apart.
    const melding = document.createElement('span');
    melding.className = 'onzichtbaar';
    melding.setAttribute('role', 'status');
    knop.after(melding);
    let klok: ReturnType<typeof setTimeout> | undefined;
    knop.hidden = false;
    knop.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(knop.dataset.kopieer!);
      } catch {
        return;
      }
      label.textContent = `${knop.dataset.gekopieerd} ✓`;
      melding.textContent = knop.dataset.gekopieerd!;
      knop.classList.add('gekopieerd');
      clearTimeout(klok);
      klok = setTimeout(() => {
        label.textContent = gewoon;
        melding.textContent = '';
        knop.classList.remove('gekopieerd');
      }, 2000);
    });
  }
}

/** De getallen onder "In cijfers" tellen op zodra ze in beeld komen. */
function startTellers() {
  const getallen = [...document.querySelectorAll<HTMLElement>('[data-tel]')];
  if (!getallen.length || rustig()) return;
  const opmaak = new Intl.NumberFormat(document.documentElement.lang);
  const tel = (el: HTMLElement) => {
    const doel = Number(el.dataset.tel);
    const duur = 900 + Math.min(600, doel / 4);
    const begin = performance.now();
    const stap = (nu: number) => {
      const t = Math.min(1, (nu - begin) / duur);
      // Snel vertrekken, zacht landen.
      el.textContent = opmaak.format(Math.round(doel * (1 - (1 - t) ** 3)));
      if (t < 1) requestAnimationFrame(stap);
    };
    requestAnimationFrame(stap);
  };
  const kijker = new IntersectionObserver(
    (items) => {
      for (const { isIntersecting, target } of items) {
        if (!isIntersecting) continue;
        kijker.unobserve(target);
        tel(target as HTMLElement);
      }
    },
    { threshold: 0.6 },
  );
  for (const el of getallen) {
    // De breedte van het eindgetal: de tekst ernaast verschuift niet tijdens het tellen.
    el.style.minWidth = `${el.getBoundingClientRect().width}px`;
    el.textContent = opmaak.format(0);
    kijker.observe(el);
  }
}

/** De balken van een tijdlijn groeien van links naar rechts als de tijdlijn in beeld komt. */
function startTijdlijnen() {
  const lijnen = [...document.querySelectorAll<HTMLElement>('.tijdlijn')];
  if (!lijnen.length || rustig()) return;
  const kijker = new IntersectionObserver(
    (items) => {
      for (const { isIntersecting, target } of items) {
        if (!isIntersecting) continue;
        kijker.unobserve(target);
        target.classList.add('groei');
        requestAnimationFrame(() => target.classList.remove('wacht'));
      }
    },
    { threshold: 0.25 },
  );
  for (const lijn of lijnen) {
    // Rij na rij, maar niet te traag bij een lange tijdlijn.
    lijn.querySelectorAll('li:not(.as)').forEach((rij, n) =>
      rij.querySelectorAll<SVGElement>('rect').forEach((balk) => (balk.style.transitionDelay = `${Math.min(n * 60, 600)}ms`)),
    );
    lijn.classList.add('wacht');
    void lijn.offsetWidth;
    kijker.observe(lijn);
  }
}

/** Zolang een foto laadt, staat haar wazige voorbeeld (data-wazig, zie fotos.ts) als achtergrond. */
function startVoorbeelden() {
  for (const img of document.querySelectorAll<HTMLImageElement>('img[data-wazig]')) {
    if (img.complete && img.naturalWidth) continue;
    img.style.backgroundImage = `url("${img.dataset.wazig}")`;
    img.classList.add('laadt');
    const klaar = () => {
      img.classList.remove('laadt');
      img.style.backgroundImage = '';
    };
    img.addEventListener('load', klaar, { once: true });
    img.addEventListener('error', klaar, { once: true });
  }
}

/** Het taalmenu: een gewone link naar dezelfde pagina in een andere taal, die onthouden wordt. */
function startTaalkeuze() {
  const menu = document.querySelector<HTMLDetailsElement>('.taalkeuze');
  if (!menu) return;
  menu.addEventListener('click', (e) => {
    const keuze = (e.target as Element).closest<HTMLAnchorElement>('a[data-taal]');
    if (!keuze) return;
    bewaar('taal', keuze.dataset.taal!);
    // Een foto die open staat, blijft open in de andere taal.
    if (location.hash) keuze.href = keuze.href.split('#')[0] + location.hash;
  });
}

/** De uitklapmenu's in de balk (taal, "Meer") en het kruimelpad: één tegelijk open; een klik ernaast of Escape sluit. */
function startMenus() {
  const menus = [...document.querySelectorAll<HTMLDetailsElement>('.balk details, .route details')];
  for (const menu of menus) {
    menu.addEventListener('toggle', () => {
      if (menu.open) for (const ander of menus) if (ander !== menu) ander.open = false;
    });
    menu.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !menu.open) return;
      menu.open = false;
      menu.querySelector('summary')!.focus();
    });
  }
  document.addEventListener('click', (e) => {
    for (const menu of menus) if (menu.open && !menu.contains(e.target as Node)) menu.open = false;
  });
}

/**
 * Licht of donker. Zonder keuze volgt de site het systeem. Wie terug kiest wat het systeem toch al
 * doet, volgt daarna weer het systeem.
 */
function startThema() {
  const knop = document.querySelector<HTMLButtonElement>('button.thema');
  if (!knop) return;
  const systeem = matchMedia('(prefers-color-scheme: dark)');
  const isDonker = () => {
    const keuze = document.documentElement.dataset.thema;
    return keuze ? keuze === 'donker' : systeem.matches;
  };
  const toon = () => {
    knop.setAttribute('aria-pressed', String(isDonker()));
    document.dispatchEvent(new CustomEvent('thema'));
  };
  knop.hidden = false;
  toon();
  const wissel = () => {
    const donker = !isDonker();
    if (donker === systeem.matches) {
      delete document.documentElement.dataset.thema;
      bewaar('thema', null);
    } else {
      document.documentElement.dataset.thema = donker ? 'donker' : 'licht';
      bewaar('thema', document.documentElement.dataset.thema);
    }
    toon();
  };
  knop.addEventListener('click', () => {
    // De kleuren vloeien over in plaats van te verspringen; de maan wordt een zon in site.css.
    if (!document.startViewTransition || rustig()) return wissel();
    document.documentElement.classList.add('themawissel');
    document.startViewTransition(wissel).finished.finally(() => document.documentElement.classList.remove('themawissel'));
  });
  systeem.addEventListener('change', toon);
}

/** Vereenvoudigde tekst als anker: "Plaats in de indeling" wordt "plaats-in-de-indeling". */
const anker = (tekst: string) =>
  tekst
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/**
 * Op een lange pagina met minstens drie delen: een inhoudstafel naast de tekst (enkel op een breed
 * scherm, zie site.css), met het deel dat je leest in het vet. Ze verschijnt pas onder de kop.
 */
function startInhoudstafel() {
  const nav = document.querySelector<HTMLElement>('.inhoudstafel');
  const main = document.querySelector('main');
  if (!nav || !main) return;
  const delen: { doel: HTMLElement; naam: string }[] = [];
  for (const el of main.querySelectorAll<HTMLElement>('h2, #beschrijving, [data-fotos]')) {
    if (el.closest('.onzichtbaar, [hidden], dialog') || el.classList.contains('onzichtbaar')) continue;
    if (el.matches('[data-fotos]')) {
      el.id ||= 'fotos';
      delen.push({ doel: el, naam: nav.dataset.fotosLabel! });
      continue;
    }
    if (el.id === 'beschrijving') {
      delen.push({ doel: el, naam: nav.dataset.beschrijvingLabel! });
      continue;
    }
    const naam = el.textContent!.trim();
    el.id ||= anker(naam);
    // Een kop in een sectie: spring naar de sectie, dan staat de kop bovenaan.
    delen.push({ doel: el, naam });
  }
  if (delen.length < 3) return;
  const lijst = nav.querySelector('ol')!;
  const links = delen.map(({ doel, naam }) => {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = `#${doel.id}`;
    a.textContent = naam;
    li.append(a);
    lijst.append(li);
    return a;
  });

  const kop = document.querySelector('header.wand');
  const kijk = () => {
    const lang = document.documentElement.scrollHeight > innerHeight * 2.5;
    const onderKop = !kop || kop.getBoundingClientRect().bottom < 0;
    nav.hidden = !lang;
    nav.classList.toggle('zichtbaar', lang && onderKop);
    // Het deel dat je leest: het laatste waarvan de bovenkant al voorbij het eerste derde is.
    const lijn = innerHeight / 3;
    let huidig = 0;
    delen.forEach(({ doel }, i) => {
      if (doel.getBoundingClientRect().top < lijn) huidig = i;
    });
    links.forEach((a, i) => (i === huidig ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  };
  addEventListener('scroll', kijk, { passive: true });
  addEventListener('resize', kijk);
  kijk();
}

/** Verschijnt op lange pagina's zodra je een eind naar beneden scrolde. */
function startNaarBoven() {
  const knop = document.querySelector<HTMLAnchorElement>('.naar-boven');
  if (!knop) return;
  const kijk = () => {
    const { scrollHeight } = document.documentElement;
    const lang = scrollHeight > innerHeight * 3;
    knop.hidden = !(lang && scrollY > innerHeight * 1.5);
    // De rand rond de knop vult zich naarmate je verder scrolt.
    knop.style.setProperty('--gelezen', String(Math.min(1, scrollY / Math.max(1, scrollHeight - innerHeight))));
  };
  addEventListener('scroll', kijk, { passive: true });
  addEventListener('resize', kijk);
  kijk();
  knop.addEventListener('click', (e) => {
    e.preventDefault();
    const rustig = matchMedia('(prefers-reduced-motion: reduce)').matches;
    scrollTo({ top: 0, behavior: rustig ? 'auto' : 'smooth' });
    // Voor wie met het toetsenbord werkt: verder bovenaan, bij de link naar de startpagina.
    document.querySelector<HTMLElement>('.balk .thuis')?.focus({ preventScroll: true });
  });
}

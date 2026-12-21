import { startBegripkaart } from './begripkaart';
import { startBunkerkaart } from './bunkerkaart';
import { startEenheidkaart } from './eenheidkaart';
import { startVanDeDag, startVerras } from './vandedag';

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
  startPlek();
  startThema();
  startNaarBoven();
  startInhoudstafel();
  startBegripkaart();
  startEenheidkaart();
  startBunkerkaart();
  startVoorbeelden();
  startBeeldenIn();
  startSneltoetsen();
  startKopieren();
  startCoordinaten();
  startTellers();
  startVoorbeeldzoeken();
  startFotorij();
  startTijdlijnen();
  startRichting();
  startVegen();
  startVerschijnen();
  startStempels();
  startBalktitel();
  startContact();
  startLetters();
  startRanden();
  startKoppen();
  startLaadstreep();
  startDagkaart();
  startStrand();
  startRelatief();
  startVooruitladen();
}

/**
 * "Bijgewerkt" als "3 dagen geleden": de pagina is bij het bouwen vastgelegd, dit rekent in de browser
 * uit hoe lang dat is. De volledige datum staat in de tooltip; zonder JavaScript blijft ze de tekst.
 */
function startRelatief() {
  // De grootste eenheid die nog minstens één keer past, en hoeveel seconden die telt.
  const eenheden = [
    ['year', 365 * 86400],
    ['month', 30 * 86400],
    ['week', 7 * 86400],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
  ] as const;
  for (const tijd of document.querySelectorAll<HTMLTimeElement>('time[data-relatief]')) {
    const toen = Date.parse(tijd.dateTime);
    if (Number.isNaN(toen)) continue;
    const seconden = (toen - Date.now()) / 1000;
    const [eenheid, lengte] = eenheden.find(([, s]) => Math.abs(seconden) >= s) ?? (['second', 1] as const);
    tijd.title = tijd.textContent ?? '';
    tijd.textContent = new Intl.RelativeTimeFormat(document.documentElement.lang, { numeric: 'auto' }).format(
      Math.round(seconden / lengte),
      eenheid,
    );
  }
}

/**
 * De vorige en volgende eenheid alvast ophalen als de browser niets te doen heeft: bladeren (pijltjes,
 * vegen) voelt dan meteen. Niet bij databesparing of een trage verbinding. Boven op wat Astro al doet
 * bij hoveren (astro.config.mjs).
 */
function startVooruitladen() {
  const verbinding = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (verbinding?.saveData || /(^|-)2g$/.test(verbinding?.effectiveType ?? '')) return;
  const links = document.querySelectorAll<HTMLAnchorElement>('a[rel="prev"], a[rel="next"]');
  if (!links.length) return;
  const laad = () => {
    for (const a of links) {
      if (document.head.querySelector(`link[rel="prefetch"][href="${CSS.escape(a.href)}"]`)) continue;
      const l = document.createElement('link');
      l.rel = 'prefetch';
      l.href = a.href;
      document.head.append(l);
    }
  };
  if ('requestIdleCallback' in window) requestIdleCallback(laad, { timeout: 4000 });
  else setTimeout(laad, 2000);
}

/** Bunker van de dag en "Verras me" op de startpagina (vandedag.ts). Elders staat het kaartje er niet en gebeurt er niets. */
function startDagkaart() {
  // Eerst de keuze van vandaag, want startVerras onthoudt wat er dan op het kaartje staat.
  startVanDeDag(document.querySelector('[data-van-de-dag]'));
  startVerras(document.querySelector('[data-verras]'));
}

/**
 * De contactlink onderaan. Het adres staat in stukken en achterstevoren, zodat robots die de HTML
 * afschuimen naar e-mailadressen het niet vinden. Zonder JavaScript blijft de link verborgen.
 */
function startContact() {
  const domein = ['be', 'belgianatlantikwallbunkersite'].reverse().join('.');
  const adres = ['info', domein].join(String.fromCharCode(64));
  for (const link of document.querySelectorAll<HTMLAnchorElement>('a[data-contact]')) {
    link.href = `mailto:${adres}`;
    link.closest<HTMLElement>('.contact')?.removeAttribute('hidden');
  }
}

const rustig = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Naar de vorige of volgende eenheid (klik, pijltjestoets of vegen): onthoud de richting, zodat de
 * nieuwe pagina van die kant binnenschuift. Het script in de head (taalkeuze.mjs) leest ze.
 */
function startRichting() {
  document.addEventListener('click', (e) => {
    const buur = (e.target as Element).closest?.('.buren a[rel]');
    if (!buur) return;
    try {
      sessionStorage.setItem('richting', buur.getAttribute('rel') === 'next' ? 'verder' : 'terug');
    } catch {
      // Geen opslag: dan gewoon de gewone overgang.
    }
  });
}

/** Of iets onder de vinger zelf opzij schuift (een tabel, een rij foto's): dan is vegen voor dat element. */
function schuiftOpzij(el: Element | null) {
  for (; el && el !== document.body; el = el.parentElement) {
    const { overflowX } = getComputedStyle(el);
    if ((overflowX === 'auto' || overflowX === 'scroll') && el.scrollWidth > el.clientWidth) return true;
  }
  return false;
}

/**
 * Op een aanraakscherm: naar links vegen gaat naar de volgende eenheid, naar rechts naar de vorige,
 * net als de pijltjestoetsen. De pagina volgt de vinger een beetje, als teken dat het kan.
 */
function startVegen() {
  if (!matchMedia('(pointer: coarse)').matches) return;
  const main = document.querySelector<HTMLElement>('main');
  const buur = (rel: string) => document.querySelector<HTMLAnchorElement>(`.buren a[rel='${rel}']`);
  if (!main || (!buur('prev') && !buur('next'))) return;
  const RAND = 24; // Vanaf de rand van het scherm is vegen "terug" van de browser zelf.
  let begin: { x: number; y: number; t: number } | null = null;
  let opzij = false;

  const terugzetten = () => {
    main.style.transition = 'translate 0.2s ease';
    main.style.translate = '';
    opzij = false;
  };

  addEventListener(
    'touchstart',
    (e) => {
      begin = null;
      if (e.touches.length !== 1) return;
      const { clientX: x, clientY: y } = e.touches[0];
      const doel = e.target as Element;
      if (x < RAND || x > innerWidth - RAND) return;
      if (doel.closest('input, textarea, select, button, .kaart-vlak, .fotos, dialog, .tijdlijn')) return;
      if (schuiftOpzij(doel)) return;
      begin = { x, y, t: performance.now() };
    },
    { passive: true },
  );
  addEventListener(
    'touchmove',
    (e) => {
      if (!begin || rustig()) return;
      const dx = e.touches[0].clientX - begin.x;
      const dy = e.touches[0].clientY - begin.y;
      // Enkel als het duidelijk opzij gaat, en er aan die kant iets is.
      if (!opzij && (Math.abs(dx) < 12 || Math.abs(dx) < Math.abs(dy) * 1.5)) return;
      if (!buur(dx < 0 ? 'next' : 'prev')) return;
      opzij = true;
      main.style.transition = 'none';
      main.style.translate = `${Math.max(-40, Math.min(40, dx * 0.2))}px 0`;
    },
    { passive: true },
  );
  addEventListener(
    'touchend',
    (e) => {
      if (!begin) return;
      const dx = e.changedTouches[0].clientX - begin.x;
      const dy = e.changedTouches[0].clientY - begin.y;
      const snel = performance.now() - begin.t < 700;
      begin = null;
      if (opzij) terugzetten();
      if (!snel || Math.abs(dx) < 80 || Math.abs(dx) < Math.abs(dy) * 2) return;
      if (getSelection()?.toString()) return;
      buur(dx < 0 ? 'next' : 'prev')?.click();
    },
    { passive: true },
  );
  addEventListener('touchcancel', () => {
    begin = null;
    if (opzij) terugzetten();
  });
}

/**
 * Foto's, de planken van een lijst en de kaartjes naar de vorige en volgende eenheid komen lager op
 * de pagina één voor één tevoorschijn als ze in beeld scrollen. Wat bij het laden al in beeld is, blijft gewoon staan; zonder JavaScript is alles
 * meteen zichtbaar.
 */
function startVerschijnen() {
  if (rustig()) return;
  const kijker = new IntersectionObserver(
    (items) => {
      // Wat tegelijk in beeld komt, verschijnt kort na elkaar, van links naar rechts.
      items
        .filter((i) => i.isIntersecting)
        .forEach(({ target }, n) => {
          kijker.unobserve(target);
          const el = target as HTMLElement;
          el.style.transitionDelay = `${Math.min(n * 60, 360)}ms`;
          el.classList.add('in');
          el.addEventListener('transitionend', () => (el.style.transitionDelay = ''), { once: true });
        });
    },
    { rootMargin: '0px 0px -8% 0px' },
  );
  for (const a of document.querySelectorAll<HTMLElement>('.fotos a[data-nr], .planken > li, .buren a')) {
    const { top } = a.getBoundingClientRect();
    // Al in beeld: laten staan. Verborgen achter "Alle foto's" (geen offsetParent) wel volgen: die
    // verschijnen zodra ze getoond worden.
    if (top < innerHeight && a.offsetParent) continue;
    a.classList.add('verschijnt');
    kijker.observe(a);
  }
}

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

/** Coördinaten wisselen tussen decimaal en graden, minuten en seconden; de kopieerknop volgt wat er staat. */
function startCoordinaten() {
  for (const knop of document.querySelectorAll<HTMLButtonElement>('button[data-wissel]')) {
    const dd = knop.closest('dd');
    const tekst = dd?.querySelector<HTMLElement>('[data-decimaal]');
    if (!dd || !tekst) continue;
    const kopieer = dd.querySelector<HTMLElement>('[data-kopieer]');
    const teken = knop.querySelector('span')!;
    let graden = false;
    knop.hidden = false;
    knop.addEventListener('click', () => {
      graden = !graden;
      tekst.textContent = graden ? tekst.dataset.graden! : tekst.dataset.decimaal!;
      if (kopieer) kopieer.dataset.kopieer = tekst.textContent;
      knop.setAttribute('aria-pressed', String(graden));
      knop.setAttribute('aria-label', graden ? knop.dataset.labelDecimaal! : knop.dataset.labelGraden!);
      teken.textContent = graden ? '0.00' : '°′″';
    });
  }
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

/**
 * De getallen onder "In cijfers" rollen als een telwerk zodra ze in beeld komen: elk cijfer op een
 * eigen rol, die van rechts naar links langer doordraait en zacht op zijn cijfer stopt. Daarna een
 * stempel op het getal (.cijfers strong.gestempeld). Schermlezers lezen het getal zelf, niet de rollen.
 */
function startTellers() {
  const getallen = [...document.querySelectorAll<HTMLElement>('[data-tel]')];
  if (!getallen.length || rustig()) return;
  const rol = (el: HTMLElement) => {
    const tekst = el.textContent!;
    const zicht = document.createElement('span');
    zicht.className = 'rollen';
    zicht.setAttribute('aria-hidden', 'true');
    const cijfers = [...tekst].filter((c) => /\d/.test(c)).length;
    let plaats = 0;
    const klaar: Promise<unknown>[] = [];
    for (const teken of tekst) {
      if (!/\d/.test(teken)) {
        zicht.append(teken);
        continue;
      }
      // Hoe verder naar rechts, hoe meer rondjes: zoals een echt telwerk, waar de eenheden het snelst gaan.
      const vanRechts = cijfers - 1 - plaats++;
      const rondes = 1 + Math.max(0, 2 - vanRechts);
      const vak = document.createElement('span');
      vak.className = 'rol';
      const strook = document.createElement('span');
      const reeks = Array.from({ length: rondes * 10 + Number(teken) + 1 }, (_, i) => String(i % 10));
      strook.textContent = reeks.join('\n');
      vak.append(strook);
      zicht.append(vak);
      const stap = (reeks.length - 1) / reeks.length;
      klaar.push(
        strook.animate([{ translate: '0 0' }, { translate: `0 ${-stap * 100}%` }], {
          duration: 900 + (cijfers - vanRechts) * 140,
          easing: 'cubic-bezier(0.15, 0.6, 0.2, 1)',
          fill: 'forwards',
        }).finished,
      );
    }
    const echt = document.createElement('span');
    echt.className = 'onzichtbaar';
    echt.textContent = tekst;
    el.replaceChildren(echt, zicht);
    void Promise.all(klaar)
      .catch(() => {})
      .then(() => {
        el.textContent = tekst;
        el.classList.add('gestempeld');
      });
  };
  const kijker = new IntersectionObserver(
    (items) => {
      for (const { isIntersecting, target } of items) {
        if (!isIntersecting) continue;
        kijker.unobserve(target);
        rol(target as HTMLElement);
      }
    },
    { threshold: 0.6 },
  );
  for (const el of getallen) kijker.observe(el);
}

/**
 * Het zoekveld op de startpagina typt voorbeelden voor ("Oostende", "R622", de naam van een
 * Stützpunkt), letter per letter, en wist ze weer: zo zie je wat je erin kunt zoeken. Tussendoor
 * staat de gewone tekst er weer. Stopt onder de muis, bij focus en buiten beeld; de naam van de link
 * blijft de gewone tekst.
 */
function startVoorbeeldzoeken() {
  const label = document.querySelector<HTMLElement>('.zoekveld .zoek-label[data-voorbeelden]');
  const veld = label?.closest<HTMLElement>('.zoekveld');
  if (!label || !veld || rustig()) return;
  const voorbeelden = JSON.parse(label.dataset.voorbeelden!) as string[];
  if (!voorbeelden.length) return;
  const gewoon = label.textContent!;
  veld.setAttribute('aria-label', gewoon);
  const typ = document.createElement('span');
  typ.className = 'zoek-typt';
  typ.setAttribute('aria-hidden', 'true');
  typ.hidden = true;
  label.after(typ);

  let klok: ReturnType<typeof setTimeout> | undefined;
  let n = 0;
  let zichtbaar = false;
  let stil = false;
  const wacht = (ms: number, dan: () => void) => (klok = setTimeout(dan, ms));
  const toonGewoon = () => {
    typ.hidden = true;
    label.hidden = false;
  };
  /** Eén voorbeeld: typen, even laten staan, wissen; dan het volgende of weer de gewone tekst. */
  const voorbeeld = () => {
    const woord = voorbeelden[n++ % voorbeelden.length];
    label.hidden = true;
    typ.hidden = false;
    let i = 0;
    const erbij = () => {
      typ.textContent = woord.slice(0, ++i);
      if (i < woord.length) wacht(70 + Math.random() * 60, erbij);
      else wacht(1600, eraf);
    };
    const eraf = () => {
      typ.textContent = woord.slice(0, --i);
      if (i > 0) wacht(35, eraf);
      else if (n % 2 === 0) {
        // Na twee voorbeelden even de gewone tekst.
        toonGewoon();
        wacht(4000, volgende);
      } else wacht(400, volgende);
    };
    typ.textContent = '';
    wacht(300, erbij);
  };
  const volgende = () => {
    if (zichtbaar && !stil) voorbeeld();
  };
  const stop = () => {
    stil = true;
    clearTimeout(klok);
    toonGewoon();
  };
  const verder = () => {
    stil = false;
    clearTimeout(klok);
    wacht(2500, volgende);
  };
  veld.addEventListener('pointerenter', stop);
  veld.addEventListener('focus', stop);
  veld.addEventListener('pointerleave', () => !veld.matches(':focus') && verder());
  veld.addEventListener('blur', verder);
  new IntersectionObserver(([item]) => {
    zichtbaar = item.isIntersecting;
    clearTimeout(klok);
    if (!zichtbaar) toonGewoon();
    else if (!stil) wacht(3000, volgende);
  }).observe(veld);
}

/**
 * De rij met de nieuwste foto's schuift langzaam voorbij, als een filmstrook. Ze stopt onder de muis,
 * bij een vinger of focus, en buiten beeld; je kunt ze ook zelf opzij schuiven. De foto's staan er
 * twee keer in (de tweede keer verborgen voor schermlezers), zodat de rij rond kan blijven gaan.
 */
function startFotorij() {
  const rij = document.querySelector<HTMLElement>('[data-fotorij]');
  const lijst = rij?.querySelector('ul');
  if (!rij || !lijst) return;
  if (rustig()) return;
  const kopie = lijst.cloneNode(true) as HTMLElement;
  kopie.setAttribute('aria-hidden', 'true');
  kopie.querySelectorAll('a').forEach((a) => (a.tabIndex = -1));
  lijst.after(kopie);
  rij.classList.add('loopt');

  const SNELHEID = 22; // pixels per seconde
  let pos = rij.scrollLeft;
  let vorige = 0;
  let beeld = 0;
  let wacht = false;
  let zichtbaar = false;
  const stap = (nu: number) => {
    const dt = vorige ? Math.min(100, nu - vorige) : 0;
    vorige = nu;
    // Iemand schoof zelf: verder vanaf daar.
    if (Math.abs(rij.scrollLeft - pos) > 2) pos = rij.scrollLeft;
    pos += (SNELHEID * dt) / 1000;
    // De tweede reeks begint waar de eerste eindigde: dan terug, zonder dat je het ziet.
    const half = kopie.offsetLeft - lijst.offsetLeft;
    if (half > 0 && pos >= half) pos -= half;
    rij.scrollLeft = pos;
    beeld = requestAnimationFrame(stap);
  };
  const zet = () => {
    cancelAnimationFrame(beeld);
    vorige = 0;
    if (zichtbaar && !wacht) beeld = requestAnimationFrame(stap);
  };
  const pauze = (aan: boolean) => () => {
    wacht = aan;
    if (!aan) pos = rij.scrollLeft;
    zet();
  };
  rij.addEventListener('pointerenter', pauze(true));
  rij.addEventListener('pointerleave', pauze(false));
  rij.addEventListener('focusin', pauze(true));
  rij.addEventListener('focusout', pauze(false));
  rij.addEventListener('touchstart', pauze(true), { passive: true });
  // Na het vegen even laten uitlopen, dan weer verder.
  rij.addEventListener('touchend', () => setTimeout(pauze(false), 2500), { passive: true });
  new IntersectionObserver(([item]) => {
    zichtbaar = item.isIntersecting;
    zet();
  }).observe(rij);
}

/**
 * Het strand onderaan elke pagina (Voet.astro, site.css). De CSS heeft vaste tempo's; hier krijgt
 * elke golf, schuimlijn, nevelbank en pol helmgras er bij elk bezoek eigen, zodat het beeld niet
 * telkens hetzelfde rondje draait. Enkel eigenschappen die de CSS-animaties lezen, één keer gezet:
 * het werk zelf blijft bij transform en opacity. Buiten beeld of in een verborgen tabblad: stil.
 */
function startStrand() {
  const strand = document.querySelector<HTMLElement>('.strand');
  if (!strand || rustig()) return;
  const tussen = (min: number, max: number) => min + Math.random() * (max - min);
  // [welke, kortste en langste duur in seconden]
  const tempo: [string, number, number][] = [
    ['.rol-achter', 38, 56],
    ['.rol-midden', 28, 42],
    ['.rol-voor', 20, 31],
    ['.deining', 5.5, 11],
    ['.schuim', 7, 16],
    ['.helm', 3.4, 7.5],
    ['.nevel', 120, 220],
    ['.nevelbank', 14, 30],
    ['.zoeklicht', 22, 36],
    ['.gloed', 5, 9],
    ['.kijker', 20, 45],
  ];
  for (const [welke, min, max] of tempo) {
    for (const el of strand.querySelectorAll<SVGElement>(welke)) {
      const duur = tussen(min, max);
      el.style.setProperty('--duur', `${duur.toFixed(2)}s`);
      // Een negatieve vertraging: elk begint ergens middenin, niet allemaal op nul.
      el.style.setProperty('--vertraging', `${(-Math.random() * duur).toFixed(2)}s`);
    }
  }
  for (const pol of strand.querySelectorAll<SVGElement>('.helm')) {
    pol.style.setProperty('--uitslag', `${tussen(2.5, 6.5).toFixed(1)}deg`);
  }
  for (const rij of strand.querySelectorAll<SVGElement>('.deining')) {
    rij.style.setProperty('--uitslag', `${tussen(1.5, 3.5).toFixed(1)}px`);
  }
  // Eén windvlaag voor het hele duin: hetzelfde tempo, maar elke pol buigt later naarmate hij verder
  // naar rechts staat, zodat je de vlaag ziet overtrekken. Hoe ver een pol buigt, verschilt. Het water
  // spat op hetzelfde ritme op, zodat je de vlaag ook op zee ziet.
  const vlaag = tussen(13, 22);
  const begin = Math.random() * vlaag;
  for (const pol of strand.querySelectorAll<SVGElement>('.windstoot, .spat')) {
    const x = Number(pol.dataset.x) || 0;
    pol.style.setProperty('--duur', `${vlaag.toFixed(2)}s`);
    pol.style.setProperty('--vertraging', `${(x / 600 - begin).toFixed(2)}s`);
    pol.style.setProperty('--uitslag', `${tussen(4, 9).toFixed(1)}deg`);
  }

  let inBeeld = false;
  const zet = () => strand.classList.toggle('stil', !inBeeld || document.hidden);
  zet();
  new IntersectionObserver(([item]) => {
    inBeeld = item.isIntersecting;
    zet();
  }).observe(strand);
  document.addEventListener('visibilitychange', zet);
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

/**
 * Beelden die het script zelf maakt (de kaartjes bij een link, het venster op de kaart, de strook in
 * de fotoviewer) vloeien in zodra ze geladen zijn, in plaats van regel per regel op te bouwen. Enkel
 * voor img.vervaagt (site.css): een beeld uit de HTML zelf blijft zonder JavaScript zichtbaar.
 */
function startBeeldenIn() {
  const klaar = (e: Event) => {
    const img = e.target;
    if (img instanceof HTMLImageElement && img.classList.contains('vervaagt')) img.classList.add('geladen');
  };
  // Capture: load en error borrelen niet op.
  document.addEventListener('load', klaar, true);
  document.addEventListener('error', klaar, true);
}

/** Zolang een foto laadt, staat haar wazige voorbeeld (data-wazig, zie fotos.ts) als achtergrond. */
function startVoorbeelden() {
  for (const img of document.querySelectorAll<HTMLImageElement>('img[data-wazig]')) {
    if (img.complete && img.naturalWidth) continue;
    img.style.backgroundImage = `url("${img.dataset.wazig}")`;
    img.classList.add('laadt');
    const klaar = (e: Event) => {
      img.classList.remove('laadt');
      img.style.backgroundImage = '';
      // Geladen: de foto ontwikkelt zich even, als een oude afdruk (ontwikkelen.css).
      if (e.type !== 'load' || rustig()) return;
      img.classList.add('ontwikkelt');
      img.addEventListener('animationend', () => img.classList.remove('ontwikkelt'), { once: true });
    };
    img.addEventListener('load', klaar, { once: true });
    img.addEventListener('error', klaar, { once: true });
  }
}

/** Het taalmenu: een gewone link naar dezelfde pagina in een andere taal, die onthouden wordt. */
/**
 * Ijkpunten om dezelfde plek terug te vinden in een andere taal: dezelfde pagina heeft in elke taal
 * dezelfde opbouw. Niet in vrije tekst: een vertaling kan meer of minder alinea's hebben.
 */
const IJKPUNTEN = 'main :is(section, h2, h3, figure, dt, tr, li):not(.tekst *)';
const balkOnder = () => document.querySelector('.balk')?.getBoundingClientRect().bottom ?? 0;

function startTaalkeuze() {
  zetTaalplek();
  const menu = document.querySelector<HTMLDetailsElement>('.taalkeuze');
  if (!menu) return;
  menu.addEventListener('click', (e) => {
    const keuze = (e.target as Element).closest<HTMLAnchorElement>('a[data-taal]');
    if (!keuze) return;
    bewaar('taal', keuze.dataset.taal!);
    // Een foto die open staat, blijft open in de andere taal.
    if (location.hash) keuze.href = keuze.href.split('#')[0] + location.hash;
    else onthoudTaalplek(keuze);
  });
}

/** Het eerste ijkpunt in beeld, en hoe ver het onder de bovenrand staat. Niets bovenaan de pagina. */
function ijkpunt() {
  if (scrollY < innerHeight / 3) return;
  const grens = balkOnder();
  const punten = [...document.querySelectorAll(IJKPUNTEN)];
  const n = punten.findIndex((el) => el.getBoundingClientRect().bottom > grens + 4);
  if (n < 0) return;
  return { n, dy: punten[n].getBoundingClientRect().top };
}

/** Wie halverwege een pagina van taal wisselt, komt op dezelfde plek uit: het eerste ijkpunt in beeld. */
function onthoudTaalplek(keuze: HTMLAnchorElement) {
  const punt = ijkpunt();
  if (!punt) return;
  try {
    sessionStorage.setItem('taalplek', JSON.stringify({ pad: keuze.pathname, ...punt }));
  } catch {
    // Geen opslag: dan bovenaan, zoals voordien.
  }
}

/** Gezet door zetTaalplek: dan houdt startPlek zich erbuiten. */
let plekGezet = false;

function zetTaalplek() {
  let plek: { pad?: string; n?: number; dy?: number } | null = null;
  try {
    plek = JSON.parse(sessionStorage.getItem('taalplek') ?? 'null');
    sessionStorage.removeItem('taalplek');
  } catch {
    return;
  }
  if (!plek || plek.pad !== location.pathname || location.hash || typeof plek.n !== 'number') return;
  plekGezet = true;
  herstelPlek(plek.n, plek.dy ?? 0);
}

/**
 * Terug op een pagina (terugknop, vooruitknop of herladen): op dezelfde plek uitkomen, ook als de
 * foto's in rijen de pagina intussen anders schikten dan de browser onthield. Per pagina in deze
 * sessie, met hetzelfde ijkpunt als bij het wisselen van taal. Een nieuw bezoek begint gewoon bovenaan.
 */
function startPlek() {
  const sleutel = `plek:${location.pathname}${location.search}`;
  addEventListener('pagehide', () => {
    try {
      const punt = ijkpunt();
      if (punt) sessionStorage.setItem(sleutel, JSON.stringify(punt));
      else sessionStorage.removeItem(sleutel);
    } catch {
      // Geen opslag: dan doet de browser het zelf, zoals voordien.
    }
  });
  const soort = (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type;
  if (plekGezet || location.hash || (soort !== 'back_forward' && soort !== 'reload')) return;
  let plek: { n?: number; dy?: number } | null = null;
  try {
    plek = JSON.parse(sessionStorage.getItem(sleutel) ?? 'null');
  } catch {
    return;
  }
  if (!plek || typeof plek.n !== 'number') return;
  // Wij zetten de plek: de browser moet er niet later nog overheen springen.
  history.scrollRestoration = 'manual';
  herstelPlek(plek.n, plek.dy ?? 0);
}

/** Zet ijkpunt n weer op dy onder de bovenrand, en nog eens als de pagina nog verschuift. */
function herstelPlek(n: number, dy: number) {
  const zet = () => {
    const el = document.querySelectorAll(IJKPUNTEN)[n];
    if (el) scrollTo({ top: scrollY + el.getBoundingClientRect().top - dy, behavior: 'instant' });
  };
  zet();
  // Foto's in rijen en lettertypes kunnen de pagina nog verschuiven: nog eens zetten, tenzij de
  // bezoeker intussen zelf scrolt.
  let zelf = false;
  for (const soort of ['wheel', 'touchstart', 'keydown', 'pointerdown'])
    addEventListener(soort, () => (zelf = true), { once: true, passive: true });
  requestAnimationFrame(() => !zelf && zet());
  addEventListener('load', () => !zelf && zet(), { once: true });
}

/** Begrippen en posities: de letter waar je nu bent, staat aangeduid in de balk A tot Z. */
function startLetters() {
  const balk = document.querySelector<HTMLElement>('.letters');
  const rij = balk?.querySelector<HTMLElement>('.rij');
  if (!balk || !rij) return;
  const links = new Map([...balk.querySelectorAll<HTMLAnchorElement>('a[data-letter]')].map((a) => [a.dataset.letter!, a]));
  const begrippen = [...document.querySelectorAll<HTMLElement>('.begrippen > div[data-letter], .az > section[data-letter]')];
  let nu: HTMLAnchorElement | undefined;
  const kies = () => {
    const vast = balk.getBoundingClientRect();
    // Pas als de balk blijft plakken; daarvoor ben je nog niet in de lijst.
    let huidig: HTMLElement | undefined;
    if (vast.top <= balkOnder() + 1)
      for (const b of begrippen) {
        if (b.getBoundingClientRect().top > vast.bottom + 8) break;
        huidig = b;
      }
    const a = huidig && links.get(huidig.dataset.letter!);
    if (a === nu) return;
    nu?.removeAttribute('aria-current');
    a?.setAttribute('aria-current', 'true');
    nu = a;
    // Op een telefoon schuift de rij mee, zodat de letter in beeld blijft.
    if (a) rij.scrollTo({ left: a.offsetLeft - rij.clientWidth / 2 + a.offsetWidth / 2, behavior: rustig() ? 'instant' : 'smooth' });
  };
  let wacht = false;
  addEventListener(
    'scroll',
    () => {
      if (wacht) return;
      wacht = true;
      requestAnimationFrame(() => {
        wacht = false;
        kies();
      });
    },
    { passive: true },
  );
  kies();
}

/**
 * Een rij die opzij schuift (A tot Z, het kruimelpad op een telefoon) vervaagt aan de kant waar er
 * nog meer staat: zo zie je dat er te schuiven valt. data-meer zegt welke kant (site.css).
 */
function startRanden() {
  const route = document.querySelector<HTMLElement>('.route ol');
  const rijen = [document.querySelector<HTMLElement>('.letters .rij'), route].filter((r): r is HTMLElement => Boolean(r));
  for (const rij of rijen) {
    const kijk = () => {
      const rest = rij.scrollWidth - rij.clientWidth - rij.scrollLeft;
      const kanten = [rij.scrollLeft > 1 && 'links', rest > 1 && 'rechts'].filter(Boolean).join(' ');
      if (kanten) rij.dataset.meer = kanten;
      else delete rij.dataset.meer;
    };
    rij.addEventListener('scroll', kijk, { passive: true });
    new ResizeObserver(kijk).observe(rij);
  }
  // Het kruimelpad begint aan het eind: de pagina waar je bent, staat in beeld.
  if (route && route.scrollWidth > route.clientWidth) route.scrollLeft = route.scrollWidth;
}

/**
 * Koppen in de pagina worden opgespoten zodra ze voor het eerst in beeld scrollen, één keer. Wat bij
 * het laden al in beeld staat, blijft gewoon staan; zonder JavaScript of beweging zijn ze er meteen.
 */
function startKoppen() {
  if (rustig()) return;
  const kijker = new IntersectionObserver(
    (items) => {
      for (const { isIntersecting, target } of items) {
        if (!isIntersecting) continue;
        kijker.unobserve(target);
        target.classList.replace('spuit-wacht', 'spuit');
        target.addEventListener('animationend', () => target.classList.remove('spuit'), { once: true });
      }
    },
    { rootMargin: '0px 0px -12% 0px' },
  );
  for (const kop of document.querySelectorAll<HTMLElement>('main h2')) {
    if (kop.closest('.onzichtbaar, [hidden], dialog') || kop.classList.contains('onzichtbaar')) continue;
    if (kop.getBoundingClientRect().top < innerHeight) continue;
    kop.classList.add('spuit-wacht');
    kijker.observe(kop);
  }
}

/**
 * Een dun streepje onder de balk als een nieuwe pagina even op zich laat wachten (een trage
 * verbinding op het strand). Pas na 0,3 s: een vlotte pagina toont het nooit.
 */
function startLaadstreep() {
  const streep = document.createElement('div');
  streep.className = 'laadstreep';
  streep.hidden = true;
  streep.setAttribute('aria-hidden', 'true');
  document.body.append(streep);
  let klok: ReturnType<typeof setTimeout> | undefined;
  // Op window: de klik komt hier pas na de scripts die hem zelf afhandelen (een foto, het zoekvenster).
  addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element).closest?.<HTMLAnchorElement>('a[href]');
    if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download') || a.origin !== location.origin) return;
    // Enkel een anker op dezelfde pagina: er laadt niets.
    if (a.pathname === location.pathname && a.search === location.search) return;
    clearTimeout(klok);
    klok = setTimeout(() => (streep.hidden = false), 300);
  });
  // Terug naar deze pagina (ook uit het geheugen van de browser): geen streep.
  addEventListener('pageshow', () => {
    clearTimeout(klok);
    streep.hidden = true;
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
    // De letterkoppen van A tot Z (.az) niet: de balk met letters bovenaan doet dat al.
    if (el.closest('.onzichtbaar, [hidden], dialog, .az') || el.classList.contains('onzichtbaar')) continue;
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

/**
 * De stempel op de archiefkaart komt neer zodra hij in beeld is (stempel.css). Zonder JavaScript,
 * of voor wie minder beweging wil, staat hij er meteen.
 */
function startStempels() {
  const kaarten = [...document.querySelectorAll<HTMLElement>('.archiefkaart')].filter((k) => k.querySelector('.stempel'));
  if (!kaarten.length || rustig()) return;
  const kijker = new IntersectionObserver(
    (items) => {
      for (const { isIntersecting, target } of items) {
        if (!isIntersecting) continue;
        kijker.unobserve(target);
        target.closest('.archiefkaart')!.classList.replace('wacht', 'gestempeld');
      }
    },
    // Helemaal in beeld, en niet net onderaan het scherm: dan zie je hem ook neerkomen.
    { threshold: 1, rootMargin: '0px 0px -15% 0px' },
  );
  for (const kaart of kaarten) {
    kaart.classList.add('wacht');
    kijker.observe(kaart.querySelector('.stempel')!);
  }
}

/**
 * Is de grote titel van een pagina weggescrold, dan staat ze klein in de balk, zodat je weet waar
 * je bent. Niet op de startpagina: daar staat de naam van de site al in de balk.
 */
function startBalktitel() {
  const balk = document.querySelector<HTMLElement>('.balk');
  const h1 = document.querySelector<HTMLElement>('header.wand:not(.start) h1');
  const omhoog = balk?.querySelector('.omhoog');
  if (!balk || !h1 || !omhoog) return;
  const titel = document.createElement('span');
  titel.className = 'balk-titel';
  // Schermlezers hebben de titel al: de h1.
  titel.setAttribute('aria-hidden', 'true');
  titel.lang = h1.lang;
  titel.textContent = h1.textContent!.trim();
  omhoog.after(titel);
  const hoogte = balk.offsetHeight;
  new IntersectionObserver(
    ([{ isIntersecting, boundingClientRect }]) => {
      balk.classList.toggle('met-titel', !isIntersecting && boundingClientRect.top < hoogte);
    },
    { rootMargin: `-${hoogte}px 0px 0px 0px` },
  ).observe(h1);
}

import {
  AttributionControl,
  LngLat,
  LngLatBounds,
  Map as Kaart,
  Marker,
  NavigationControl,
  Popup,
  setWorkerUrl,
  type LngLatBoundsLike,
} from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import beton from '../assets/beton-glad.webp';
import { BETON, huidigThema, kleuren, stijl } from './kaartstijl';
import { tekens } from './kaarttekens';

setWorkerUrl(workerUrl);

interface Positie {
  pad: string;
  titel: string;
  type: string;
  ouder?: string;
  foto?: string;
  toestand?: string;
  toegang?: string;
  sector?: string;
  /** Slugs van de bunkertypes. */
  bunkers?: string[];
}
type Punt = GeoJSON.Feature<GeoJSON.Point, Positie>;

/**
 * Alle posities staan altijd op de kaart, nooit samengevat in een getal. Uitgezoomd zijn de tekens
 * klein, zodat ze langs de kust naast elkaar passen; ze groeien mee tot hun volle maat.
 */
const KLEIN = { zoom: 7, schaal: 0.45 };
const VOL = { zoom: 12, schaal: 1 };
const schaalBij = (zoom: number) => {
  const deel = Math.min(1, Math.max(0, (zoom - KLEIN.zoom) / (VOL.zoom - KLEIN.zoom)));
  return KLEIN.schaal + deel * (VOL.schaal - KLEIN.schaal);
};
/** Zo ver (in pixels) mag een klik of tik naast een teken vallen. */
const RAAK = 22;

const plekVan = (punt: Punt) => punt.geometry.coordinates as [number, number];

/** Vult {naam} in een tekst. */
const vul = (tekst: string, waarden: Record<string, string | number>) =>
  tekst.replace(/\{(\w+)\}/g, (_, k: string) => String(waarden[k] ?? ''));

export async function maakKaart(vlak: HTMLElement) {
  const { bron, grenzen, onder, vol, exact, taal, thuis } = vlak.dataset;
  // De teksten van de kaart, en de waarden van toestand en toegang, in de taal van de pagina.
  const teksten = JSON.parse(vlak.dataset.teksten!) as Record<string, string>;
  const keuzesVertaald = JSON.parse(vlak.dataset.keuzes!) as Record<string, string>;
  const href = (p: Positie) => `${thuis}${p.pad.split('/').map(encodeURIComponent).join('/')}/`;
  const [alle, betonBeeld] = await Promise.all([
    haal(bron!).then((r) => r.json() as Promise<GeoJSON.FeatureCollection<GeoJSON.Point, Positie>>),
    haal(beton.src).then((r) => r.blob()).then(createImageBitmap),
  ]);
  const takken: string[] = JSON.parse(onder!);
  const punten = alle.features.filter(({ properties: { pad } }) =>
    takken.some((tak) => pad === tak || (exact === undefined && pad.startsWith(`${tak}/`))),
  );
  let gekozen = punten;

  vlak.replaceChildren();
  const kaart = new Kaart({
    container: vlak,
    style: stijl(taal!, huidigThema()),
    bounds: JSON.parse(grenzen!) as LngLatBoundsLike,
    fitBoundsOptions: { padding: 56, maxZoom: 12 },
    minZoom: 3,
    maxZoom: 17,
    attributionControl: false,
    dragRotate: false,
    pitchWithRotate: false,
    touchPitch: false,
    // Op een gewone pagina mag de kaart het scrollen niet vasthouden.
    cooperativeGestures: vol === undefined,
    locale: teksten,
  });
  // Een ander thema: enkel de kleuren veranderen.
  const kleur = () => {
    if (!kaart.isStyleLoaded()) return;
    for (const [laag, verf] of Object.entries(kleuren(huidigThema())))
      for (const [eigenschap, waarde] of Object.entries(verf)) kaart.setPaintProperty(laag, eigenschap, waarde);
  };
  document.addEventListener('thema', kleur);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', kleur);
  kaart.touchZoomRotate.disableRotation();
  kaart.addControl(new AttributionControl({ compact: false }), 'bottom-right');
  kaart.addControl(new NavigationControl({ showCompass: false }), 'top-right');
  // De kaart draait niet: het noorden is altijd boven. Een pijl zoals op een stafkaart.
  const noord = document.createElement('div');
  noord.className = 'noordpijl';
  noord.setAttribute('aria-hidden', 'true');
  noord.innerHTML = '<svg viewBox="0 0 24 36"><path class="licht" d="M12 2 4 26l8-5z"/><path class="donker" d="M12 2l8 24-8-5z"/><text x="12" y="35">N</text></svg>';
  vlak.append(noord);

  kaart.once('style.load', () => {
    kaart.addImage(BETON, betonBeeld, { pixelRatio: 2 });
    for (const punt of punten)
      markeringen.set(punt.properties.pad, new Marker({ element: positie(punt) }).setLngLat(plekVan(punt)).addTo(kaart));
    toonMarkeringen();
    kaart.on('move', toonMarkeringen);
    kaart.on('resize', toonMarkeringen);
    // Naast een teken geklikt of getikt: de dichtste positie, want uitgezoomd zijn de tekens klein.
    kaart.on('click', ({ point }) => {
      const [dichtste] = gekozen
        .map((punt) => ({ punt, ver: kaart.project(plekVan(punt)).dist(point) }))
        .sort((a, b) => a.ver - b.ver);
      if (dichtste && dichtste.ver <= RAAK) open(dichtste.punt);
      else venster.remove();
    });
    // Het zoekvenster mag nu posities op deze kaart tonen (zie zoeken.ts).
    if (vol !== undefined) {
      vlak.dataset.klaar = '';
      // Via "Toon op de kaart" op de pagina van een positie: /kaart/?positie=<pad>.
      const gevraagd = new URLSearchParams(location.search).get('positie');
      if (gevraagd) vliegNaar(gevraagd);
    }
  });

  // Een keuze in het zoekvenster: erheen vliegen en het venster van de positie openen.
  if (vol !== undefined)
    document.addEventListener('naar-positie', (e) => {
      const { pad, href: adres } = (e as CustomEvent<{ pad: string; href: string }>).detail;
      if (!vliegNaar(pad, true)) location.assign(adres);
    });

  /** Vliegt naar een positie en opent haar venster. Onwaar als de positie niet op de kaart staat. */
  function vliegNaar(pad: string, focus = false) {
    const punt = alle.features.find((f) => f.properties.pad === pad);
    if (!punt) return false;
    const plek = plekVan(punt);
    venster.remove();
    // Rustig uitzoomen, overvliegen en weer inzoomen; nooit langer dan drie seconden, ook niet van
    // de ene kant van de kust naar de andere. MapLibre springt meteen bij prefers-reduced-motion.
    kaart.flyTo({ center: plek, zoom: Math.max(kaart.getZoom(), 16), speed: 1.1, curve: 1.42, maxDuration: 3000 });
    naBeweging(() => {
      // Onderweg onderbroken (gesleept, een ander teken of een andere zoekopdracht): dan niet meer openen.
      if (kaart.getCenter().distanceTo(LngLat.convert(plek)) > 5) return;
      // Even landen: eerst licht de markering op, dan pas komt het venster erboven.
      lichtOp(pad);
      setTimeout(
        () => {
          venster.setLngLat(plek).setDOMContent(inhoud(punt.properties)).addTo(kaart);
          pasVensterIn();
          if (focus) venster.getElement().querySelector('a')?.focus({ preventScroll: true });
        },
        rustig() ? 0 : 220,
      );
    });
    return true;
  }

  const rustig = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** Doet iets zodra de kaart stilstaat. Bij prefers-reduced-motion springt ze en staat ze al stil. */
  function naBeweging(doe: () => void) {
    if (kaart.isMoving()) kaart.once('moveend', doe);
    else doe();
  }

  /** De markering van een positie licht even op, zodat het oog haar vindt. */
  function lichtOp(pad: string) {
    const el = markeringen.get(pad)?.getElement();
    if (!el || el.hidden || rustig()) return;
    el.classList.remove('oplichten');
    void el.offsetWidth;
    el.classList.add('oplichten');
    el.addEventListener('animationend', () => el.classList.remove('oplichten'), { once: true });
  }

  /**
   * Met de muis over een positie in een lijst op dezelfde pagina: als de kaart in beeld is, glijdt
   * ze erheen en licht de markering even op. Enkel met een muis: een tik opent gewoon de pagina.
   */
  if (vol === undefined) {
    let klok: ReturnType<typeof setTimeout> | undefined;
    let vorige = '';
    document.addEventListener('pointerover', (e) => {
      if (e.pointerType !== 'mouse') return;
      const rij = (e.target as Element).closest<HTMLAnchorElement>('.planken a[data-pad]');
      if (!rij || rij.dataset.pad === vorige) return;
      vorige = rij.dataset.pad!;
      clearTimeout(klok);
      // Even wachten: wie met de muis over de lijst schuift, laat de kaart niet alle kanten op vliegen.
      klok = setTimeout(() => toonUitLijst(rij.dataset.pad!), 150);
    });
  }

  function toonUitLijst(pad: string) {
    const r = vlak.getBoundingClientRect();
    if (r.bottom < 60 || r.top > innerHeight - 60) return;
    const punt = gekozen.find((f) => f.properties.pad === pad);
    if (!punt) return;
    venster.remove();
    // Dichtbij genoeg om de plek te herkennen.
    kaart.easeTo({ center: plekVan(punt), zoom: Math.max(kaart.getZoom(), 15.5), duration: 700 });
    kaart.once('idle', () => lichtOp(pad));
  }

  const bediening = vlak.parentElement!.querySelector<HTMLElement>('.kaart-bediening')!;
  const stand = bediening.querySelector<HTMLElement>('.kaart-stand')!;
  const keuzes = [...bediening.querySelectorAll<HTMLSelectElement>('[data-filter]')];
  bediening.hidden = false;

  // Een browser kan een eerdere keuze onthouden na "terug".
  for (const keuze of keuzes) {
    keuze.value = '';
    keuze.addEventListener('change', filter);
  }
  bediening.querySelector('[data-dichtbij]')!.addEventListener('click', toonDichtbij);

  function filter() {
    // Het veld "bunker" heeft een lijst (bunkers), "foto" kijkt of er een is, de andere zijn één waarde.
    const past = (p: Positie, veld: string, waarde: string) =>
      veld === 'bunker'
        ? (p.bunkers ?? []).includes(waarde)
        : veld === 'foto'
          ? (p.foto ? 'ja' : 'nee') === waarde
          : p[veld as 'toestand' | 'toegang' | 'sector' | 'type'] === waarde;
    gekozen = punten.filter(({ properties }) =>
      keuzes.every((k) => !k.value || past(properties, k.dataset.filter!, k.value)),
    );
    venster.remove();
    ik?.remove();
    toonMarkeringen();
    stand.textContent = keuzes.some((k) => k.value)
      ? gekozen.length
        ? vul(teksten.gefilterd, { n: gekozen.length, van: punten.length })
        : teksten.geenKeuze
      : '';
  }

  let ik: Marker | undefined;

  /** Zoekt de positie die het dichtst bij de bezoeker ligt, binnen de gekozen filters. */
  function toonDichtbij() {
    if (!gekozen.length) return;
    stand.textContent = teksten.zoekLocatie;
    if (!navigator.geolocation) return geenLocatie();
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        // De filters kunnen intussen veranderd zijn.
        if (!gekozen.length) return;
        const hier = new LngLat(coords.longitude, coords.latitude);
        const [{ punt, meter }] = gekozen
          .map((punt) => ({
            punt,
            meter: hier.distanceTo(LngLat.convert(plekVan(punt))),
          }))
          .sort((a, b) => a.meter - b.meter);

        ik?.remove();
        const stip = document.createElement('div');
        stip.className = 'ik';
        stip.setAttribute('role', 'img');
        stip.setAttribute('aria-label', teksten.uwLocatie);
        ik = new Marker({ element: stip }).setLngLat(hier).addTo(kaart);

        const naam = document.createElement('a');
        naam.href = href(punt.properties);
        naam.textContent = punt.properties.titel;
        stand.replaceChildren(teksten.dichtstbij, naam, vul(teksten.op, { afstand: afstand(meter, taal!) }));
        kaart.fitBounds(
          new LngLatBounds(hier, hier).extend(plekVan(punt)),
          { padding: 70, maxZoom: 14 },
        );
      },
      geenLocatie,
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 60_000 },
    );
  }

  function geenLocatie(fout?: GeolocationPositionError) {
    stand.textContent =
      fout?.code === 1
        ? teksten.geenToestemming
        : teksten.geenLocatie;
  }

  /** De markering van elke positie, op pad. */
  const markeringen = new Map<string, Marker>();

  /**
   * Geeft de tekens de maat die bij de zoom past. Wat weggefilterd is of buiten beeld ligt, gaat uit:
   * anders springt wie met de tabtoets werkt naar markeringen die niet te zien zijn.
   */
  function toonMarkeringen() {
    vlak.style.setProperty('--schaal', schaalBij(kaart.getZoom()).toFixed(3));
    const { clientWidth, clientHeight } = kaart.getContainer();
    // Een half teken op volle maat: verder ligt het helemaal buiten beeld.
    const rand = 14;
    const blijft = new Set(gekozen.map((punt) => punt.properties.pad));
    for (const [pad, marker] of markeringen) {
      const { x, y } = kaart.project(marker.getLngLat());
      const inBeeld = x > -rand && y > -rand && x < clientWidth + rand && y < clientHeight + rand;
      const el = marker.getElement();
      el.hidden = !inBeeld || !blijft.has(pad);
      // Verborgen stopt de animatie zonder animationend: anders licht het teken later opnieuw op.
      if (el.hidden) el.classList.remove('oplichten');
    }
  }

  function positie(punt: Punt) {
    const { titel, type } = punt.properties;
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'positie';
    el.setAttribute('aria-label', vul(teksten.details, { naam: titel }));
    el.innerHTML = tekens[type] ?? '';
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      open(punt);
    });
    return el;
  }

  /** Opent het venster van een positie. */
  function open(punt: Punt) {
    const plek = plekVan(punt);
    venster.setLngLat(plek).setDOMContent(inhoud(punt.properties)).addTo(kaart);
    // De kaart glijdt naar de positie, iets onder het midden: zo past het venster erboven.
    kaart.easeTo({ center: plek, offset: [0, kaart.getContainer().clientHeight * 0.22], duration: 550, easing: zacht });
    naBeweging(pasVensterIn);
  }

  /** Snel vertrekken en zacht landen, zoals de rest van de site (cubic-bezier 0.2, 0.8, 0.2, 1). */
  const zacht = (t: number) => 1 - (1 - t) ** 3;

  // Altijd boven de markering; pasVensterIn() zorgt dat het in beeld past.
  const venster = new Popup({
    anchor: 'bottom',
    offset: 18,
    maxWidth: '260px',
    className: 'venster',
    // Een klik op de kaart regelen we zelf: die kan ook een ander venster openen.
    closeOnClick: false,
  });
  // Met de sluitknop gesloten: de focus terug naar het teken. Anders begint de tabtoets weer bovenaan de pagina.
  venster.on('close', () => {
    if (document.activeElement !== document.body) return;
    const plek = venster.getLngLat();
    const punt = gekozen.find((p) => LngLat.convert(plekVan(p)).distanceTo(plek) < 1);
    if (punt) markeringen.get(punt.properties.pad)?.getElement().focus({ preventScroll: true });
  });

  /** Schuift de kaart op als het venster er deels buiten valt. */
  function pasVensterIn() {
    // Intussen gesloten, bijvoorbeeld door een filter.
    if (!venster.isOpen()) return;
    const marge = 12;
    const v = venster.getElement().getBoundingClientRect();
    const k = kaart.getContainer().getBoundingClientRect();
    const x = Math.min(0, v.left - k.left - marge) + Math.max(0, v.right - k.right + marge);
    const y = Math.min(0, v.top - k.top - marge) + Math.max(0, v.bottom - k.bottom + marge);
    if (x || y) kaart.panBy([x, y]);
  }

  function inhoud(positie: Positie) {
    const { titel, ouder, foto, toestand, toegang } = positie;
    const kader = document.createElement('a');
    kader.href = href(positie);
    if (foto) {
      const img = document.createElement('img');
      img.src = foto;
      img.alt = '';
      // Vloeit in zodra ze geladen is (startBeeldenIn in bediening.ts).
      img.className = 'vervaagt';
      kader.append(img);
    }
    const regel = (klasse: string, tekst: string) => {
      const el = document.createElement('span');
      el.className = klasse;
      el.textContent = tekst;
      kader.append(el);
    };
    regel('venster-titel', titel);
    if (ouder) regel('venster-ouder', ouder);
    const gegevens = [toestand, toegang]
      .filter((w): w is string => Boolean(w))
      .map((w) => keuzesVertaald[w] ?? w)
      .join(', ');
    if (gegevens) regel('venster-gegevens', gegevens);
    regel('venster-link', teksten.bekijk);
    return kader;
  }
}

const afstand = (meter: number, taal: string) =>
  meter < 950
    ? `${Math.max(10, Math.round(meter / 10) * 10)} m`
    : `${new Intl.NumberFormat(taal, { maximumFractionDigits: meter < 20_000 ? 1 : 0 }).format(meter / 1000)} km`;

async function haal(adres: string) {
  // no-cache: vraag na of er een nieuwere versie is. Anders blijft een wijziging 10 minuten onzichtbaar.
  const antwoord = await fetch(adres, { cache: 'no-cache' });
  if (!antwoord.ok) throw new Error(`${adres}: ${antwoord.status}`);
  return antwoord;
}

import {
  AttributionControl,
  LngLat,
  LngLatBounds,
  Map as Kaart,
  Marker,
  NavigationControl,
  Popup,
  setWorkerUrl,
  type GeoJSONSource,
  type LngLatBoundsLike,
} from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import beton from '../assets/beton-glad.webp';
import { BETON, stijl } from './kaartstijl';
import { tekens } from './kaarttekens';

setWorkerUrl(workerUrl);

interface Positie {
  pad: string;
  href: string;
  titel: string;
  type: string;
  ouder?: string;
  foto?: string;
  toestand?: string;
  toegang?: string;
}
type Punt = GeoJSON.Feature<GeoJSON.Point, Positie>;

const BRON = 'posities';
const nederlands = {
  'AttributionControl.ToggleAttribution': 'Bronvermelding tonen of verbergen',
  'Map.Title': 'Kaart',
  'NavigationControl.ZoomIn': 'Inzoomen',
  'NavigationControl.ZoomOut': 'Uitzoomen',
  'Popup.Close': 'Sluiten',
  'CooperativeGesturesHandler.WindowsHelpText': 'Houd Ctrl ingedrukt en scrol om te zoomen',
  'CooperativeGesturesHandler.MacHelpText': 'Houd ⌘ ingedrukt en scrol om te zoomen',
  'CooperativeGesturesHandler.MobileHelpText': 'Gebruik twee vingers om de kaart te verplaatsen',
};

export async function maakKaart(vlak: HTMLElement) {
  const { bron, grenzen, onder, vol, exact } = vlak.dataset;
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
    style: stijl(),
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
    locale: nederlands,
  });
  kaart.touchZoomRotate.disableRotation();
  kaart.addControl(new AttributionControl({ compact: false }), 'bottom-right');
  kaart.addControl(new NavigationControl({ showCompass: false }), 'top-right');

  kaart.once('style.load', () => {
    kaart.addImage(BETON, betonBeeld, { pixelRatio: 2 });
    kaart.addSource(BRON, {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: gekozen },
      cluster: true,
      clusterRadius: 46,
      clusterMaxZoom: 15,
    });
    // Onzichtbaar, maar nodig: MapLibre geeft enkel punten terug van een bron met een laag.
    kaart.addLayer({ id: BRON, type: 'circle', source: BRON, paint: { 'circle-opacity': 0 } });
    kaart.on('render', () => {
      if (kaart.isSourceLoaded(BRON)) toonMarkeringen();
    });
  });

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
    gekozen = punten.filter(({ properties }) =>
      keuzes.every((k) => !k.value || properties[k.dataset.filter as 'toestand'] === k.value),
    );
    venster.remove();
    ik?.remove();
    void kaart
      .getSource<GeoJSONSource>(BRON)
      ?.setData({ type: 'FeatureCollection', features: gekozen });
    stand.textContent = keuzes.some((k) => k.value)
      ? gekozen.length
        ? `${gekozen.length} van ${punten.length} posities`
        : 'Geen enkele positie past bij deze keuze.'
      : '';
  }

  let ik: Marker | undefined;

  /** Zoekt de positie die het dichtst bij de bezoeker ligt, binnen de gekozen filters. */
  function toonDichtbij() {
    if (!gekozen.length) return;
    stand.textContent = 'Uw locatie wordt bepaald…';
    if (!navigator.geolocation) return geenLocatie();
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        // De filters kunnen intussen veranderd zijn.
        if (!gekozen.length) return;
        const hier = new LngLat(coords.longitude, coords.latitude);
        const [{ punt, meter }] = gekozen
          .map((punt) => ({
            punt,
            meter: hier.distanceTo(LngLat.convert(punt.geometry.coordinates as [number, number])),
          }))
          .sort((a, b) => a.meter - b.meter);

        ik?.remove();
        const stip = document.createElement('div');
        stip.className = 'ik';
        stip.setAttribute('role', 'img');
        stip.setAttribute('aria-label', 'Uw locatie');
        ik = new Marker({ element: stip }).setLngLat(hier).addTo(kaart);

        const naam = document.createElement('a');
        naam.href = punt.properties.href;
        naam.textContent = punt.properties.titel;
        stand.replaceChildren('Dichtstbij: ', naam, `, op ${afstand(meter)}`);
        kaart.fitBounds(
          new LngLatBounds(hier, hier).extend(punt.geometry.coordinates as [number, number]),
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
        ? 'Uw browser geeft uw locatie niet door. Geef deze site toestemming en probeer opnieuw.'
        : 'Uw locatie kon niet bepaald worden. Probeer het later opnieuw.';
  }

  const inBeeld = new Map<string, Marker>();

  /** Zet voor elk zichtbaar punt en elke groep een HTML-markering, en ruimt de rest op. */
  function toonMarkeringen() {
    const nodig = new Set<string>();
    for (const punt of kaart.querySourceFeatures(BRON)) {
      const { properties } = punt;
      const sleutel = properties.cluster ? `groep-${properties.cluster_id}` : properties.pad;
      if (nodig.has(sleutel)) continue;
      nodig.add(sleutel);
      if (inBeeld.has(sleutel)) continue;
      const plek = (punt.geometry as GeoJSON.Point).coordinates as [number, number];
      const element = properties.cluster
        ? groep(properties.cluster_id, properties.point_count, plek)
        : positie(punt as unknown as Punt, plek);
      inBeeld.set(sleutel, new Marker({ element }).setLngLat(plek).addTo(kaart));
    }
    for (const [sleutel, marker] of inBeeld) {
      if (nodig.has(sleutel)) continue;
      marker.remove();
      inBeeld.delete(sleutel);
    }
  }

  function knop(klasse: string, label: string, bijKlik: () => void) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = klasse;
    el.setAttribute('aria-label', label);
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      bijKlik();
    });
    return el;
  }

  function groep(id: number, aantal: number, plek: [number, number]) {
    const el = knop('groep', `${aantal} posities, inzoomen`, async () => {
      const zoom = await kaart.getSource<GeoJSONSource>(BRON)!.getClusterExpansionZoom(id);
      kaart.easeTo({ center: plek, zoom });
    });
    const getal = document.createElement('span');
    getal.textContent = String(aantal);
    el.append(getal);
    el.dataset.grootte = aantal < 10 ? 'klein' : aantal < 50 ? 'midden' : 'groot';
    return el;
  }

  function positie({ properties }: Punt, plek: [number, number]) {
    const el = knop('positie', `${properties.titel}, details tonen`, () => {
      venster.setLngLat(plek).setDOMContent(inhoud(properties)).addTo(kaart);
      pasVensterIn();
    });
    el.innerHTML = tekens[properties.type] ?? '';
    return el;
  }

  // Altijd boven de markering; pasVensterIn() zorgt dat het in beeld past.
  const venster = new Popup({
    anchor: 'bottom',
    offset: 18,
    maxWidth: '260px',
    className: 'venster',
  });

  /** Schuift de kaart op als het venster er deels buiten valt. */
  function pasVensterIn() {
    const marge = 12;
    const v = venster.getElement().getBoundingClientRect();
    const k = kaart.getContainer().getBoundingClientRect();
    const x = Math.min(0, v.left - k.left - marge) + Math.max(0, v.right - k.right + marge);
    const y = Math.min(0, v.top - k.top - marge) + Math.max(0, v.bottom - k.bottom + marge);
    if (x || y) kaart.panBy([x, y]);
  }

  function inhoud({ titel, ouder, foto, href, toestand, toegang }: Positie) {
    const kader = document.createElement('a');
    kader.href = href;
    if (foto) {
      const img = document.createElement('img');
      img.src = foto;
      img.alt = '';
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
    const gegevens = [toestand, toegang].filter(Boolean).join(', ');
    if (gegevens) regel('venster-gegevens', gegevens);
    regel('venster-link', 'Bekijk deze positie');
    return kader;
  }
}

const afstand = (meter: number) =>
  meter < 950
    ? `${Math.max(10, Math.round(meter / 10) * 10)} m`
    : `${new Intl.NumberFormat('nl', { maximumFractionDigits: meter < 20_000 ? 1 : 0 }).format(meter / 1000)} km`;

async function haal(adres: string) {
  // no-cache: vraag na of er een nieuwere versie is. Anders blijft een wijziging 10 minuten onzichtbaar.
  const antwoord = await fetch(adres, { cache: 'no-cache' });
  if (!antwoord.ok) throw new Error(`${adres}: ${antwoord.status}`);
  return antwoord;
}

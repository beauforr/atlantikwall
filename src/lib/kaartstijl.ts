import type { ExpressionSpecification, StyleSpecification } from 'maplibre-gl';
import letterUrl from '@fontsource/barlow-condensed/files/barlow-condensed-latin-600-normal.woff2?url';
import letterExtUrl from '@fontsource/barlow-condensed/files/barlow-condensed-latin-ext-600-normal.woff2?url';

/** Naam van de betontextuur voor het land; kaart.ts voegt het beeld toe. */
export const BETON = 'beton';

const absoluut = (pad: string) => new URL(pad, location.href).href;

/** De kleuren van de kaart, licht en donker, zoals de rest van de site. */
const PALET = {
  licht: {
    land: '#b5b3ad',
    beton: 1,
    zee: '#191918',
    binnenwater: '#92908a',
    kust: '#dddbd4',
    tekst: '#1d1c1b',
    halo: 'rgba(186,184,178,.9)',
    landnaam: 'rgba(29,28,27,.5)',
  },
  donker: {
    land: '#3a3936',
    beton: 0.22,
    zee: '#0b0b0a',
    binnenwater: '#26302f',
    kust: '#8f8d87',
    tekst: '#dddbd4',
    halo: 'rgba(20,20,19,.85)',
    landnaam: 'rgba(221,219,212,.45)',
  },
};
type Thema = keyof typeof PALET;

/**
 * Wat per thema verschilt, per laag. kaart.ts zet dit opnieuw bij een ander thema, zonder de hele
 * kaart opnieuw te laden.
 */
export function kleuren(thema: Thema): Record<string, Record<string, unknown>> {
  const p = PALET[thema];
  const plaatsnaam = { 'text-color': p.tekst, 'text-halo-color': p.halo };
  return {
    'land-kleur': { 'background-color': p.land },
    land: { 'background-opacity': p.beton },
    meren: { 'fill-color': p.binnenwater },
    rivieren: { 'fill-color': p.binnenwater },
    zee: { 'fill-color': p.zee },
    kustlijn: { 'line-color': p.kust },
    landsgrenzen: { 'line-color': p.tekst },
    landen: { 'text-color': p.landnaam },
    steden: plaatsnaam,
    stadjes: plaatsnaam,
    dorpen: plaatsnaam,
  };
}

/** Het thema van de site: de keuze van de bezoeker, anders dat van het systeem. */
export const huidigThema = (): Thema => {
  const keuze = document.documentElement.dataset.thema;
  if (keuze === 'donker' || keuze === 'licht') return keuze;
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'donker' : 'licht';
};

// Namen in de taal van de pagina, behalve waar die nauwelijks nog gebruikt worden.
const naamIn = (taal: string): ExpressionSpecification => [
  'match',
  ['get', 'name'],
  'Calais',
  'Calais',
  ['coalesce', ['get', `name:${taal}`], ['get', 'name:latin'], ['get', 'name']],
];

const plaats = (
  naam: ExpressionSpecification,
  id: string,
  klasse: string,
  minzoom: number,
  maxzoom: number,
  grootte: [number, number],
  maxRang = 99,
): StyleSpecification['layers'][number] => ({
  id,
  type: 'symbol',
  source: 'osm',
  'source-layer': 'place',
  minzoom,
  maxzoom,
  filter: ['all', ['==', ['get', 'class'], klasse], ['<=', ['coalesce', ['get', 'rank'], 99], maxRang]],
  layout: {
    'text-field': naam,
    'text-font': ['Barlow Condensed'],
    'text-size': ['interpolate', ['linear'], ['zoom'], minzoom, grootte[0], maxzoom, grootte[1]],
    'text-letter-spacing': 0.02,
    'text-max-width': 7,
    'text-padding': 12,
    'symbol-sort-key': ['coalesce', ['get', 'rank'], 99],
  },
  paint: { 'text-halo-width': 1.6 },
});

/** Enkel land, water, kustlijn, landsgrenzen en een paar plaatsnamen, in de kleuren van de site. */
export const stijl = (taal: string, thema: Thema): StyleSpecification => {
  const naam = naamIn(taal);
  const opmaak: StyleSpecification = {
  version: 8,
  'font-faces': {
    'Barlow Condensed': [
      { url: absoluut(letterUrl), 'unicode-range': ['U+0000-00FF', 'U+2000-206F'] },
      { url: absoluut(letterExtUrl), 'unicode-range': ['U+0100-02BA', 'U+1E00-1EFF'] },
    ],
  },
  sources: {
    // De verplichte bronvermelding komt uit deze bron mee en wordt door de kaart getoond.
    osm: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' },
  },
  layers: [
    { id: 'land-kleur', type: 'background', paint: {} },
    { id: 'land', type: 'background', paint: { 'background-pattern': BETON } },
    // Meren en rivieren blijven rustig, zodat zee en kust het beeld bepalen.
    {
      id: 'meren',
      type: 'fill',
      source: 'osm',
      'source-layer': 'water',
      filter: ['match', ['get', 'class'], ['lake', 'dock'], true, false],
      paint: {},
    },
    {
      id: 'rivieren',
      type: 'fill',
      source: 'osm',
      'source-layer': 'water',
      minzoom: 7,
      filter: ['==', ['get', 'class'], 'river'],
      paint: {},
    },
    {
      id: 'zee',
      type: 'fill',
      source: 'osm',
      'source-layer': 'water',
      filter: ['==', ['get', 'class'], 'ocean'],
      paint: {},
    },
    {
      id: 'kustlijn',
      type: 'line',
      source: 'osm',
      'source-layer': 'water',
      filter: ['==', ['get', 'class'], 'ocean'],
      paint: {
        'line-width': ['interpolate', ['linear'], ['zoom'], 4, 0.8, 12, 2],
      },
    },
    // De huidige landsgrenzen, zonder de lijnen die door zee lopen.
    {
      id: 'landsgrenzen',
      type: 'line',
      source: 'osm',
      'source-layer': 'boundary',
      filter: ['all', ['==', ['get', 'admin_level'], 2], ['!=', ['get', 'maritime'], 1]],
      layout: { 'line-join': 'round' },
      paint: {
        'line-opacity': 0.75,
        'line-width': ['interpolate', ['linear'], ['zoom'], 4, 1.1, 12, 2.4],
        'line-dasharray': [6, 2],
      },
    },
    {
      id: 'landen',
      type: 'symbol',
      source: 'osm',
      'source-layer': 'place',
      maxzoom: 8,
      filter: ['==', ['get', 'class'], 'country'],
      layout: {
        'text-field': naam,
        'text-font': ['Barlow Condensed'],
        'text-transform': 'uppercase',
        'text-size': ['interpolate', ['linear'], ['zoom'], 4, 13, 8, 24],
        'text-letter-spacing': 0.22,
        'text-max-width': 8,
      },
      paint: {},
    },
    plaats(naam, 'steden', 'city', 4, 14, [14, 24], 8),
    plaats(naam, 'stadjes', 'town', 8, 15, [13, 20]),
    plaats(naam, 'dorpen', 'village', 11, 17, [13, 18]),
  ],
  };
  // De kleuren van het thema in de lagen zetten.
  const k = kleuren(thema);
  for (const laag of opmaak.layers) Object.assign((laag as { paint: object }).paint, k[laag.id]);
  return opmaak;
};

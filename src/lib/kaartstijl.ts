import type { ExpressionSpecification, StyleSpecification } from 'maplibre-gl';
import letterUrl from '@fontsource/barlow-condensed/files/barlow-condensed-latin-600-normal.woff2?url';
import letterExtUrl from '@fontsource/barlow-condensed/files/barlow-condensed-latin-ext-600-normal.woff2?url';

/** Naam van de betontextuur voor het land; kaart.ts voegt het beeld toe. */
export const BETON = 'beton';

const absoluut = (pad: string) => new URL(pad, location.href).href;
const zee = '#191918';
const binnenwater = '#92908a';
const krijt = '#dddbd4';
const inkt = '#1d1c1b';

// Nederlandse namen, behalve waar die nauwelijks nog gebruikt worden.
const naam: ExpressionSpecification = [
  'match',
  ['get', 'name'],
  'Calais',
  'Calais',
  ['coalesce', ['get', 'name:nl'], ['get', 'name:latin'], ['get', 'name']],
];

const plaats = (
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
  paint: { 'text-color': inkt, 'text-halo-color': 'rgba(186,184,178,.9)', 'text-halo-width': 1.6 },
});

/** Enkel land, water, kustlijn, landsgrenzen en een paar plaatsnamen, in de kleuren van de site. */
export const stijl = (): StyleSpecification => ({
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
    { id: 'land-kleur', type: 'background', paint: { 'background-color': '#b5b3ad' } },
    { id: 'land', type: 'background', paint: { 'background-pattern': BETON } },
    // Meren en rivieren blijven rustig, zodat zee en kust het beeld bepalen.
    {
      id: 'meren',
      type: 'fill',
      source: 'osm',
      'source-layer': 'water',
      filter: ['match', ['get', 'class'], ['lake', 'dock'], true, false],
      paint: { 'fill-color': binnenwater },
    },
    {
      id: 'rivieren',
      type: 'fill',
      source: 'osm',
      'source-layer': 'water',
      minzoom: 7,
      filter: ['==', ['get', 'class'], 'river'],
      paint: { 'fill-color': binnenwater },
    },
    {
      id: 'zee',
      type: 'fill',
      source: 'osm',
      'source-layer': 'water',
      filter: ['==', ['get', 'class'], 'ocean'],
      paint: { 'fill-color': zee },
    },
    {
      id: 'kustlijn',
      type: 'line',
      source: 'osm',
      'source-layer': 'water',
      filter: ['==', ['get', 'class'], 'ocean'],
      paint: {
        'line-color': krijt,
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
        'line-color': inkt,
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
      paint: { 'text-color': 'rgba(29,28,27,.5)' },
    },
    plaats('steden', 'city', 4, 14, [14, 24], 8),
    plaats('stadjes', 'town', 8, 15, [13, 20]),
    plaats('dorpen', 'village', 11, 17, [13, 18]),
  ],
});

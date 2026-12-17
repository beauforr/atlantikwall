import { test } from 'node:test';
import assert from 'node:assert/strict';
import { zoek } from '../src/lib/zoektekst.mjs';

const eenheden = [
  { titel: 'Unterabschnitt Breskens' },
  { titel: 'Stp. Gruppe Breskens' },
  { titel: 'Stp. Gruppe Zeebrügge' },
  { titel: 'K.V. Untergruppe Festung St-Malo' },
  { titel: 'KVA E2', gebied: 'Dieppe' },
  { titel: 'Stp. Gruppe Dieppe' },
  { titel: 'WN 4' },
  { titel: 'WN 42' },
  { titel: 'R621', gebied: 'Bunkertype, Regelbau 621, 2 plaatsen' },
];
const titels = (vraag) => zoek(eenheden, vraag).map((e) => e.titel);

test('negeert accenten, hoofdletters en leestekens', () => {
  assert.deepEqual(titels('zeebrugge'), ['Stp. Gruppe Zeebrügge']);
  assert.deepEqual(titels('ST. MALO'), ['K.V. Untergruppe Festung St-Malo']);
});
test('vindt op het begin van een woord, tijdens het typen', () => {
  assert.deepEqual(titels('bres'), ['Stp. Gruppe Breskens', 'Unterabschnitt Breskens']);
  assert.deepEqual(titels('unter bres'), ['Unterabschnitt Breskens']);
});
test('namen gaan voor gebieden, kort gaat voor lang', () => {
  assert.deepEqual(titels('dieppe'), ['Stp. Gruppe Dieppe', 'KVA E2']);
  assert.deepEqual(titels('wn 4'), ['WN 4', 'WN 42']);
});
test('niets bij een lege of onbekende vraag', () => {
  assert.deepEqual(titels('  '), []);
  assert.deepEqual(titels('xyz'), []);
});
test('vindt een bunkertype, hoe het ook geschreven wordt', () => {
  for (const vraag of ['R621', 'r 621', '621', 'regelbau 621']) {
    assert.deepEqual(titels(vraag), ['R621']);
  }
});

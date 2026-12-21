import { test } from 'node:test';
import assert from 'node:assert/strict';
import { afstand, zoek, zoekBijna } from '../src/lib/zoektekst.mjs';

const eenheden = [
  { titel: 'Unterabschnitt Breskens' },
  { titel: 'Stp. Gruppe Breskens' },
  { titel: 'Stp. Gruppe Zeebrügge' },
  { titel: 'K.V. Untergruppe Festung St-Malo' },
  { titel: 'KVA E2', gebied: 'Dieppe' },
  { titel: 'Stp. Gruppe Dieppe' },
  { titel: 'WN 4' },
  { titel: 'WN 42' },
  { titel: 'R621', soort: 'Bunkertype', gebied: 'Regelbau 621, 2 plaatsen' },
  { titel: 'Infanterie-Regiment 919', soort: 'Troep' },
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

test('bunkertype en bewapening vinden de eenheid, maar na de namen', () => {
  const items = [
    { titel: 'Stp. Adolf', extra: 'R637 sMg 34' },
    { titel: 'R637', gebied: 'Bunkertype' },
  ];
  assert.deepEqual(zoek(items, 'r637').map((e) => e.titel), ['R637', 'Stp. Adolf']);
  assert.deepEqual(zoek(items, 'smg').map((e) => e.titel), ['Stp. Adolf']);
});
test('bijschriften komen na de eenheden', () => {
  const items = [
    { titel: 'Another Tobruk for a Mortar', achter: true },
    { titel: 'Tobruk', gebied: 'WN' },
  ];
  assert.deepEqual(zoek(items, 'tobruk').map((e) => e.titel), ['Tobruk', 'Another Tobruk for a Mortar']);
});
test('ß is ss', () => assert.deepEqual(zoek([{ titel: 'Verschluß' }], 'verschluss').length, 1));

test('afstand telt tikfouten, ook omgewisselde letters', () => {
  assert.equal(afstand('arnika', 'arnika'), 0);
  assert.equal(afstand('arnicka', 'arnika'), 1);
  assert.equal(afstand('zeebrgue', 'zeebrugge', 3), 2);
  assert.equal(afstand('abc', 'xyzxyz', 1), 2);
});
test('zoekBijna vindt namen met een tikfout, maar niet bij korte woorden', () => {
  assert.deepEqual(zoekBijna(eenheden, 'zeebruge').map((e) => e.titel), ['Stp. Gruppe Zeebrügge']);
  assert.deepEqual(zoekBijna(eenheden, 'brskens').map((e) => e.titel), [
    'Stp. Gruppe Breskens',
    'Unterabschnitt Breskens',
  ]);
  assert.deepEqual(zoekBijna(eenheden, 'diepe').map((e) => e.titel), ['Stp. Gruppe Dieppe', 'KVA E2']);
  assert.deepEqual(zoekBijna(eenheden, 'wm 4'), []);
  assert.deepEqual(zoekBijna(eenheden, 'xyzzy'), []);
});

test('markeert het begin van de gevonden woorden', async () => {
  const { markeer } = await import('../src/lib/zoektekst.mjs');
  const deel = (titel, vraag, bijna) => markeer(titel, vraag, bijna).map(([a, b]) => titel.slice(a, b));
  assert.deepEqual(deel('Stp. Gruppe Zeebrügge', 'zeebru'), ['Zeebrü']);
  assert.deepEqual(deel('Stp. Gruppe Breskens', 'gr bres'), ['Gr', 'Bres']);
  assert.deepEqual(deel('Straße 4', 'strass'), ['Straß']);
  assert.deepEqual(deel('Stp. Arnika', 'arnica', true), ['Arnika']);
  assert.deepEqual(deel('WN 42', 'x'), []);
});

test('het soort (bunkertype, troep) is te vinden zoals een gebied', () => {
  assert.deepEqual(titels('troep'), ['Infanterie-Regiment 919']);
  assert.deepEqual(titels('bunkertype'), ['R621']);
  // Een tikfout in het soort telt ook mee.
  assert.deepEqual(zoekBijna(eenheden, 'bunkertpye').map((e) => e.titel), ['R621']);
});

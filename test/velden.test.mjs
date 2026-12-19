import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bunkerSlug, leesBunkertype } from '../src/lib/bunkers.mjs';
import { GEEN_ROUTE, zichtbaar } from '../src/lib/schema.mjs';
import { toegangen, toestanden } from '../src/lib/types.mjs';

const gevallen = {
  621: 'R621',
  R621: 'R621',
  'r 621': 'R621',
  'R.621': 'R621',
  'Regelbau 621': 'R621',
  'regelbau R 612 A': 'R612a',
  L409: 'L409',
  'l 409': 'L409',
  'Vf 2a': 'Vf2a',
  'Ringstand 58c': 'Ringstand 58c',
};
for (const [invoer, naam] of Object.entries(gevallen)) {
  test(`bunkertype "${invoer}" wordt "${naam}"`, () => assert.equal(leesBunkertype(invoer), naam));
}
test('het adres verschilt niet door hoofdletters', () =>
  assert.equal(bunkerSlug('Ringstand 58c'), bunkerSlug('ringstand 58C')));

test('"Niet tonen" haalt enkel de gekozen onderdelen weg', () => {
  const velden = {
    titel: 'WN 1',
    locatie: { lat: 51, lng: 3 },
    toestand: 'Verdwenen',
    bunkers: [{ type: 'R621' }],
    fotos: [{ foto: '/uploads/a.jpg' }],
    infopagina: { tekst: 'x', fotos: [] },
    verberg: ['locatie', 'bunkers', 'infopagina', 'beschrijving'],
  };
  const z = zichtbaar(velden, 'Tekst');
  assert.equal(z.locatie, undefined);
  assert.deepEqual([z.bunkers, z.infopagina, z.tekst], [[], { fotos: [], concept: [] }, '']);
  assert.equal(z.toestand, 'Verdwenen');
  assert.equal(z.fotos.length, 1);
});

test('geen routeknop naar privéterrein of verdwenen posities, ook niet als dat verborgen is', () => {
  const route = (velden) => zichtbaar({ locatie: { lat: 51, lng: 3 }, ...velden }, '').route;
  assert.equal(route({}), true);
  assert.equal(route({ toegang: 'Museum' }), true);
  assert.equal(route({ locatie: undefined }), false);
  assert.equal(route({ verberg: ['locatie'] }), false);
  assert.equal(route({ toestand: 'Verdwenen' }), false);
  assert.equal(route({ toegang: 'Privéterrein', verberg: ['toegang'] }), false);
});
test('GEEN_ROUTE gebruikt waarden die in .pages.yml bestaan', () => {
  for (const t of GEEN_ROUTE.toestand) assert.ok(toestanden.includes(t), t);
  for (const t of GEEN_ROUTE.toegang) assert.ok(toegangen.includes(t), t);
});

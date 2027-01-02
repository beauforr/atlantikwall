import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AFKORTINGEN } from '../src/lib/afkortingen.mjs';
import { landen } from '../src/lib/types.mjs';
import { HERKOMST, herkomst, VLAGGEN } from '../src/lib/vlaggen.mjs';

test('elk land uit .pages.yml en elke letter van herkomst heeft een vlag', () => {
  for (const land of [...landen, ...Object.values(HERKOMST)]) assert.ok(VLAGGEN[land], land);
});
test('de letters met een vlag zijn die van de pagina Afkortingen', () => {
  const letters = AFKORTINGEN.flatMap((g) => g.termen)
    .map(([kort]) => /^\(([a-z])\)$/.exec(kort)?.[1])
    .filter(Boolean);
  assert.deepEqual(letters.sort(), Object.keys(HERKOMST).sort());
});
test('de herkomst van een wapen volgt uit de letter tussen haakjes', () => {
  assert.deepEqual(herkomst('7,5 cm Beutegeschütz (b)'), ['b']);
  assert.deepEqual(herkomst('l. F.H.14/19 (t)'), ['t']);
  // Twee keer hetzelfde land: één vlag.
  assert.deepEqual(herkomst('Panzerkuppel 4,7cm KwK 173 (f) mit MG 311 (f) gekoppelt'), ['f']);
  assert.deepEqual(herkomst('sMg 34'), []);
  assert.deepEqual(herkomst('Pak (x)'), []);
});
test('geen vlag bij een radar: daar is (t) de maker, geen land', () => {
  assert.deepEqual(herkomst('Würzburg Anton Fu.MG 39 (t) D Fu.SE 62'), []);
  assert.deepEqual(herkomst('FuMG 39 (t)'), []);
});

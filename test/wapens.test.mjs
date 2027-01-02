import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WAPENLIJST } from '../src/lib/wapenlijst.mjs';
import { SILHOUETTEN, soortWapen } from '../src/lib/wapens.mjs';

// Geen test hier mag de echte inhoud lezen: de tests draaien vóór elke publicatie, dus dan houdt een nieuw
// wapen van de redacteur de site tegen. Nieuwe schrijfwijzen meldt de controle, als waarschuwing.

test('elk wapen krijgt het juiste silhouet, of geen', () => {
  for (const [wapen, soort] of Object.entries(WAPENLIJST)) assert.equal(soortWapen(wapen), soort, wapen);
});

test('een andere tanktoren of een Würzburg-Riese krijgt niet de verkeerde tekening', () => {
  for (const wapen of ['Panzerturm 3,7 cm KwK 144 (f)', 'Panzerturm Pz II', 'Würzburg-Riese', 'Würzburg Riese', 'Scheinwerfer 200 cm', 'Handscheinwerfer 150 mm']) assert.equal(soortWapen(wapen), undefined, wapen);
});

test('elk soort heeft een tekening', () => {
  for (const soort of new Set(Object.values(WAPENLIJST).filter(Boolean))) assert.ok(SILHOUETTEN[soort]?.length, soort);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { andereNamen } from '../src/lib/plaatsen.mjs';

test('een plaats is te vinden onder haar naam in een andere taal', () => {
  assert.deepEqual(andereNamen('Duinkerke'), ['Dunkerque', 'Dunkirk', 'Dünkirchen']);
  assert.ok(andereNamen('Stp. Molenfuß Ost Dünkirchen').includes('Duinkerke'));
  assert.ok(andereNamen(undefined, 'Gravelines').includes('Grevelingen'));
});
test('Oostduinkerke is Duinkerke niet', () => {
  for (const naam of ['Oostduinkerke', 'Oost-Duinkerke']) assert.ok(!andereNamen(naam).includes('Dunkirk'), naam);
});
test('een onbekende of lege plaats geeft niets', () => assert.deepEqual(andereNamen(undefined, 'Bray-Dunes', ''), []));

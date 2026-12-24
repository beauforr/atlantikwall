import assert from 'node:assert/strict';
import { test } from 'node:test';
import { andereNamen, eenSchrijfwijze } from '../src/lib/plaatsen.mjs';

test('een plaats is te vinden onder haar naam in een andere taal', () => {
  assert.deepEqual(andereNamen('Duinkerke'), ['Dunkerque', 'Dunkirk', 'Dünkirchen']);
  assert.ok(andereNamen('Stp. Molenfuß Ost Dünkirchen').includes('Duinkerke'));
  assert.ok(andereNamen(undefined, 'Gravelines').includes('Grevelingen'));
});
test('Oostduinkerke is Duinkerke niet', () => {
  for (const naam of ['Oostduinkerke', 'Oost-Duinkerke']) assert.ok(!andereNamen(naam).includes('Dunkirk'), naam);
});
test('een onbekende of lege plaats geeft niets', () => assert.deepEqual(andereNamen(undefined, 'Bray-Dunes', ''), []));

test('één schrijfwijze per gemeente: de meest gebruikte, bij gelijke stand de verzorgdste', () => {
  const schrijf = eenSchrijfwijze(['Bray-Dunes', 'Bray Dunes', 'Bray-Dunes', 'zuydcoote', 'Zuydcoote', undefined]);
  assert.equal(schrijf('Bray Dunes'), 'Bray-Dunes');
  assert.equal(schrijf('zuydcoote'), 'Zuydcoote');
  assert.equal(schrijf('Ghyvelde'), 'Ghyvelde');
  assert.equal(schrijf(undefined), undefined);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { maakKoppelaar } from '../src/lib/koppelingen.mjs';

const koppel = maakKoppelaar([
  { woorden: ['Batterie Simon'], href: '/simon/' },
  { woorden: ['Batterie'], href: '/begrippen/#batterie', titel: 'Een groep "kanonnen"' },
  { woorden: ['Tobruk', 'Tobruks'], href: '/begrippen/#tobruk' },
  { woorden: ['R'], href: '/begrippen/#regelbau' },
]);

test('enkel hele woorden, ongeacht hoofdletters', () => {
  assert.equal(koppel('Een tobruk'), 'Een <a class="begrip" href="/begrippen/#tobruk">tobruk</a>');
  assert.equal(koppel('Tobrukachtig'), 'Tobrukachtig');
});
test('per tekst enkel de eerste keer', () =>
  assert.equal(koppel('Tobruk en Tobruks').match(/<a /g).length, 1));
test('de langste naam gaat voor', () =>
  assert.match(koppel('Leitstand voor de Batterie Simon'), /href="\/simon\/">Batterie Simon</));
test('titel wordt ge-escaped', () => assert.match(koppel('Batterie'), /title="Een groep &quot;kanonnen&quot;"/));
test('niet in een link, een kop of naar de pagina zelf', () => {
  assert.equal(koppel('<a href="/x">Tobruk</a>'), '<a href="/x">Tobruk</a>');
  assert.equal(koppel('<h2>Tobruk</h2>'), '<h2>Tobruk</h2>');
  assert.equal(koppel('Tobruk', { niet: '/begrippen/#tobruk' }), 'Tobruk');
});
test('woorden van één letter worden niet gelinkt', () => assert.equal(koppel('R 622'), 'R 622'));
test('Franse apostrof splitst woorden', () =>
  assert.match(koppel('l’Tobruk'), /l’<a class="begrip"/));

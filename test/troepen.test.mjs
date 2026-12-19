import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bundelTroepen, paginaNamen, troepSleutel, troepSlug } from '../src/lib/troepen.mjs';

test('schrijfwijzen van dezelfde eenheid zijn één sleutel', () => {
  assert.equal(troepSleutel('III./Luftwaffenjäger-Regiment 35'), troepSleutel('III./ Luftwaffenjäger-Rgt. 35'));
  assert.equal(troepSleutel('18. Luftwaffen-Feld-Division'), troepSleutel('18. Luftwaffen – Feld - Div.'));
  assert.notEqual(troepSleutel('304. Inf. Div.'), troepSleutel('182. Inf. Div.'));
});
test('een leesbaar adres', () =>
  assert.equal(troepSlug('III./Luftwaffenjäger-Regiment 35'), 'iii-luftwaffenjager-rgt-35'));
test('een regel staat op de pagina\'s uit "paginas", anders op die van haar eigen naam', () => {
  assert.deepEqual(paginaNamen({ eenheid: 'I./../ 182 Inf. Div.', paginas: ['182. Inf. Div.'] }), ['182. Inf. Div.']);
  assert.deepEqual(paginaNamen({ eenheid: 'Inf. Rgt. 574' }), ['Inf. Rgt. 574']);
});
test('bundelt per eenheid; de meest gebruikte schrijfwijze wordt de naam', () => {
  const v = (eenheid) => ({ positie: eenheid, regel: { eenheid } });
  const [troep, ...rest] = bundelTroepen([
    v('III./Luftwaffenjäger-Regiment 35'),
    v('III./Luftwaffenjäger-Rgt. 35'),
    v('III./Luftwaffenjäger-Regiment 35'),
  ]);
  assert.equal(rest.length, 0);
  assert.equal(troep.naam, 'III./Luftwaffenjäger-Regiment 35');
  assert.equal(troep.vermeldingen.length, 3);
  assert.deepEqual(troep.schrijfwijzen, ['III./Luftwaffenjäger-Regiment 35', 'III./Luftwaffenjäger-Rgt. 35']);
});

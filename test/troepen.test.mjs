import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bundelTroepen, lijkenDubbel, paginaNamen, troepSleutel, troepSlug } from '../src/lib/troepen.mjs';

test('schrijfwijzen van dezelfde eenheid zijn één sleutel', () => {
  assert.equal(troepSleutel('III./Luftwaffenjäger-Regiment 35'), troepSleutel('III./ Luftwaffenjäger-Rgt. 35'));
  assert.equal(troepSleutel('18. Luftwaffen-Feld-Division'), troepSleutel('18. Luftwaffen – Feld - Div.'));
  assert.notEqual(troepSleutel('304. Inf. Div.'), troepSleutel('182. Inf. Div.'));
});
test('voluit en afgekort, en een andere volgorde uit ALIASSEN, zijn één eenheid', () => {
  assert.equal(troepSleutel('3./Res. Gren. Btl. 412'), troepSleutel('3./Reservegrenadierbataillon 412'));
  assert.equal(troepSleutel('1./282 H.K.A.A.'), troepSleutel('1./H.K.A.A. 282'));
  assert.equal(troepSleutel('36 Inf. Rgt.'), troepSleutel('Inf. Rgt. 36'));
  assert.notEqual(troepSleutel('Gren. Rgt. 26'), troepSleutel('Inf. Rgt. 26'));
  assert.notEqual(troepSleutel('2./HKAA 827'), troepSleutel('6./HKAA 1244'));
});
test('het adres van een samengevoegde schrijfwijze blijft bekend, voor de omleiding', () => {
  const v = (eenheid) => ({ positie: eenheid, regel: { eenheid } });
  const [troep] = bundelTroepen([v('Inf. Rgt. 36'), v('36 Inf. Rgt.'), v('Inf. Rgt. 36')]);
  assert.deepEqual([troep.slug, troep.oudeSlugs], ['inf-rgt-36', ['36-inf-rgt']]);
});
test('een verbeterde naam leidt om naar de pagina van nu, tenzij ze opnieuw in gebruik is', () => {
  const v = (eenheid) => ({ positie: eenheid, regel: { eenheid } });
  const [maa] = bundelTroepen([v('M.A.A. 244')]);
  assert.deepEqual([maa.slug, maa.oudeSlugs, maa.schrijfwijzen], ['m-a-a-244', ['8-204-maa'], ['M.A.A. 244']]);
  const slugs = bundelTroepen([v('M.A.A. 244'), v('8./204 MAA')]).map((t) => [t.slug, t.oudeSlugs]);
  assert.deepEqual(slugs, [['m-a-a-244', []], ['8-204-maa', []]]);
});
test('vindt namen die op elkaar lijken, maar niet wat al samengevoegd is', () => {
  assert.deepEqual(lijkenDubbel(['12 Inf. Rgt.', 'Inf. Rgt. 12', 'Inf. Rgt. 13']), [['12 Inf. Rgt.', 'Inf. Rgt. 12']]);
  assert.deepEqual(lijkenDubbel(['36 Inf. Rgt.', 'Inf. Rgt. 36']), []);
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

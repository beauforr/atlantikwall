import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { AFKORTINGEN } from '../src/lib/afkortingen.mjs';
import { bijschriften, conceptIn, kiesTaal, TALEN, vertaald } from '../src/lib/talen.mjs';
import { kenmerken, landen, toegangen, toestanden } from '../src/lib/types.mjs';
import { KAART, KEUZES, TEKSTEN, vertaler } from '../src/lib/vertalingen.mjs';

test('de gekozen taal als die er is', () => {
  assert.equal(kiesTaal(['nl', 'en', 'fr'], 'fr'), 'fr');
  assert.equal(kiesTaal(['nl', 'en', 'fr'], 'nl'), 'nl');
});
test('anders Engels', () => {
  assert.equal(kiesTaal(['en', 'fr'], 'nl'), 'en');
  assert.equal(kiesTaal(['nl', 'en'], 'fr'), 'en');
});
test('anders wat er is, Nederlands vóór Frans', () => {
  assert.equal(kiesTaal(['fr'], 'nl'), 'fr');
  assert.equal(kiesTaal(['nl'], 'en'), 'nl');
  assert.equal(kiesTaal(['nl', 'fr'], 'en'), 'nl');
  assert.equal(kiesTaal([], 'nl'), undefined);
});
test('lege of ontbrekende bijschriften tellen niet', () =>
  assert.deepEqual(bijschriften({ bijschrift: ' ', bijschrift_en: 'Entrance', bijschrift_fr: null }), {
    en: 'Entrance',
  }));

test('vertaald: de tekst, de taal waarin ze staat, en of het een concept is', () => {
  const foto = { bijschrift: 'Ingang', bijschrift_en: 'Entrance', concept: ['bijschrift'] };
  assert.deepEqual(vertaald(foto, 'bijschrift', 'nl'), { tekst: 'Ingang', taal: 'nl', concept: true });
  assert.deepEqual(vertaald(foto, 'bijschrift', 'fr'), { tekst: 'Entrance', taal: 'en', concept: false });
  assert.equal(vertaald({}, 'bijschrift', 'nl'), undefined);
});

test('conceptIn: enkel een concept dat de bezoeker in zijn taal ziet, telt', () => {
  const foto = { bijschrift: 'Ingang', bijschrift_en: 'Entrance', concept: ['bijschrift'] };
  assert.ok(conceptIn([[undefined, 'tekst'], [foto, 'bijschrift']], 'nl'));
  assert.ok(!conceptIn([[foto, 'bijschrift']], 'en'));
  assert.ok(!conceptIn([], 'nl'));
});

test('elke tekst van de site bestaat in elke taal', () => {
  for (const [sleutel, waarden] of Object.entries(TEKSTEN)) {
    for (const taal of TALEN) {
      assert.ok(waarden[taal] !== undefined, `${sleutel} ontbreekt in ${taal}`);
      assert.equal(typeof waarden[taal], typeof waarden.nl, `${sleutel} in ${taal}`);
    }
  }
});
test('de kaart heeft dezelfde teksten in elke taal', () => {
  const sleutels = Object.keys(KAART.nl).sort();
  for (const taal of TALEN) assert.deepEqual(Object.keys(KAART[taal]).sort(), sleutels, taal);
});
test('elke keuze uit .pages.yml (toestand, toegang, kenmerk, land) is vertaald', () => {
  assert.ok(kenmerken.length);
  assert.ok(landen.length);
  for (const waarde of [...toestanden, ...toegangen, ...kenmerken, ...landen]) {
    for (const taal of TALEN) assert.ok(KEUZES[waarde]?.[taal], `${waarde} in ${taal}`);
  }
});
test('elke afkorting is in elke taal uitgelegd', () => {
  for (const groep of AFKORTINGEN) {
    for (const taal of TALEN) {
      assert.ok(groep.kop[taal] && groep.uitleg[taal], `${groep.kop.nl} in ${taal}`);
      for (const [kort, , betekenis] of groep.termen) assert.ok(betekenis[taal], `${kort} in ${taal}`);
    }
  }
});
test('vertaler: getallen, datums en onbekende sleutels', () => {
  const t = vertaler('en');
  assert.equal(t('aantalFotos', 1), '1 photo');
  assert.equal(t('aantalFotos', 3), '3 photos');
  assert.equal(t.datum('1941-12-10'), '10 Dec 1941');
  assert.equal(vertaler('fr').keuze('Ruïne'), 'Ruine');
  assert.throws(() => t('bestaatNiet'));
});

test('de velden in .pages.yml en de site gebruiken dezelfde namen', () => {
  const cms = parse(readFileSync('.pages.yml', 'utf8'));
  // Een veld met "component" krijgt de velden van dat onderdeel (de foto's).
  const namen = (velden) =>
    velden.flatMap((v) => {
      const onder = v.fields ?? (v.component && cms.components[v.component].fields) ?? [];
      return [v.name, ...namen(onder)];
    });
  const veld = (collectie) => new Set(namen(cms.content.find((c) => c.name === collectie).fields));
  const eenheden = veld('eenheden');
  for (const v of ['bijschrift', 'bijschrift_en', 'bijschrift_fr', 'tekst_en', 'tekst_fr', 'concept', 'bezetting', 'eenheid', 'van', 'tot', 'opmerking_en', 'embleem', 'bewapening', 'wapen'])
    assert.ok(eenheden.has(v), `eenheden: ${v}`);
  const start = veld('startpagina');
  for (const v of ['titel_en', 'titel_fr', 'ondertitel_en', 'inleiding_en', 'inleiding_fr', 'voettekst', 'voettekst_en', 'voettekst_fr', 'concept'])
    assert.ok(start.has(v), `startpagina: ${v}`);
  const buiten = veld('buiten');
  for (const v of ['titel_en', 'titel_fr', 'land', 'body', 'tekst_en', 'tekst_fr', 'concept', 'foto', 'bijschrift_en', 'volgorde'])
    assert.ok(buiten.has(v), `buiten: ${v}`);
  const begrippen = veld('begrippen');
  for (const v of ['uitleg', 'uitleg_en', 'uitleg_fr', 'ook', 'concept']) assert.ok(begrippen.has(v), `begrippen: ${v}`);
});

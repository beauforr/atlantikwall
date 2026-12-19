import { test } from 'node:test';
import assert from 'node:assert/strict';
import { groepeer } from '../src/lib/fotogroepen.mjs';
import { datum } from '../src/lib/schema.mjs';
import { maakTijdlijn, periode } from '../src/lib/tijd.mjs';
import { vertaler } from '../src/lib/vertalingen.mjs';

test('periode in woorden', () => {
  const t = vertaler('nl');
  assert.equal(periode({ van: '1941-12-10', tot: '1943-02-06' }, t), '10 dec 1941 – 6 feb 1943');
  assert.equal(periode({ van: '1944-06-01' }, t), 'vanaf 1 jun 1944');
  assert.equal(periode({}, t), 'zonder datum');
});
test('tijdlijn: as van het eerste tot het laatste jaar, balken in procent', () => {
  const lijn = maakTijdlijn([
    { naam: 'A', periodes: [{ van: '1942-01-01', tot: '1942-12-31', titel: 'A' }] },
    { naam: 'B', periodes: [] },
  ]);
  assert.deepEqual(lijn.jaren.map((j) => j.jaar), [1942]);
  assert.equal(lijn.rijen[0].balken[0].x, 0);
  assert.equal(Math.round(lijn.rijen[0].balken[0].breed), 100);
  assert.deepEqual(lijn.zonderDatum, [{ naam: 'B', href: undefined }]);
});
test('tijdlijn: zonder einde loopt een balk tot de volgende, of vervaagt', () => {
  const lijn = maakTijdlijn([
    {
      naam: 'A',
      periodes: [
        { van: '1941-12-10', titel: 'eerste' },
        { van: '1944-06-01', titel: 'tweede' },
      ],
    },
  ]);
  const [eerste, tweede] = lijn.rijen[0].balken;
  assert.ok(eerste.open && tweede.open);
  assert.ok(Math.abs(eerste.x + eerste.breed - tweede.x) < 0.01, 'de eerste stopt waar de tweede begint');
  assert.ok(tweede.x + tweede.breed < 100, 'de tweede loopt niet tot het einde van de as');
  assert.equal(maakTijdlijn([{ naam: 'leeg', periodes: [] }]), undefined);
});
test('datums: zoals het CMS bewaart, of zoals iemand ze typt', () => {
  assert.equal(datum.parse('1941-12-10'), '1941-12-10');
  assert.equal(datum.parse('10.12.1941'), '1941-12-10');
  assert.equal(datum.parse(new Date('1944-06-01')), '1944-06-01');
  assert.equal(datum.safeParse('1941-13-45').success, false);
  assert.equal(datum.safeParse('ooit').success, false);
});
test('opeenvolgende foto\'s met hetzelfde bijschrift in elke taal horen samen', () => {
  const g = groepeer([
    { foto: 'a', bijschrift_en: 'Gate' },
    { foto: 'b', bijschrift_en: 'Gate' },
    { foto: 'c', bijschrift_en: 'Gate', bijschrift_fr: 'Porte' },
    { foto: 'd', bijschrift_en: 'Gate' },
  ]);
  assert.deepEqual(g.map((x) => [x.eerste, x.fotos.map((f) => f.foto).join('')]), [
    [1, 'ab'],
    [3, 'c'],
    [4, 'd'],
  ]);
});

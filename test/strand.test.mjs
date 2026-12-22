import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BEELD, branding, golflijn, helmpol, kust, schuimkoppen } from '../src/lib/strand.mjs';

/** De eindpunten van elke C-opdracht, als [x, y]. */
const punten = (d) => [...d.matchAll(/C\S+ \S+ \S+ \S+ (\S+) (\S+)/g)].map(([, x, y]) => [+x, +y]);

test('de tweede helft van een golflijn is de eerste, een beeldbreedte verder: naadloos rond', () => {
  for (const periode of [120, 144, 180]) {
    const lijst = punten(golflijn({ y: 100, periode, hoogte: 4, zaad: periode }));
    const helft = lijst.length / 2;
    assert.equal(lijst.at(-1)[0], 2 * BEELD);
    for (let i = 0; i < helft; i++) {
      assert.deepEqual(lijst[i + helft], [lijst[i][0] + BEELD, lijst[i][1]]);
    }
  }
});

test('niet alle kammen zijn even hoog', () => {
  const lijst = punten(golflijn({ y: 100, periode: 120, hoogte: 4 }));
  const kammen = new Set(lijst.filter(([, y]) => y < 100).map(([, y]) => y));
  assert.ok(kammen.size > 3);
});

test('een periode die niet in het beeld past, is een fout', () => {
  assert.throws(() => golflijn({ y: 100, periode: 130, hoogte: 4 }));
});

test('dicht: de golf is een vlak tot onderaan', () => {
  assert.match(golflijn({ y: 100, periode: 120, hoogte: 4, dicht: true }), /V220 H0 Z$/);
});

test('het schuim herhaalt na een beeldbreedte en staat ook op de naad', () => {
  const groepen = schuimkoppen({ y: 100, periode: 144, hoogte: 4, zaad: 7 });
  assert.equal(groepen.length, 3);
  const midden = (d) => [...d.matchAll(/M\S+ \S+ Q(\S+)/g)].map(([, x]) => +x);
  const alle = groepen.flatMap(midden).sort((a, b) => a - b);
  for (const x of alle.filter((x) => x < BEELD)) assert.ok(alle.includes(x + BEELD), `kam op ${x}`);
  // Niet elke kam breekt.
  assert.ok(alle.length < (2 * BEELD) / 144 + 1);
});

test('geen twee pollen helmgras zijn gelijk', () => {
  const vorm = (zaad) => JSON.stringify(helmpol(0, 0, 1, zaad));
  assert.notEqual(vorm(1), vorm(2));
  assert.equal(vorm(3), vorm(3));
});

test('elke pol heeft gewone en lichte sprieten en een of twee brede bladen', () => {
  for (let zaad = 1; zaad <= 30; zaad++) {
    const pol = helmpol(0, 0, 1, zaad);
    assert.ok(pol.gewoon.length > 0 && pol.licht.length > 0, `pol ${zaad}`);
    const bladen = pol.bladen.match(/Z/g).length;
    assert.ok(bladen === 1 || bladen === 2, `pol ${zaad}: ${bladen} bladen`);
  }
});

test('de waterlijn loopt vloeiend door en volgt de tekening', () => {
  assert.equal(kust(0), 150);
  assert.equal(kust(BEELD / 2), 142);
  assert.equal(kust(BEELD), 146);
  // Buiten het beeld blijft ze op dezelfde hoogte.
  assert.equal(kust(-100), 150);
  assert.ok(Math.abs(kust(719.9) - kust(720.1)) < 0.05);
});

test('een stuk branding begint en eindigt op de waterlijn en loopt niet verder dan zijn diepte', () => {
  for (let zaad = 1; zaad <= 20; zaad++) {
    const { water, spoor, rand, golf, kop } = branding({ x: 600, breedte: 400, diepte: 12, zaad });
    for (const d of [water, spoor, rand, golf, kop]) assert.doesNotMatch(d, /NaN|undefined|Infinity/);
    const lijn = punten(water);
    assert.deepEqual(lijn.at(-1), [800, Math.round(kust(800) * 100) / 100]);
    for (const [x, y] of lijn) {
      assert.ok(y >= kust(x) - 0.01 && y <= kust(x) + 12.01, `zaad ${zaad}: ${x}, ${y}`);
    }
    for (let i = 1; i < lijn.length; i++) assert.ok(lijn[i][0] > lijn[i - 1][0], 'geen lus in de rand');
  }
});

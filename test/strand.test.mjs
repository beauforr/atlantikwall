import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BEELD, golflijn, helmpol, schuimkoppen } from '../src/lib/strand.mjs';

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

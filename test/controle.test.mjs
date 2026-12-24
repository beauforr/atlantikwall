import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import sharp from 'sharp';
import { controleerInhoud } from '../src/lib/controle.mjs';
import { eenheidSchema, schrijfWN } from '../src/lib/schema.mjs';

let wortel;
before(() => (wortel = mkdtempSync(join(tmpdir(), 'controle-'))));
after(() => rmSync(wortel, { recursive: true, force: true }));

/** Controleert een minisite met een geldige AOK plus de gegeven bestanden. */
async function fouten(bestanden) {
  rmSync(join(wortel, 'src'), { recursive: true, force: true });
  rmSync(join(wortel, 'omleidingen.json'), { force: true });
  mkdirSync(join(wortel, 'src/uploads'), { recursive: true });
  const echt = await sharp({ create: { width: 8, height: 8, channels: 3, background: '#888' } })
    .jpeg()
    .toBuffer();
  const alles = {
    'src/content/startpagina.md': '---\ntitel: Test\n---\n',
    'src/content/begrippen.md': '---\nbegrippen: []\n---\n',
    'src/content/eenheden/aok/index.md': '---\ntitel: AOK\ntype: AOK\n---\n',
    'src/uploads/echt.jpg': echt,
    ...bestanden,
  };
  for (const [pad, inhoud] of Object.entries(alles)) {
    mkdirSync(dirname(join(wortel, pad)), { recursive: true });
    writeFileSync(join(wortel, pad), inhoud ?? echt);
  }
  return (await controleerInhoud(wortel)).fouten.map((f) => `${f.waar}: ${f.wat}`);
}
/** Zelfde minisite, maar de waarschuwingen. */
async function waarschuwingen(bestanden) {
  await fouten(bestanden);
  return (await controleerInhoud(wortel)).waarschuwingen.map((f) => `${f.waar}: ${f.wat}`);
}
const wn = (kop, tekst = '') => ({
  'src/content/eenheden/aok/wn/index.md': `---\n${kop}\n---\n${tekst}`,
});

/** Een tak onder de AOK: elk volgend type hangt onder het vorige. */
const tak = (...types) =>
  Object.fromEntries(
    types.map((type, n) => [
      `src/content/eenheden/aok/${types
        .slice(0, n + 1)
        .map((_, i) => `n${i}`)
        .join('/')}/index.md`,
      `---\ntitel: ${type} ${n}\ntype: ${type}\n---\n`,
    ]),
  );

const goed = {
  'enkel naam en type': wn('titel: WN 1\ntype: WN'),
  'leeg gelaten velden': wn(
    "titel: WN 1\ntype: WN\ngebied: ''\nlocatie: ''\nvolgorde: null\nfotos: []\ninfopagina:\n  tekst: ''\n  fotos: []",
  ),
  'alle keuzevelden en bunkertypes': wn(
    'titel: WN 1\ntype: WN\ntoestand: Ruïne\ntoegang: Museum\nbunkers:\n  - type: 621\n  - type: Vf2a\n    aantal: 3',
  ),
  'leeg gelaten keuzevelden': wn(
    "titel: WN 1\ntype: WN\ntoestand: ''\ntoegang: null\nbunkers: []\nverberg: []",
  ),
  'ontbrekende foto in een verborgen onderdeel': wn(
    'titel: WN 1\ntype: WN\nfotos:\n  - foto: /uploads/weg.jpg\nverberg: [fotos]',
  ),
  'namen met bijzondere tekens': Object.fromEntries(
    Object.entries({
      's-gravenhage': "'s Gravenhage",
      'aber-wrac-h': "Aber Wrac'h",
      'großer-bar': 'Großer Bär',
      'œuvre': 'Œuvre',
      'a-b': 'a --- b',
    }).map(([map, titel]) => [
      `src/content/eenheden/aok/${map}/index.md`,
      `---\ntitel: "${titel}"\ntype: WN\n---\n`,
    ]),
  ),
  'zelfde naam op een andere plaats': {
    'src/content/eenheden/b/index.md': '---\ntitel: B\ntype: AOK\n---\n',
    'src/content/eenheden/b/wn/index.md': '---\ntitel: WN 1\ntype: WN\n---\n',
    ...wn('titel: WN 1\ntype: WN'),
  },
  'omleiding naar een verhuisde eenheid': {
    ...wn('titel: WN 1\ntype: WN'),
    'omleidingen.json': '{"oud/wn":"aok/wn"}',
  },
  'foto met een spatie in de naam, in de tekst': {
    ...wn('titel: WN 1\ntype: WN', '![x](</uploads/mijn foto (1).jpg>)'),
    'src/uploads/mijn foto (1).jpg': null,
  },
  'naam die op een getal lijkt': wn('titel: 1944\ntype: WN'),
  'foto in veld en in tekst': wn(
    'titel: WN 1\ntype: WN\nfotos:\n  - foto: /uploads/echt.jpg',
    '![a](/uploads/echt.jpg)',
  ),
  'geplakte Google Maps-link': wn(
    'titel: WN 1\ntype: WN\nlocatie: https://www.google.com/maps/@51.4,3.5,15z',
  ),
  'Stp. Gruppe onder Unterabschnitt onder KVA': tak(
    'KVA',
    'Unterabschnitt',
    'Stp. Gruppe',
    'Stp.',
    'WN',
  ),
  'types zonder vaste rang ertussen': tak(
    'KVA',
    'Verteidigungsbereich',
    'Sector',
    'Stp. Gruppe',
    'WN',
  ),
};
for (const [naam, bestanden] of Object.entries(goed)) {
  test(`aanvaardt: ${naam}`, async () => assert.deepEqual(await fouten(bestanden), []));
}

const fout = {
  'dubbele naam op dezelfde plaats': [
    { ...wn('titel: WN 9\ntype: WN'), 'src/content/eenheden/aok/wn-1/index.md': '---\ntitel: wn  9\ntype: WN\n---\n' },
    /bestaat al op deze plaats \(src\/content\/eenheden\/aok\/wn\/index.md\)/,
  ],
  'mapnaam die geen webadres is': [
    { 'src/content/eenheden/aok/WN 1/index.md': '---\ntitel: WN 1\ntype: WN\n---\n' },
    /mag enkel kleine letters/,
  ],
  'veel te lange naam': [wn(`titel: ${'x'.repeat(120)}\ntype: WN`), /"Naam" mag hoogstens 100 tekens/],
  'afbeelding van een andere site': [
    wn('titel: WN 1\ntype: WN', '![x](https://example.com/a.jpg)'),
    /niet geüpload is \(https:\/\/example.com\/a.jpg\)/,
  ],
  'geplakte afbeelding zonder bestand': [
    wn('titel: WN 1\ntype: WN', '![x](data:image/png;base64,AAAA)'),
    /niet geüpload is\. Verwijder/,
  ],
  'svg met de naam van een png': [
    {
      ...wn('titel: WN 1\ntype: WN\nfotos:\n  - foto: /uploads/nep.png'),
      'src/uploads/nep.png': '<svg xmlns="http://www.w3.org/2000/svg" width="5" height="5"></svg>',
    },
    /in werkelijkheid een svg-bestand/,
  ],
  'omleiding naar een onbestaand adres': [
    { 'omleidingen.json': '{"oud":"aok/weg"}' },
    /omleidingen.json: het nieuwe adres "aok\/weg" bestaat niet/,
  ],
  'omleiding van een bestaand adres': [
    { ...wn('titel: WN 1\ntype: WN'), 'omleidingen.json': '{"aok/wn":"aok"}' },
    /bestaat nog als eenheid/,
  ],
  'lege naam': [wn("titel: ''\ntype: WN"), /"Naam" is verplicht/],
  'onbekend type': [wn('titel: WN 1\ntype: Bunker'), /"Type".*moet een van deze zijn/],
  'omgewisselde coördinaten': [
    wn('titel: WN 1\ntype: WN\nlocatie: 3.54321, 51.40123'),
    /^WN 1 .*"Locatie".*omgewisseld/,
  ],
  'coördinaten buiten het gebied': [
    wn('titel: WN 1\ntype: WN\nlocatie: 40.7, -74.0'),
    /buiten het gebied/,
  ],
  'locatie bij een hogere eenheid': [
    wn('titel: G\ntype: Stp. Gruppe\nlocatie: 51.4, 3.5'),
    /enkel bij Stp., WN of Batterie/,
  ],
  'begrip zonder uitleg': [
    { 'src/content/begrippen.md': '---\nbegrippen:\n  - naam: Festung\n---\n' },
    /"Begrippen › nr. 1 › Uitleg" is verplicht/,
  ],
  'onbekende toestand': [
    wn('titel: WN 1\ntype: WN\ntoestand: Mooi'),
    /"Toestand" moet een van deze zijn/,
  ],
  'lege rij bij bunkertypes': [
    wn('titel: WN 1\ntype: WN\nbunkers:\n  - aantal: 2'),
    /"Bunkertypes › nr. 1 › Type" vul een type in/,
  ],
  'onmogelijk aantal bunkers': [
    wn('titel: WN 1\ntype: WN\nbunkers:\n  - type: R621\n    aantal: 0'),
    /"Bunkertypes › nr. 1 › Aantal" moet minstens 1 zijn/,
  ],
  'onleesbare korte link': [
    wn('titel: WN 1\ntype: WN\nlocatie: https://maps.app.goo.gl/x'),
    /kon niet gelezen worden/,
  ],
  'verwijderde foto': [
    wn('titel: WN 1\ntype: WN\nfotos:\n  - foto: /uploads/weg.jpg'),
    /bestaat niet \(meer\)/,
  ],
  'lege rij bij foto’s': [
    wn('titel: WN 1\ntype: WN\nfotos:\n  - bijschrift: x'),
    /"Foto’s › nr. 1 › Foto" kies een foto/,
  ],
  'verwijderde foto in tekst': [
    wn('titel: WN 1\ntype: WN', '![a](/uploads/weg.jpg)'),
    /bestaat niet \(meer\)/,
  ],
  'verwijderde foto op infopagina': [
    wn('titel: K\ntype: KVA\ninfopagina:\n  fotos:\n    - foto: /uploads/weg.jpg'),
    /bestaat niet \(meer\)/,
  ],
  'beschadigde foto': [
    {
      ...wn('titel: WN 1\ntype: WN\nfotos:\n  - foto: /uploads/nep.jpg'),
      'src/uploads/nep.jpg': 'geen foto',
    },
    /beschadigd/,
  ],
  'kapotte YAML': [wn('titel: [kapot\ntype: WN'), /onleesbaar/],
  'verwijderde bovenliggende eenheid': [
    { 'src/content/eenheden/aok/weg/wn/index.md': '---\ntitel: WN 1\ntype: WN\n---\n' },
    /eenheden\/aok\/weg: deze eenheid is verwijderd/,
  ],
  'hogere eenheid onder een lagere': [
    tak('Stp. Gruppe', 'Unterabschnitt'),
    /^Unterabschnitt 1 .*\(Unterabschnitt\) staat hoger dan Stp. Gruppe .*onder "Stp. Gruppe 0"/,
  ],
  'hogere eenheid onder een lagere, met een niveau ertussen': [
    tak('Stp. Gruppe', 'Sector', 'KVA'),
    /^KVA 2 .*staat hoger dan Stp. Gruppe/,
  ],
  'gereserveerde naam': [
    { 'src/content/eenheden/kaart/index.md': '---\ntitel: Kaart\ntype: AOK\n---\n' },
    /gereserveerd/,
  ],
};
for (const [naam, [bestanden, melding]] of Object.entries(fout)) {
  test(`weigert met uitleg: ${naam}`, async () => {
    const gevonden = await fouten(bestanden);
    assert.equal(gevonden.length, 1, gevonden.join('\n'));
    assert.match(gevonden[0], melding);
  });
}

test('waarschuwt zonder te weigeren: kleine foto, enkel Frans, geen locatie, concepten', async () => {
  const bestanden = wn(
    'titel: WN 1\ntype: WN\nfotos:\n  - foto: /uploads/echt.jpg\n    bijschrift_fr: Entrée\n    concept: [bijschrift_fr]',
  );
  assert.deepEqual(await fouten(bestanden), []);
  const w = await waarschuwingen(bestanden);
  assert.equal(w.length, 5, w.join('\n'));
  assert.match(w.join('\n'), /1 foto is kleiner dan 600 pixels/);
  assert.match(w.join('\n'), /enkel een Frans bijschrift/);
  assert.match(w.join('\n'), /geen locatie/);
  assert.match(w.join('\n'), /1 positie zonder "Gemeente"/);
  assert.match(w.join('\n'), /1 conceptvertaling is nog niet nagekeken/);
});

/** Historische twijfels en dode links: altijd een waarschuwing, nooit een fout. */
const kva = (kop) => ({ 'src/content/eenheden/aok/kva/index.md': `---\ntitel: KVA B\ntype: KVA\n${kop}\n---\n` });
const stp = (kop, tekst = '', map = 'stp') => ({
  [`src/content/eenheden/aok/kva/${map}/index.md`]: `---\ntitel: Stp. ${map}\ntype: Stp.\n${kop}\n---\n${tekst}`,
});
const bezet = (eenheid, van, meer = '') => `  - eenheid: ${eenheid}\n    van: ${van}\n${meer}`;
const twijfels = {
  'onderdeel vóór zijn divisie, via "Op de pagina van"': [
    {
      ...kva(`bezetting:\n${bezet('18. Luftwaffen-Feld-Division', '1944-06-01')}`),
      ...stp(`bezetting:\n${bezet('III/18 Art. Abt.', '1943-01-01', "    paginas: ['18. Luftwaffen-Feld-Division']\n")}`),
    },
    /ligt hier vanaf 1943-01-01, maar haar divisie .* kwam volgens KVA B pas op 1944-06-01/,
  ],
  'Luftwaffenjäger-Regiment 35 vóór de 18. Luftwaffen-Feld-Division': [
    {
      ...kva(`bezetting:\n${bezet('18. Luftwaffen-Feld-Division', '1944-06-01')}`),
      ...stp(`bezetting:\n${bezet('III./Luftwaffenjäger-Regiment 35', '1941-12-10')}`),
    },
    /Klopt de datum\?/,
  ],
  'jaar buiten de oorlog': [stp(`bezetting:\n${bezet('Inf. Rgt. 1', '1914-06-01')}`), /buiten de oorlog/],
  'twee keer dezelfde regel': [
    stp(`bezetting:\n${bezet('Inf. Rgt. 1', '1942-06-01')}${bezet('Inf. Regiment 1', '1942-06-01')}`),
    /staat twee keer/,
  ],
  'troepen die op elkaar lijken': [
    { ...stp(`bezetting:\n${bezet('12 Inf. Rgt.', '1942-06-01')}`), ...stp(`bezetting:\n${bezet('Inf. Rgt. 12', '1942-06-01')}`, '', 'twee') },
    /lijken dezelfde eenheid/,
  ],
  'link naar een pagina die niet bestaat': [stp('', '[weg](/aok/kva/stp-weg/)'), /"\/aok\/kva\/stp-weg\/" in de tekst wijst naar/],
};
for (const [naam, [bestanden, melding]] of Object.entries(twijfels)) {
  test(`waarschuwt zonder te weigeren: ${naam}`, async () => {
    const alles = { ...kva(''), ...bestanden };
    assert.deepEqual(await fouten(alles), []);
    assert.match((await waarschuwingen(alles)).join('\n'), melding);
  });
}
test('waarschuwt bij een locatie ver van alle andere in dezelfde KVA, vanaf vier posities', async () => {
  const drie = {
    ...kva(''),
    ...stp('locatie: 51.0834, 2.5267', '', 'adolf'),
    ...stp('locatie: 51.0707, 2.5246', '', 'annemone'),
    ...stp('locatie: 50.8341, 3.2222', '', 'bernhard'),
  };
  assert.doesNotMatch((await waarschuwingen(drie)).join('\n'), /ligt op de kaart/);
  const vier = { ...drie, ...stp('locatie: 51.0555, 2.4474', '', 'dahlie') };
  assert.deepEqual(await fouten(vier), []);
  const ver = (await waarschuwingen(vier)).filter((w) => w.includes('ligt op de kaart'));
  assert.equal(ver.length, 1, ver.join('\n'));
  assert.match(ver[0], /^Stp\. bernhard: ligt op de kaart 5\d km van de dichtste andere positie in KVA B/);
});
test('een verborgen locatie telt niet mee: ze staat niet op de kaart', async () => {
  const w = await waarschuwingen({
    ...kva(''),
    ...stp('locatie: 51.0834, 2.5267', '', 'adolf'),
    ...stp('locatie: 51.0707, 2.5246', '', 'annemone'),
    ...stp('locatie: 51.0555, 2.4474', '', 'dahlie'),
    ...stp('locatie: 50.8341, 3.2222\nverberg: [locatie]', '', 'bernhard'),
  });
  assert.doesNotMatch(w.join('\n'), /ligt op de kaart/);
});
test('een link met een los procentteken houdt de site niet tegen', async () => {
  const bestanden = { ...kva(''), ...stp('', 'Zie [dit](/stp-100%/).') };
  assert.deepEqual(await fouten(bestanden), []);
  assert.match((await waarschuwingen(bestanden)).join('\n'), /de link naar "\/stp-100%\/" .* niet bestaat/);
});
test('geen dode links: een andere taal, een anker, een bunkertype, een troep', async () => {
  const w = await waarschuwingen({
    ...kva(''),
    ...stp(
      `bunkers:\n  - type: R 621\nbezetting:\n${bezet('Inf. Rgt. 1', '1942-06-01')}`,
      '[a](/en/aok/kva/) [b](/begrippen/#wn) [c](/bunkertypes/r621/) [d](/troepen/inf-rgt-1/) [e](/)',
    ),
  });
  assert.doesNotMatch(w.join('\n'), /wijst naar/);
});
test('weigert een datum die niet bestaat, ook 30 februari', async () => {
  const f = await fouten({ ...kva(''), ...stp(`bezetting:\n${bezet('Inf. Rgt. 1', '1944-02-30')}`) });
  assert.match(f.join('\n'), /"Bezetting › nr. 1 › Van" is geen bestaande datum/);
});
test('"Wn." en "Wn" worden overal "WN"; andere woorden blijven zoals ze zijn', async () => {
  const f = await fouten({
    'src/content/eenheden/aok/een/index.md': '---\ntitel: Wn. Aster\ntype: WN\n---\n',
    'src/content/eenheden/aok/twee/index.md': '---\ntitel: WN Aster\ntype: WN\n---\n',
  });
  assert.match(f.join('\n'), /de naam "WN Aster" bestaat al/);
  assert.equal(schrijfWN('Tussen het Wn. a en het Wn.'), 'Tussen het WN a en het WN.');
  assert.equal(schrijfWN('ZWn Berlin'), 'ZWn Berlin');
});

test('een gemeente verliest dubbele spaties en een komma achteraan; leeg blijft leeg', () => {
  const gemeente = (v) => eenheidSchema.parse({ titel: 'WN 1', type: 'WN', gemeente: v }).gemeente;
  assert.equal(gemeente('Saint-Folquin, '), 'Saint-Folquin');
  assert.equal(gemeente('De  Panne'), 'De Panne');
  assert.equal(gemeente(' '), undefined);
});
test('na een fout veld wordt de rest van het bestand toch nagekeken', async () => {
  const f = await fouten(wn('titel: WN 1\ntype: WN\nlocatie: "51"\nfotos:\n  - foto: /uploads/weg.jpg\n    bijschrift: x'));
  assert.equal(f.length, 2);
  assert.match(f[0], /Locatie/);
  assert.match(f[1], /weg\.jpg/);
});

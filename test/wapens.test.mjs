import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { SILHOUETTEN, soortWapen } from '../src/lib/wapens.mjs';

/** Elke schrijfwijze die op de site staat, met het silhouet dat erbij hoort (undefined: geen). */
const VERWACHT = {
  '10 cm Haubitze (t)': 'houwitser',
  '10cm. (t)': undefined,
  '15 mm SK C/28': 'kustkanon',
  '17 cm SK L/40 mdle 1902': 'kustkanon',
  '15.5 cm 418 (f)': 'kanon',
  '15.5 cm sFH 414 (f)': 'houwitser',
  '155 mm s.F.H. 414 (f)': 'houwitser',
  '2,5 cm PaK (f)': 'pak',
  '20 mm FlaK 30': 'flak-licht',
  '24 cm SK L/50': 'kustkanon',
  '28 cm. L/40 Kurze Bruno': 'spoorkanon',
  '40,7 cm SK C/34': 'kustkanon',
  '3,7 cm Pak': 'pak',
  '5 cm KwK': 'kwk',
  '7,5 cm Beutegeschütz (b)': 'kanon',
  '7,6 cm Beutegeschütz (b)': 'kanon',
  '7,62 cm Fk 39 (r)': 'kanon',
  '7.5 cm FK (b)': 'kanon',
  '7.62 cm Fk 39 (r)': 'kanon',
  '88 mm M31 (r)': 'flak-zwaar',
  'Eisenbahngeschütze Kurze Bruno Neu 28,3 cm': 'spoorkanon',
  'Flak 2 cm': 'flak-licht',
  'FlaK M31 (r)': 'flak-zwaar',
  Flammenwerfer: 'vlammenwerper',
  'Gew.': 'geweer',
  Gewehre: 'geweer',
  'Gr. Wfr.': 'mortier',
  'Kar.': 'geweer',
  'KwK 5 cm': 'kwk',
  'l Inf. Geschütze': 'houwitser',
  'l. F.H.14/19 (t)': 'houwitser',
  'leichter Granatwerfer': 'mortier',
  'lGrWfr 36': 'mortier',
  'lGrwfr. (f)': 'mortier',
  'lGrwfr. 36': 'mortier',
  lMg: 'lmg',
  'lMg (p)': 'lmg',
  'lMg (t)': 'lmg',
  'lMg 34': 'lmg',
  MG: 'mg',
  Mp: 'mp',
  MP: 'mp',
  'Pak 3,7 cm': 'pak',
  'Pak 4,7 cm (t)': 'pak',
  'PaK 4.7 cm (t)': 'pak',
  'Panzer-Büchse': 'pantserbuks',
  'Panzer-Büchsen': 'pantserbuks',
  Panzerbüchsen: 'pantserbuks',
  'Pist.': 'pistool',
  Pistole: 'pistool',
  Pistolen: 'pistool',
  'schwere Granatwerfer': 'mortier',
  'sFH 15,5 cm 414 (f)': 'houwitser',
  'sGrwfr (f)': 'mortier',
  'sGrWfr (f)': 'mortier',
  'sGrwfr.': 'mortier',
  'sGrwrfr (f)': 'mortier',
  'Skoda 100 mm houfnice vz 14 and houfnice vz 14/19': 'houwitser',
  sMg: 'smg',
  'sMg 34': 'smg',
  // K.V. Gruppe Calais, deel 2
  '10.5 cm leF.H. 324 (f)': 'houwitser',
  '2 cm Flak 30': 'flak-licht',
  '2,5 cm KwK': 'kwk',
  '2,5 cm Pak 112 (f)': 'pak',
  '3,7 cm Flak 36': 'flak-middel',
  '3,7 cm KwK': 'kwk',
  '5 cm KwK L/42': 'kwk',
  '7,5 cm FK 235 (b)': 'kanon',
  '7,62 cm FK 39 (r)': 'kanon',
  'Flammenwerfer (r)': 'vlammenwerper',
  GrW: 'mortier',
  Handscheinwerfer: 'handzoeklicht',
  'KwK 3,7 (f)': 'kwk',
  'KwK 7,5 cm (f)': 'kwk',
  'KwMG (f)': undefined,
  'LAG 7,5 cm (b)': undefined,
  'LAG 7,62 cm (r)': undefined,
  'le.MG (t)': 'lmg',
  Leuchtpistole: 'lichtpistool',
  'Leuchtpistole (t)': 'lichtpistool',
  'lGrW 36': 'mortier',
  'lMG (b)': 'lmg',
  'lMG (f)': 'lmg',
  'lMG (t)': 'lmg',
  'lMG 34': 'lmg',
  'MP 40': 'mp',
  'OT Gewehre': 'geweer',
  'Pak 2,5 cm (f)': 'pak',
  'Panzerbüchse (e)': 'pantserbuks',
  'Pistole 08': 'pistool',
  'Pistole 35 (p)': 'pistool',
  'Pistole 38': 'pistool',
  'Pistole 7,65 mm': 'pistool',
  'Pistolen 35 (p)': 'pistool',
  'R.R.H': undefined,
  's.GrW (f)': 'mortier',
  'Scheinwerfer 150 mm': 'zoeklicht',
  Schiessbecher: 'schietbeker',
  'sMG 34': 'smg',
  Zielfernrohrgewehr: 'geweer',
  // Stp. Löwe
  '15,5cm sFH 414 (f)': 'houwitser',
  '2cm FlaK': 'flak-licht',
  '2cm FlaK 30': 'flak-licht',
  '7,5cm FK 235 (b)': 'kanon',
  '88cm FlaK': undefined,
  '88cm FlaK 41': undefined,
  'F.M. Gerät': undefined,
  'Handscheinwerfer 30cm': 'handzoeklicht',
  Kommandogerät: 'vuurleiding',
  lMG: 'lmg',
  'Panzerkuppel 4,7cm KwK 173 (f) mit MG 311 (f) gekoppelt': 'tankkoepel',
  'Panzerturm Somua 4,7cm KwK (f)': 'tankkoepel',
  'Scheinwerfer 60cm': 'zoeklicht-klein',
  sGrW: 'mortier',
  'Würzburg Anton Fu.MG 39 (t) D Fu.SE 62': 'radar',
};

test('elk wapen krijgt het juiste silhouet, of geen', () => {
  for (const [wapen, soort] of Object.entries(VERWACHT)) assert.equal(soortWapen(wapen), soort, wapen);
});

test('een andere tanktoren of een Würzburg-Riese krijgt niet de verkeerde tekening', () => {
  for (const wapen of ['Panzerturm 3,7 cm KwK 144 (f)', 'Panzerturm Pz II', 'Würzburg-Riese', 'Würzburg Riese', 'Scheinwerfer 200 cm', 'Handscheinwerfer 150 mm']) assert.equal(soortWapen(wapen), undefined, wapen);
});

test('elk soort heeft een tekening', () => {
  for (const soort of new Set(Object.values(VERWACHT).filter(Boolean))) assert.ok(SILHOUETTEN[soort]?.length, soort);
});

test('een nieuwe schrijfwijze in de inhoud staat ook hierboven', () => {
  const wapens = new Set();
  const bezoek = (map) => {
    for (const e of readdirSync(map, { withFileTypes: true })) {
      const pad = join(map, e.name);
      if (e.isDirectory()) bezoek(pad);
      else if (e.name === 'index.md') {
        const kop = parse(readFileSync(pad, 'utf8').split(/^---$/m)[1]) ?? {};
        for (const { wapen } of kop.bewapening ?? []) wapens.add(String(wapen).trim());
      }
    }
  };
  bezoek('src/content/eenheden');
  for (const wapen of wapens) assert.ok(wapen in VERWACHT, `"${wapen}": voeg toe aan VERWACHT met het juiste soort`);
});

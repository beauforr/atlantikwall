import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { bunkerSlug } from './bunkers.mjs';
import { BUITENMAP, EENHEDEN, FOTOFORMATEN, OMLEIDINGEN, UPLOADS, leesBestand, leesOmleidingen, lijst } from './bestanden.mjs';
import { meters, toonAfstand } from './locatie.mjs';
import {
  BUITEN,
  GERESERVEERD,
  INFOPAGINA,
  POSITIE_TYPES,
  RANGORDE,
  begrippenSchema,
  buitenSchema,
  bunkertypesSchema,
  eenheidSchema,
  schrijfWN,
  startpaginaSchema,
  zichtbaar,
} from './schema.mjs';
import { inTalen, TALEN } from './talen.mjs';
import { maakHtml, uploadsIn, vreemdeAfbeeldingen } from './tekst.mjs';
import { divisieVan, lijkenDubbel, paginaNamen, troepSleutel, troepSlug } from './troepen.mjs';
import { WAPENLIJST } from './wapenlijst.mjs';
import { vereenvoudig } from './zoektekst.mjs';

const VELDEN = {
  titel: 'Naam',
  type: 'Type',
  gemeente: 'Gemeente',
  land: 'Land',
  gebied: 'Gebied of streek',
  locatie: 'Locatie',
  volgorde: 'Volgorde',
  fotos: 'Foto’s',
  infopagina: 'Infopagina',
  tekst: 'Tekst',
  foto: 'Foto',
  bijschrift: 'Bijschrift (Nederlands)',
  bijschrift_en: 'Bijschrift (Engels)',
  bijschrift_fr: 'Bijschrift (Frans)',
  ondertitel: 'Ondertitel',
  toestand: 'Toestand',
  toegang: 'Toegang',
  bunkers: 'Bunkertypes',
  aantal: 'Aantal',
  begrippen: 'Begrippen',
  naam: 'Begrip',
  afkorting: 'Afkorting',
  uitleg: 'Uitleg',
  verberg: 'Niet tonen op de site',
  bezetting: 'Bezetting',
  eenheid: 'Eenheid',
  paginas: 'Pagina’s',
  van: 'Van',
  tot: 'Tot',
  opmerking: 'Opmerking (Nederlands)',
  opmerking_en: 'Opmerking (Engels)',
  opmerking_fr: 'Opmerking (Frans)',
  embleem: 'Embleem',
  bewapening: 'Bewapening',
  wapen: 'Wapen',
  concept: 'Nog na te kijken vertaling',
  tekst_en: 'Tekst (Engels)',
  tekst_fr: 'Tekst (Frans)',
  titel_en: 'Naam (Engels)',
  titel_fr: 'Naam (Frans)',
  ondertitel_en: 'Ondertitel (Engels)',
  ondertitel_fr: 'Ondertitel (Frans)',
  inleiding_en: 'Inleiding (Engels)',
  inleiding_fr: 'Inleiding (Frans)',
  voettekst: 'Tekst onderaan elke pagina (Nederlands)',
  voettekst_en: 'Tekst onderaan elke pagina (Engels)',
  voettekst_fr: 'Tekst onderaan elke pagina (Frans)',
  uitleg_en: 'Uitleg (Engels)',
  uitleg_fr: 'Uitleg (Frans)',
  ook: 'Ook geschreven als',
  types: 'Bunkertypes',
  beschrijving: 'Beschrijving (Nederlands)',
  beschrijving_en: 'Beschrijving (Engels)',
  beschrijving_fr: 'Beschrijving (Frans)',
  kenmerken: 'Kenmerken',
  kenmerk: 'Kenmerk',
  waarde: 'Waarde',
  plattegrond: 'Plattegrond',
  plattegrond_bron: 'Bron van de plattegrond',
};

/** Wordt een webadres: enkel kleine letters, cijfers en streepjes. */
const isSlug = (naam) => /^[\p{L}\p{M}\p{N}]+(-[\p{L}\p{M}\p{N}]+)*$/u.test(naam) && !/\p{Lu}/u.test(naam);

/** Kleiner dan dit (langste zijde, in pixels) is een foto wazig op een groot scherm. */
export const KLEINE_FOTO = 600;
/** Zoveel foto's tegelijk nakijken: sharp rekent op vier threads van Node, meer maakt het niet sneller. */
const TEGELIJK = 4;
/** Buiten deze jaren is een datum van een bezetting bijna zeker een tikfout. */
const JAREN = { van: 1939, tot: 1945 };
/** Zoveel namen noemt een samengevatte waarschuwing; de rest telt ze. */
const MET_NAAM = 5;

/** "A, B, C en 12 andere". */
const opsomming = (namen) =>
  namen.length > MET_NAAM + 1
    ? `${namen.slice(0, MET_NAAM).join(', ')} en ${namen.length - MET_NAAM} andere`
    : namen.join(', ');

/** Voert een taak uit voor elk item, een paar tegelijk. */
async function perDeel(items, taak) {
  const wachtrij = [...items];
  const werker = async () => {
    for (let item = wachtrij.shift(); item !== undefined; item = wachtrij.shift()) await taak(item);
  };
  await Promise.all(Array.from({ length: TEGELIJK }, werker));
}

const veldnaam = (pad) =>
  pad.map((p) => (typeof p === 'number' ? `nr. ${p + 1}` : (VELDEN[p] ?? p))).join(' › ');

/** 0 is het hoogste niveau; -1 voor types zonder vaste rang. */
const rang = (type) => RANGORDE.findIndex((types) => types.includes(type));

/** Alle lijsten "concept" in een bestand, hoe diep ook: het aantal open conceptvertalingen. */
const telConcepten = (waarde) =>
  Array.isArray(waarde)
    ? waarde.reduce((n, w) => n + telConcepten(w), 0)
    : waarde && typeof waarde === 'object'
      ? Object.entries(waarde).reduce(
          (n, [k, w]) => n + (k === 'concept' && Array.isArray(w) ? w.length : telConcepten(w)),
          0,
        )
      : 0;

/**
 * Elke tekst die de site als Markdown toont (Tekst.astro), in elke taal. Ook de begrippen en de
 * bunkertypes: dat zijn in het CMS gewone tekstvakken, maar een afbeelding erin werkt evengoed.
 */
const markdownTeksten = (data) =>
  [
    [data, 'tekst'],
    [data, 'inleiding'],
    [data.infopagina, 'tekst'],
    ...(data.begrippen ?? []).map((b) => [b, 'uitleg']),
    ...(data.types ?? []).map((t) => [t, 'beschrijving']),
  ].flatMap(([object, veld]) => Object.values(inTalen(object, veld)));

/**
 * Controleert alle inhoud en geeft elke fout in gewone taal terug, en apart wat beter kan maar de
 * site niet tegenhoudt (waarschuwingen).
 * @param {string} wortel map van het project
 */
export async function controleerInhoud(wortel = '.') {
  const fouten = [];
  const waarschuwingen = [];
  const meld = (waar, wat) => fouten.push({ waar, wat });
  const waarschuw = (waar, wat) => waarschuwingen.push({ waar, wat });
  const namen = new Map(); // pad van een bestand -> naam in de meldingen
  const gebruikteFotos = new Map(); // "/uploads/x.jpg" -> plaatsen waar ze gebruikt wordt
  const gelezen = new Map(); // pad van een geldig bestand -> velden

  function controleer(pad, schema) {
    let bestand;
    try {
      bestand = leesBestand(join(wortel, pad));
    } catch (e) {
      meld(pad, e.message);
      return;
    }
    const naam = bestand.velden?.titel ? `${schrijfWN(bestand.velden.titel)} (${pad})` : pad;
    let uitkomst = schema.safeParse(bestand.velden);
    if (!uitkomst.success) {
      const goed = { ...bestand.velden };
      for (const i of uitkomst.error.issues) {
        meld(naam, `veld "${veldnaam(i.path)}" ${i.message}`);
        delete goed[i.path[0]];
      }
      // Kijk de rest van het bestand toch na: anders komt het volgende probleem pas na de verbetering boven.
      uitkomst = schema.safeParse(goed);
      if (!uitkomst.success) return;
    }
    gelezen.set(pad, uitkomst.data);
    namen.set(pad, naam);
    // Verborgen onderdelen komen niet op de site, dus een ontbrekende foto daarin is geen probleem.
    const getoond = zichtbaar(uitkomst.data, bestand.tekst);
    const { fotos = [], infopagina } = getoond;
    // Elke tekst apart omzetten: een fout in de opmaak van de ene mag de volgende niet meeslepen.
    const html = markdownTeksten(getoond).map(maakHtml);
    // Een Set: dezelfde foto in drie talen is één melding, geen drie.
    const paden = new Set([
      ...[...fotos, ...(infopagina?.fotos ?? [])].map((f) => f.foto),
      // Een kapot embleem of een kapotte plattegrond zou de build laten struikelen zonder uitleg.
      ...getoond.bezetting.map((r) => r.embleem).filter(Boolean),
      ...(getoond.types ?? []).map((t) => t.plattegrond).filter(Boolean),
      ...html.flatMap(uploadsIn),
    ]);
    for (const src of new Set(html.flatMap(vreemdeAfbeeldingen))) {
      meld(
        naam,
        `in de tekst staat een afbeelding die niet geüpload is${src && ` (${src})`}. Verwijder ze en voeg ze toe via de mediabibliotheek`,
      );
    }
    for (const p of paden) gebruikteFotos.set(p, [...(gebruikteFotos.get(p) ?? []), naam]);
  }

  // 1. Elke eenheid apart
  const bestanden = lijst(join(wortel, EENHEDEN));
  for (const b of bestanden) {
    if (!/(^|\/)index\.md$/.test(b) || b === 'index.md') {
      meld(`${EENHEDEN}/${b}`, 'onverwacht bestand: elke eenheid is een eigen map met index.md');
      continue;
    }
    controleer(`${EENHEDEN}/${b}`, eenheidSchema);
  }
  controleer('src/content/startpagina.md', startpaginaSchema);
  controleer('src/content/begrippen.md', begrippenSchema);
  // Mag ontbreken: dan heeft de site die uitleg gewoon niet.
  const types = 'src/content/bunkertypes.md';
  if (existsSync(join(wortel, types))) controleer(types, bunkertypesSchema);
  // Ook deze map mag ontbreken: dan toont de site de rubriek niet.
  const buiten = existsSync(join(wortel, BUITENMAP)) ? lijst(join(wortel, BUITENMAP)) : [];
  for (const b of buiten) {
    if (!/^[^/]+\.md$/.test(b)) meld(`${BUITENMAP}/${b}`, 'onverwacht bestand: elke pagina is één .md-bestand, zonder mappen');
    else if (!isSlug(b.slice(0, -3)))
      meld(`${BUITENMAP}/${b}`, 'de bestandsnaam wordt een webadres en mag enkel kleine letters, cijfers en streepjes bevatten');
    else controleer(`${BUITENMAP}/${b}`, buitenSchema);
  }

  // 2. De boom: geen onderliggende eenheden zonder bovenliggende pagina
  const mappen = new Set(bestanden.map((b) => b.split('/').slice(0, -1).join('/')).filter(Boolean));
  const ouderloos = new Set();
  for (const map of mappen) {
    const delen = map.split('/');
    if (!isSlug(delen.at(-1)) || /\p{Lu}/u.test(map)) {
      meld(
        `${EENHEDEN}/${map}`,
        `de mapnaam "${delen.at(-1)}" wordt een webadres en mag enkel kleine letters, cijfers en streepjes bevatten`,
      );
    }
    for (let n = 1; n < delen.length; n++) {
      const ouder = delen.slice(0, n).join('/');
      if (!mappen.has(ouder)) ouderloos.add(ouder);
    }
    if (GERESERVEERD.includes(map) || delen.at(-1) === INFOPAGINA) {
      meld(
        `${EENHEDEN}/${map}`,
        `de naam "${delen.at(-1)}" is gereserveerd voor een pagina van de site; kies een andere naam`,
      );
    }
  }
  for (const map of ouderloos) {
    meld(
      `${EENHEDEN}/${map}`,
      'deze eenheid is verwijderd, maar er hangen nog eenheden onder. Maak ze opnieuw aan met dezelfde naam op dezelfde plaats, of verwijder ook de onderliggende eenheden',
    );
  }

  // 3. De rangorde: nooit een hogere eenheid onder een lagere, ook niet met een niveau ertussen
  const eenheid = (map) => gelezen.get(`${EENHEDEN}/${map}/index.md`);
  for (const map of mappen) {
    const { titel, type } = eenheid(map) ?? {};
    if (rang(type) < 0) continue;
    const delen = map.split('/');
    for (let n = delen.length - 1; n > 0; n--) {
      const boven = eenheid(delen.slice(0, n).join('/'));
      if (!boven || rang(boven.type) <= rang(type)) continue;
      meld(
        `${titel} (${EENHEDEN}/${map}/index.md)`,
        `dit type (${type}) staat hoger dan ${boven.type} en kan dus niet onder "${boven.titel}" hangen. Controleer het veld "Type", of zet de eenheid op een andere plaats in de boom`,
      );
      break;
    }
  }

  // 4. Geen twee eenheden met dezelfde naam op dezelfde plaats: bijna altijd een dubbele invoer
  const dubbel = new Map();
  // Gesorteerd staat "wn-9" voor "wn-9-1": de melding wijst dan naar de kopie.
  for (const map of [...mappen].sort()) {
    const { titel } = eenheid(map) ?? {};
    if (!titel) continue;
    const ouder = map.split('/').slice(0, -1).join('/');
    const sleutel = `${ouder}/${titel.toLowerCase().replace(/\s+/g, ' ')}`;
    const eerder = dubbel.get(sleutel);
    if (eerder) {
      meld(
        `${titel} (${EENHEDEN}/${map}/index.md)`,
        `de naam "${titel}" bestaat al op deze plaats (${EENHEDEN}/${eerder}/index.md). Verwijder een van de twee of geef ze een andere naam`,
      );
    } else dubbel.set(sleutel, map);
  }

  // 5. Omleidingen van oude adressen: het nieuwe adres moet bestaan, het oude niet meer
  for (const [oud, nieuw] of Object.entries(leesOmleidingen(wortel))) {
    if (mappen.has(oud)) {
      meld(OMLEIDINGEN, `"${oud}" bestaat nog als eenheid en kan dus niet omgeleid worden`);
    }
    if (!mappen.has(nieuw)) meld(OMLEIDINGEN, `het nieuwe adres "${nieuw}" bestaat niet`);
  }

  // 6. Foto's: bestaan ze, en zijn ze leesbaar?
  const klein = new Map(); // plaats -> aantal kleine foto's
  const kapot = []; // Pas na afloop melden, in de volgorde van de inhoud.
  const meldFoto = (foto, waar, wat) => kapot.push({ foto, waar, wat });
  await perDeel(gebruikteFotos, async ([foto, plaatsen]) => {
    const bestand = join(wortel, foto.replace(/^\/uploads\//, `${UPLOADS}/`));
    const waar = plaatsen.join(', ');
    if (!foto.startsWith('/uploads/') || !/\.(jpe?g|png|webp)$/i.test(foto)) {
      meldFoto(foto, waar, `"${foto}" is geen geüploade foto (jpg, png of webp)`);
    } else if (!existsSync(bestand)) {
      meldFoto(foto, waar, `de foto "${foto}" bestaat niet (meer) in de mediabibliotheek`);
    } else {
      // Via een buffer, zodat het bestand onder Windows niet vergrendeld blijft.
      const beeld = sharp(readFileSync(bestand));
      try {
        const { format, width = 0, height = 0 } = await beeld.metadata();
        if (Math.max(width, height) < KLEINE_FOTO) {
          for (const p of plaatsen) klein.set(p, (klein.get(p) ?? 0) + 1);
        }
        if (!FOTOFORMATEN.includes(format)) {
          meldFoto(
            foto,
            waar,
            `de foto "${foto}" is in werkelijkheid een ${format}-bestand. Bewaar ze als jpg en upload ze opnieuw`,
          );
          return;
        }
        await beeld.stats();
      } catch {
        meldFoto(foto, waar, `de foto "${foto}" is beschadigd of geen echte afbeelding; upload ze opnieuw`);
      }
    }
  });
  const volgorde = [...gebruikteFotos.keys()];
  kapot.sort((a, b) => volgorde.indexOf(a.foto) - volgorde.indexOf(b.foto));
  for (const { waar, wat } of kapot) meld(waar, wat);

  // Waarschuwingen: houden de site niet tegen, maar zijn het nakijken waard.
  // Wat op bijna elke pagina voorkomt, staat in één regel: anders verdwijnt de rest ertussen.
  const kort = (naam) => naam.replace(/ \(src\/.*/, '');
  const optellen = (telling, waar, wat) => {
    const totaal = [...telling.values()].reduce((a, b) => a + b, 0);
    if (!totaal) return;
    const meeste = [...telling].sort((a, b) => b[1] - a[1]).map(([naam, n]) => `${kort(naam)} (${n})`);
    waarschuw(waar, `${wat(totaal)}: ${opsomming(meeste)}`);
  };
  optellen(
    klein,
    'Kleine foto’s',
    (n) => `${n === 1 ? '1 foto is' : `${n} foto's zijn`} kleiner dan ${KLEINE_FOTO} pixels en ${n === 1 ? 'oogt' : 'ogen'} wazig op een groot scherm. Upload een grotere versie als die er is`,
  );
  const geenLocatie = [];
  const geenGemeente = [];
  const onvertaald = [];
  const conceptenPer = new Map(); // plaats -> aantal conceptvertalingen
  for (const [pad, data] of gelezen) {
    const naam = namen.get(pad);
    const fotos = [...(data.fotos ?? []), ...(data.infopagina?.fotos ?? [])];
    const enkelFrans = fotos.filter((f) => f.bijschrift_fr && !f.bijschrift && !f.bijschrift_en).length;
    if (enkelFrans) {
      waarschuw(
        naam,
        `${enkelFrans === 1 ? '1 foto heeft' : `${enkelFrans} foto's hebben`} enkel een Frans bijschrift; wie de site in het Nederlands of Engels leest, ziet dan Frans`,
      );
    }
    if (POSITIE_TYPES.includes(data.type)) {
      if (!data.locatie) geenLocatie.push(data.titel);
      if (!data.gemeente) geenGemeente.push(data.titel);
    }
    // Een beschrijving of uitleg die niet in elke taal bestaat (bijschriften mogen in één taal).
    const teksten = [
      ...(pad.startsWith(EENHEDEN) || pad.startsWith(BUITENMAP) ? [[{ ...data, tekst: leesBestand(join(wortel, pad)).tekst }, 'tekst']] : []),
      ...(data.begrippen ?? []).map((b) => [b, 'uitleg']),
      ...(data.types ?? []).map((t) => [t, 'beschrijving']),
    ];
    for (const [object, veld] of teksten) {
      const n = Object.keys(inTalen(object, veld)).length;
      if (n > 0 && n < TALEN.length) onvertaald.push(object.naam ?? object.titel ?? object.type ?? VELDEN[veld] ?? veld);
    }
    const concepten = telConcepten(data);
    if (concepten) conceptenPer.set(naam, concepten);
  }
  optellen(
    conceptenPer,
    'Conceptvertalingen',
    (n) => `${n === 1 ? '1 conceptvertaling is' : `${n} conceptvertalingen zijn`} nog niet nagekeken (veld "Nog na te kijken vertaling")`,
  );

  if (geenLocatie.length) {
    waarschuw(
      `${geenLocatie.length} ${geenLocatie.length === 1 ? 'positie' : 'posities'} zonder "Locatie op de kaart"`,
      `${opsomming(geenLocatie)} ${geenLocatie.length === 1 ? 'heeft' : 'hebben'} geen locatie en staan dus niet op de kaart`,
    );
  }
  if (geenGemeente.length) {
    waarschuw(
      `${geenGemeente.length} ${geenGemeente.length === 1 ? 'positie' : 'posities'} zonder "Gemeente"`,
      `${opsomming(geenGemeente)}: wie op een plaatsnaam zoekt, vindt ze niet`,
    );
  }
  if (onvertaald.length) {
    waarschuw(
      'Vertalingen',
      `${onvertaald.length} ${onvertaald.length === 1 ? 'tekst bestaat' : 'teksten bestaan'} niet in alle drie de talen; bezoekers zien daar een andere taal: ${opsomming(onvertaald)}`,
    );
  }
  waarschuwingen.push(
    ...verreLocaties(mappen, eenheid),
    ...historisch(mappen, eenheid),
    ...dodeLinks(gelezen, namen, mappen, wortel),
    ...naslag([...gelezen.values()].map((data) => zichtbaar(data))),
  );

  return { fouten, waarschuwingen, eenheden: mappen.size, fotos: gebruikteFotos.size };
}

/** Verder dan dit van elke andere positie in dezelfde KVA, in meter: dan is er allicht iets mis. */
const VER = 25_000;

/**
 * Een locatie ver van alle andere in dezelfde KVA: meestal een verkeerd cijfer of de verkeerde plek
 * gekopieerd. Pas vanaf vier posities, want met minder valt er weinig te vergelijken.
 */
function verreLocaties(mappen, eenheid) {
  const perKva = new Map(); // map van de KVA -> [{ titel, locatie }]
  for (const map of mappen) {
    const { titel, locatie, verberg = [] } = eenheid(map) ?? {};
    // Een verborgen locatie staat niet op de kaart.
    if (!locatie || verberg.includes('locatie')) continue;
    const delen = map.split('/');
    const kva = delen.map((_, n) => delen.slice(0, n + 1).join('/')).find((m) => eenheid(m)?.type === 'KVA');
    if (kva) perKva.set(kva, [...(perKva.get(kva) ?? []), { titel, locatie }]);
  }
  const gevonden = [];
  for (const [kva, posities] of perKva) {
    if (posities.length < 4) continue;
    for (const p of posities) {
      const dichtst = Math.min(...posities.filter((q) => q !== p).map((q) => meters(p.locatie, q.locatie)));
      if (dichtst > VER)
        gevonden.push({
          waar: p.titel,
          wat: `ligt op de kaart ${toonAfstand(dichtst, 'nl-BE')} van de dichtste andere positie in ${eenheid(kva).titel}. Kijk "Locatie op de kaart" na`,
        });
    }
  }
  return gevonden;
}

/**
 * Twijfels over de bezetting. Dit zijn vragen aan de redacteur, geen fouten: de bron kan gelijk
 * hebben, en de site gaat altijd online.
 */
function historisch(mappen, eenheid) {
  const gevonden = [];
  const waarschuw = (waar, wat) => gevonden.push({ waar, wat });
  const vroeg = new Map(); // "troep|divisie|boven" -> { ..., posities }
  const troepnamen = new Set();
  for (const map of [...mappen].sort()) {
    const { titel, bezetting = [] } = eenheid(map) ?? {};
    const boven = map.split('/').map((_, n, delen) => eenheid(delen.slice(0, n).join('/'))).filter(Boolean);
    const gezien = new Set();
    for (const regel of bezetting) {
      const namen = paginaNamen(regel);
      for (const n of namen) troepnamen.add(n);
      for (const veld of ['van', 'tot']) {
        const jaar = regel[veld] && Number(regel[veld].slice(0, 4));
        if (jaar && (jaar < JAREN.van || jaar > JAREN.tot))
          waarschuw(titel, `"${regel.eenheid}": de datum ${regel[veld]} valt buiten de oorlog; klopt het jaar?`);
      }
      const zelfde = `${troepSleutel(regel.eenheid)}|${regel.van}|${regel.tot}`;
      if (gezien.has(zelfde)) waarschuw(titel, `"${regel.eenheid}" staat twee keer bij de bezetting, met dezelfde datums`);
      gezien.add(zelfde);

      // Een onderdeel dat er eerder is dan zijn divisie in de sector erboven. De divisie komt uit
      // "Op de pagina van", of uit DIVISIES in troepen.mjs.
      const divisies = new Set([...namen, divisieVan(regel.eenheid)].filter(Boolean).map(troepSleutel));
      for (const hoger of boven) {
        for (const d of hoger.bezetting ?? []) {
          if (d === regel || !regel.van || !d.van || regel.van >= d.van || !divisies.has(troepSleutel(d.eenheid))) continue;
          const sleutel = [regel.eenheid, regel.van, d.eenheid, hoger.titel].join('|');
          const groep = vroeg.get(sleutel) ?? { regel, d, hoger, posities: [] };
          groep.posities.push(titel);
          vroeg.set(sleutel, groep);
        }
      }
    }
  }
  for (const { regel, d, hoger, posities } of vroeg.values())
    waarschuw(
      opsomming(posities),
      `"${regel.eenheid}" ligt hier vanaf ${regel.van}, maar haar divisie "${d.eenheid}" kwam volgens ${hoger.titel} pas op ${d.van}. Klopt de datum?`,
    );
  for (const groep of lijkenDubbel([...troepnamen]))
    waarschuw('Troepen', `${groep.map((n) => `"${n}"`).join(' en ')} lijken dezelfde eenheid en hebben elk een eigen pagina. Kies één schrijfwijze`);
  return gevonden;
}

/**
 * Wat stilletjes misloopt bij wapens, bunkertypes en begrippen: de site werkt, maar een tekening of
 * een uitleg ontbreekt, zonder dat iemand het merkt.
 */
function naslag(getoond) {
  const gevonden = [];
  const alle = (veld) => getoond.flatMap((d) => d[veld] ?? []);
  /** Wat er al stond, met dezelfde sleutel. */
  const dubbel = (namen, sleutel) => [...new Set(namen.filter((naam, n) => namen.findIndex((m) => sleutel(m) === sleutel(naam)) < n))];

  const wapens = [...new Set(alle('bewapening').map((b) => b.wapen))].filter((w) => !Object.hasOwn(WAPENLIJST, w));
  if (wapens.length)
    gevonden.push({
      waar: 'Wapens',
      wat: `${wapens.length === 1 ? '1 schrijfwijze is' : `${wapens.length} schrijfwijzen zijn`} nog niet nagekeken, dus de tekening ernaast ontbreekt of klopt misschien niet: ${wapens.map((w) => `"${w}"`).join(', ')}. Voor de beheerder: zet ze in src/lib/wapenlijst.mjs`,
    });

  const inGebruik = new Set(alle('bunkers').map((b) => bunkerSlug(b.type)));
  const types = alle('types').map((t) => t.type);
  const nergens = [...new Set(types)].filter((t) => !inGebruik.has(bunkerSlug(t)));
  if (nergens.length)
    gevonden.push({
      waar: 'Uitleg bij bunkertypes',
      wat: `${opsomming(nergens)}: geen enkele eenheid op de site heeft dit type, dus de uitleg verschijnt nergens. Kijk na of het type juist geschreven is`,
    });
  const dubbeleTypes = dubbel(types, bunkerSlug);
  if (dubbeleTypes.length)
    gevonden.push({
      waar: 'Uitleg bij bunkertypes',
      wat: `${opsomming(dubbeleTypes)} staat er meer dan één keer; enkel de eerste uitleg verschijnt op de site. Voeg ze samen`,
    });
  const dubbeleBegrippen = dubbel(alle('begrippen').map((b) => b.naam), vereenvoudig);
  if (dubbeleBegrippen.length)
    gevonden.push({
      waar: 'Begrippen',
      wat: `${opsomming(dubbeleBegrippen.map((b) => `"${b}"`))} staat er meer dan één keer; links in de teksten gaan altijd naar het eerste. Voeg ze samen`,
    });
  return gevonden;
}

/** Een webadres leesbaar maken. Een los procentteken ("/stp-100%/") is geen geldige code: dan blijft het staan. */
function leesbaar(adres) {
  try {
    return decodeURI(adres);
  } catch {
    return adres;
  }
}

/** Links in teksten naar een pagina van deze site die niet bestaat. */
function dodeLinks(gelezen, namen, mappen, wortel) {
  const alle = [...gelezen.values()];
  const bestaat = new Set([
    '',
    ...GERESERVEERD,
    ...mappen,
    ...[...mappen].map((m) => `${m}/${INFOPAGINA}`),
    ...Object.keys(leesOmleidingen(wortel)),
    ...[...gelezen.keys()].filter((p) => p.startsWith(BUITENMAP)).map((p) => `${BUITEN}/${p.slice(BUITENMAP.length + 1, -3)}`),
    ...alle.flatMap((d) => (d.bunkers ?? []).map((b) => `bunkertypes/${bunkerSlug(b.type)}`)),
    ...alle.flatMap((d) => (d.bezetting ?? []).flatMap(paginaNamen).map((n) => `troepen/${troepSlug(n)}`)),
  ]);
  const gevonden = [];
  for (const [pad, data] of gelezen) {
    const teksten = [
      leesBestand(join(wortel, pad)).tekst,
      ...[data, data.infopagina ?? {}, ...(data.begrippen ?? []), ...(data.types ?? [])]
        .flatMap((velden) => Object.values(velden))
        .filter((v) => typeof v === 'string'),
    ];
    const dood = new Set();
    for (const [, doel] of teksten.join('\n').matchAll(/\]\(<?(\/[^)\s>]*)/g)) {
      const kort = leesbaar(doel.replace(/[?#].*$/, '')).replace(/^\/|\/$/g, '').replace(/^(en|fr)(\/|$)/, '');
      if (!doel.startsWith('/uploads/') && !bestaat.has(kort)) dood.add(doel);
    }
    for (const doel of dood) gevonden.push({ waar: namen.get(pad), wat: `de link naar "${doel}" in de tekst wijst naar een pagina die niet bestaat` });
  }
  return gevonden;
}

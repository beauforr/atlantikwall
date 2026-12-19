import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { EENHEDEN, FOTOFORMATEN, OMLEIDINGEN, UPLOADS, leesBestand, leesOmleidingen, lijst } from './bestanden.mjs';
import {
  GERESERVEERD,
  INFOPAGINA,
  RANGORDE,
  begrippenSchema,
  eenheidSchema,
  startpaginaSchema,
  zichtbaar,
} from './schema.mjs';
import { maakHtml, uploadsIn, vreemdeAfbeeldingen } from './tekst.mjs';

const VELDEN = {
  titel: 'Naam',
  type: 'Type',
  gebied: 'Gebied',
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
  uitleg_en: 'Uitleg (Engels)',
  uitleg_fr: 'Uitleg (Frans)',
  ook: 'Ook geschreven als',
};

/** Kleiner dan dit (langste zijde, in pixels) is een foto wazig op een groot scherm. */
export const KLEINE_FOTO = 600;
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
    const naam = bestand.velden?.titel ? `${bestand.velden.titel} (${pad})` : pad;
    const uitkomst = schema.safeParse(bestand.velden);
    if (!uitkomst.success) {
      for (const i of uitkomst.error.issues) meld(naam, `veld "${veldnaam(i.path)}" ${i.message}`);
      return;
    }
    gelezen.set(pad, uitkomst.data);
    namen.set(pad, naam);
    // Verborgen onderdelen komen niet op de site, dus een ontbrekende foto daarin is geen probleem.
    const { fotos = [], infopagina, tekst } = zichtbaar(uitkomst.data, bestand.tekst);
    const paden = [
      ...[...fotos, ...(infopagina?.fotos ?? [])].map((f) => f.foto),
      ...uploadsIn(maakHtml(tekst)),
      ...uploadsIn(maakHtml(infopagina?.tekst)),
    ];
    const vreemd = [tekst, infopagina?.tekst].flatMap((t) => vreemdeAfbeeldingen(maakHtml(t)));
    for (const src of vreemd) {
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

  // 2. De boom: geen onderliggende eenheden zonder bovenliggende pagina
  const mappen = new Set(bestanden.map((b) => b.split('/').slice(0, -1).join('/')).filter(Boolean));
  const ouderloos = new Set();
  for (const map of mappen) {
    const delen = map.split('/');
    if (!/^[\p{L}\p{M}\p{N}]+(-[\p{L}\p{M}\p{N}]+)*$/u.test(delen.at(-1)) || /\p{Lu}/u.test(map)) {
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
  for (const [foto, plaatsen] of gebruikteFotos) {
    const bestand = join(wortel, foto.replace(/^\/uploads\//, `${UPLOADS}/`));
    const waar = plaatsen.join(', ');
    if (!foto.startsWith('/uploads/') || !/\.(jpe?g|png|webp)$/i.test(foto)) {
      meld(waar, `"${foto}" is geen geüploade foto (jpg, png of webp)`);
    } else if (!existsSync(bestand)) {
      meld(waar, `de foto "${foto}" bestaat niet (meer) in de mediabibliotheek`);
    } else {
      // Via een buffer, zodat het bestand onder Windows niet vergrendeld blijft.
      const beeld = sharp(readFileSync(bestand));
      try {
        const { format, width = 0, height = 0 } = await beeld.metadata();
        if (Math.max(width, height) < KLEINE_FOTO) {
          for (const p of plaatsen) klein.set(p, (klein.get(p) ?? 0) + 1);
        }
        if (!FOTOFORMATEN.includes(format)) {
          meld(
            waar,
            `de foto "${foto}" is in werkelijkheid een ${format}-bestand. Bewaar ze als jpg en upload ze opnieuw`,
          );
          continue;
        }
        await beeld.stats();
      } catch {
        meld(waar, `de foto "${foto}" is beschadigd of geen echte afbeelding; upload ze opnieuw`);
      }
    }
  }

  // Waarschuwingen: houden de site niet tegen, maar zijn het nakijken waard.
  for (const [waar, n] of klein) {
    waarschuw(
      waar,
      `${n === 1 ? '1 foto is' : `${n} foto's zijn`} kleiner dan ${KLEINE_FOTO} pixels en ${n === 1 ? 'oogt' : 'ogen'} wazig op een groot scherm. Upload een grotere versie als die er is`,
    );
  }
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
    if (['Stp.', 'WN', 'Batterie'].includes(data.type) && !data.locatie) {
      waarschuw(naam, 'deze positie heeft geen locatie en staat dus niet op de kaart');
    }
    const concepten = telConcepten(data);
    if (concepten) {
      waarschuw(
        naam,
        `${concepten === 1 ? '1 conceptvertaling is' : `${concepten} conceptvertalingen zijn`} nog niet nagekeken (veld "Nog na te kijken vertaling")`,
      );
    }
  }

  return { fouten, waarschuwingen, eenheden: mappen.size, fotos: gebruikteFotos.size };
}

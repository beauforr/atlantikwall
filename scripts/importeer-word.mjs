// Zet Word-pagina's (.htm, "Opslaan als webpagina") om naar eenheden en foto's.
//
//   node scripts/importeer-word.mjs "<bronmap>" <doelmap> <uploadmap> [opties]
//   node scripts/importeer-word.mjs "KVA B deel2" src/content/eenheden/aok-15/kva-b kva-b \
//     --overslaan "Stp. Bruck.htm" --vertalingen "KVA B deel2/vertalingen.json"
//
// Wat het doet, per .htm:
// - titel en type uit de kop of de bestandsnaam (Wn. → WN, de rest Stp.);
// - "occupied by"-blokken naar bezetting (de divisies van de KVA zelf vallen weg: die staan op de
//   KVA-pagina), "Armament" naar bewapening, losse tekst bovenaan naar tekst_en/tekst_fr;
// - foto's naar src/uploads/<uploadmap>/<slug>-NN.jpg, met het bijschrift dat erna volgt;
//   Engels en Frans gescheiden op "---" of anders per regel herkend;
//   de foto komt uit het origineel dat Word ernaast bewaart (groter), met dezelfde uitsnede en draaiing;
//   lijkt het resultaat niet op wat de pagina toont, dan wordt de kleine versie gebruikt en gemeld;
// - bunkertypes (R 612, Vf 2a, L 409 …) uit de bijschriften, elk één keer: aantallen nakijken;
// - kopjes als "Wn A" of "Widerstandsnest b" worden een WN onder de Stp.
// Een bijschrift geldt voor alle foto's sinds het vorige bijschrift: kijk na of dat klopt.
// Bij meer eenheden met elk hun "Armament" staan alle wapens samen in één lijst (dat wordt gemeld).
// Emblemen (kleine plaatjes) worden niet ingevoerd maar gemeld.
//
// Het Nederlands komt uit --vertalingen: { "<Engelse of Franse brontekst>": { "nl": "…", "fr": "…" } }.
// Wat daar ontbreekt, komt in <bronmap>/import-todo.json, zodat het aangevuld kan worden.
// Velden die uit dat bestand komen en niet in de bron stonden, staan in "concept".
// Bestaande index.md's worden enkel overschreven met --opnieuw.

import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { stringify } from 'yaml';
import { leesBunkertype } from '../src/lib/bunkers.mjs';

const [bron, doel, uploadmap, ...rest] = process.argv.slice(2);
if (!bron || !doel || !uploadmap) {
  console.error('Gebruik: node scripts/importeer-word.mjs <bronmap> <doelmap> <uploadmap> [--overslaan "a.htm,b.htm"] [--vertalingen bestand.json] [--opnieuw]');
  process.exit(1);
}
if (!existsSync(bron)) {
  console.error(`De bronmap "${bron}" bestaat niet. Zet namen met een spatie tussen aanhalingstekens.`);
  process.exit(1);
}
const optie = (naam) => {
  const i = rest.indexOf(naam);
  return i >= 0 ? rest[i + 1] : undefined;
};
const overslaan = new Set((optie('--overslaan') ?? '').split(',').map((s) => s.trim()).filter(Boolean));
const vertalingenPad = optie('--vertalingen');
if (vertalingenPad && !existsSync(vertalingenPad)) {
  console.error(`Het vertaalbestand "${vertalingenPad}" bestaat niet.`);
  process.exit(1);
}
const vertalingen = vertalingenPad && existsSync(vertalingenPad) ? JSON.parse(readFileSync(vertalingenPad, 'utf8')) : {};
const opnieuw = rest.includes('--opnieuw');
const UPLOADS = `src/uploads/${uploadmap}`;

const todo = {};
const emblemen = [];
const meldingen = [];

// ---------- HTML lezen ----------

const ENTITEITEN = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const ontsnap = (t) =>
  t
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&(\w+);/g, (m, n) => ENTITEITEN[n] ?? m);

/**
 * Word bewaart bij een bijgesneden, gedraaide of verkleinde foto ook het origineel, enkel genoemd in
 * de VML-commentaren. Per vorm: bestand, uitsnede (delen van 0 tot 1), draaiing en spiegeling.
 */
function leesOriginelen(html) {
  const vormen = new Map();
  for (const [, kop, inhoud] of html.matchAll(/<v:shape\s([^>]*)>([\s\S]*?)<\/v:shape>/gi)) {
    const id = /(?:^|\s)id="([^"]+)"/i.exec(kop)?.[1];
    const beeld = /<v:imagedata([^>]*)>/i.exec(inhoud)?.[1];
    const src = beeld && /src="([^"]+)"/i.exec(beeld)?.[1];
    if (!id || !src) continue;
    // "12215f" is 12215/65536; zonder f is het al een deel van 1.
    const deel = (naam) => {
      const m = new RegExp(`crop${naam}="(-?[\\d.]+)(f?)"`, 'i').exec(beeld);
      return m ? +m[1] / (m[2] ? 65536 : 1) : 0;
    };
    const stijl = (/style='([^']*)'/i.exec(kop)?.[1] ?? '').replace(/\s+/g, '');
    vormen.set(id, {
      bestand: decodeURIComponent(src).split('/').pop(),
      snij: { boven: deel('top'), onder: deel('bottom'), links: deel('left'), rechts: deel('right') },
      draai: +(/rotation:(-?[\d.]+)(?:;|$)/i.exec(stijl)?.[1] ?? 0),
      spiegel: /flip:([xy]+)/i.exec(stijl)?.[1] ?? '',
    });
  }
  return vormen;
}

/** Regels van het document, in volgorde: { tekst } of { fotos: [{ bestand, b, h }] }. */
function leesRegels(pad) {
  const ruw = readFileSync(pad);
  const charset = /charset=([\w-]+)/i.exec(ruw.toString('latin1'))?.[1] ?? 'windows-1252';
  let html = new TextDecoder(charset).decode(ruw);
  const originelen = leesOriginelen(html);
  html = html
    .replace(/<head[\s\S]*?<\/head>/i, '')
    .replace(/<!--[\s\S]*?-->/g, '') // ook de VML-varianten van afbeeldingen
    .replace(/<!\[[^\]]*\]>/g, '');
  const regels = [];
  for (const stuk of html.split(/<\/p>|<br[^>]*>|<\/td>|<\/tr>|<\/h\d>|<\/div>/i)) {
    const fotos = [...stuk.matchAll(/<img[^>]*>/gi)].map(([tag]) => ({
      bestand: decodeURIComponent(/src="([^"]+)"/i.exec(tag)?.[1] ?? '').split('/').pop(),
      b: +(/width=(\d+)/i.exec(tag)?.[1] ?? 0),
      h: +(/height=(\d+)/i.exec(tag)?.[1] ?? 0),
      origineel: originelen.get(/v:shapes="([^"]+)"/i.exec(tag)?.[1]),
    }));
    if (fotos.length) regels.push({ fotos });
    const tekst = ontsnap(stuk.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
    if (tekst) regels.push({ tekst });
  }
  return regels;
}

// ---------- Herkennen ----------

const KOP = {
  bezetting: /^(region|stp\.?|wn\.?|battery|btte\.?)\s*occupied by\s*:?$|^einheit\s*:?$/i,
  kva: /^kva\s+occupied by\s*:?$/i,
  bewapening: /^ar[mn][ae][mn]ent\s*:?$/i, // Armament, Armement, Arnement
};
const SCHEIDING = /^-{2,}$/;
const ONDERDEEL = /^(?:wn\.?|widerstandsnest)\s+([a-z])$/i;
/** "Heer 1943 :" boven een blok: wie en wanneer, voor elke eenheid eronder. */
const JAARKOP = /^(heer|luftwaffe|kriegsmarine)\s+(\d{4})\s*:$/i;
// "5./I./ Res. Gr 26 (1944)" tussen de wapens: een volgende eenheid, geen wapen.
const EENHEID = /^\d{1,2}\s*\.\s*\/|\b(rgt|regiment|abteilung)\b/i;
// KVA B: 304., 182., 18. Luftwaffe, 226; KVA C: "340 Inf. Div.", "156 Res. Div.".
const DIVISIE = /^(304\.|182\.|18\.\s*luftwaffe|226\b|\d{2,3}\.?\s*(inf|res)\.?\s*div)/i;
/** "Stp . occupied by :" → "Stp. occupied by:", zodat de koppen herkend worden. */
const kopVorm = (t) => t.replace(/\s+([.:])/g, '$1');
// "4 x sFH", "4 sFH", "1943 : 4 x Fk"; niet "2,5 cm PaK" (dat is een kaliber, geen aantal).
const WAPEN = /^(?:\d{4}\s*:\s*)?(\d+)(?:\s*x\s*|\s+)(.+)$/i;
const DATUM = /(\d{1,2})\.(\d{1,2})\.(\d{4})/;

/** Een embleem: klein plaatje bovenaan, of iets wat in Word zo klein getoond werd. */
const isEmbleem = (f) => Math.max(f.b, f.h) < 80;

const FR = /\b(le|la|les|du|des|de|d’|d'|l’|l'|un|une|et|à|avec|vers|sur|dans|pour|est|sont|au|aux|encore|toujours|même|deux|vue|pièce|entrée|arrière|premier|deuxième|bâtiment|porte|que|il|elle|nous|ou|pas|très|texte|abri)\b|[éèêàçùû]/gi;
const EN = /\b(the|of|and|on|with|in|is|are|was|were|to|an|towards|from|one|this|that|inside|view|side|back|first|second|seen|built|room|entrance|door|another|some|remains|small|still|there|its|it’s|which|what|does|it|mean|we|has|have|not|found|text|picture|remains)\b/gi;
const NL = /\b(de|het|een|van|en|in|op|met|naar|zijn|werd|werden|was|is|bij|uit|voor|achter|tot|ze|hun|dit|deze|die|dat|binnenin|één|zulke|totaal|lang|muren|dikte|gang|ingang)\b/gi;
const taal = (t) => {
  const tel = { fr: (t.match(FR) ?? []).length, en: (t.match(EN) ?? []).length, nl: (t.match(NL) ?? []).length };
  // "in", "is", "de" … horen bij meer talen: Nederlands enkel als het duidelijk wint.
  const best = Object.entries(tel).sort((a, b) => b[1] - a[1])[0];
  if (!best[1]) return 'neutraal';
  if (best[0] === 'nl' && tel.nl <= Math.max(tel.fr, tel.en)) return tel.fr > tel.en ? 'fr' : 'en';
  return best[0];
};

/** Splitst tekstregels in Engels, Frans en taalloos (typenummers, Duitse opschriften). */
function splitsTalen(regels) {
  if (regels.some((r) => SCHEIDING.test(r))) {
    // Blokken tussen "---": elk blok krijgt de taal van de meeste van zijn regels.
    const blokken = [[]];
    for (const r of regels) SCHEIDING.test(r) ? blokken.push([]) : blokken.at(-1).push(r);
    const uit = { en: [], fr: [], nl: [], neutraal: [] };
    let vorige = 'en';
    for (const blok of blokken.filter((b) => b.length)) {
      const t = taal(blok.join(' '));
      vorige = t === 'neutraal' ? vorige : t;
      uit[vorige].push(...blok);
    }
    return uit;
  }
  const talen = regels.map(taal);
  // Meestal staat het Engels er eerst en het Frans eronder, even veel regels: "R 134 Ammunition
  // bunker" / "R 134 bunker de Munitions". De eerste regel heeft dan vaak geen herkenbare woorden.
  const helft = regels.length / 2;
  if (Number.isInteger(helft)) {
    const [eerst, dan] = [talen.slice(0, helft), talen.slice(helft)];
    if (!eerst.includes('fr') && !dan.includes('en') && (eerst.includes('en') || dan.includes('fr')))
      return { en: regels.slice(0, helft), fr: regels.slice(helft), neutraal: [] };
  }
  // Of drie keer evenveel regels, elke taal één keer: "De ingang" / "L’entrée" / "The entrance".
  const derde = regels.length / 3;
  if (Number.isInteger(derde)) {
    const blok = [0, 1, 2].map((n) => taal(regels.slice(n * derde, (n + 1) * derde).join(' ')));
    const over = ['nl', 'fr', 'en'].filter((t) => !blok.includes(t));
    // Eén taalloos blok ("Nooduitgang") is de taal die nog ontbreekt.
    if (over.length === 1 && blok.includes('neutraal')) blok[blok.indexOf('neutraal')] = over[0];
    if (new Set(blok).size === 3 && !blok.includes('neutraal'))
      return { neutraal: [], ...Object.fromEntries(blok.map((t, n) => [t, regels.slice(n * derde, (n + 1) * derde)])) };
  }
  const uit = { en: [], fr: [], nl: [], neutraal: [] };
  const vooraan = [];
  let vorige = null;
  for (const [i, r] of regels.entries()) {
    let t = talen[i];
    // Een taalloze regel na een Engelse of Franse hoort bij die tekst ("Text found: Raumfilter …").
    if (t === 'neutraal' && vorige) t = vorige;
    if (t === 'neutraal') vooraan.push(r);
    else {
      uit[t].push(r);
      vorige = t;
    }
  }
  // Taalloze regels vooraan (een Duits opschrift) horen bij elke taal die er is.
  if (!uit.en.length && !uit.fr.length && !uit.nl.length) uit.neutraal = vooraan;
  else for (const t of ['en', 'fr', 'nl']) if (uit[t].length) uit[t].unshift(...vooraan);
  return uit;
}

const netjes = (t) =>
  t
    .replace(/\s+([.,;:!?)])(?=\s|$)/g, '$1')
    .replace(/\(\s+/g, '(')
    .replace(/\s+\)/g, ')')
    .replace(/“\s+/g, '“')
    .replace(/\s+”/g, '”')
    .replace(/\b([A-Za-z]{2,4}) \.(?=\s|\/|$)/g, '$1.') // "Stp . Horst", "Rgt ." 
    .replace(/\s{2,}/g, ' ')
    .trim();

/** Velden in drie talen voor een tekst; gebruikt de vertalingen en noteert wat ontbreekt. */
function drieTalen(basis, { en, fr, nl: nlBron = [], neutraal }, waar) {
  const nlT = nlBron.map(netjes).join('\n');
  const enT = en.map(netjes).join('\n');
  const frT = fr.map(netjes).join('\n');
  const neuT = neutraal.map(netjes).join('\n');
  if (!enT && !frT) return neuT ? { [basis]: neuT } : {};
  const sleutel = enT || frT;
  const v = vertalingen[sleutel];
  const velden = {};
  const concept = [];
  const nl = nlT || v?.nl;
  if (nlT) velden[basis] = nlT;
  else if (nl) {
    velden[basis] = nl;
    if (v.concept !== false) concept.push(basis);
  }
  velden[`${basis}_en`] = v?.en ?? (enT || undefined);
  velden[`${basis}_fr`] = v?.fr ?? (frT || undefined);
  if (!enT && v?.en) concept.push(`${basis}_en`);
  if (!frT && v?.fr) concept.push(`${basis}_fr`);
  if (!nl || (!velden[`${basis}_en`]) || (!velden[`${basis}_fr`])) {
    todo[sleutel] ??= { waar: [], en: enT || undefined, fr: frT || undefined, nl };
    todo[sleutel].waar.push(waar);
  }
  for (const k of Object.keys(velden)) if (velden[k] === undefined) delete velden[k];
  if (concept.length) velden.concept = concept;
  return velden;
}

// ---------- Eenheden ----------

const slugVan = (naam) =>
  naam
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ß/g, 'ss')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

function titelVan(bestand, kop) {
  const uitNaam = bestand
    .normalize('NFC')
    .replace(/\.htm$/i, '')
    .replace(/\.+$/, '')
    .replace(/^stp\.?\s+/i, 'Stp. ')
    .replace(/^wn\.?\s+/i, 'WN ')
    .replace(/^zwn\s+/i, 'ZWn ');
  // De kop heeft de juiste schrijfwijze (umlauts), tenzij hij van een andere pagina overgenomen is.
  const k = kop && netjes(kop);
  if (k && /^(stp|wn|zwn)\b/i.test(k) && slugVan(k.replace(/ü/g, 'u')).split('-').pop() === slugVan(uitNaam).split('-').pop())
    return k.replace(/^wn\.?\s*/i, 'WN ');
  if (k && k !== uitNaam) meldingen.push(`${bestand}: kop "${k}" wijkt af van de bestandsnaam; titel "${uitNaam}" gebruikt`);
  return uitNaam;
}

const typeVan = (titel) => (/^z?wn\b/i.test(titel) ? 'WN' : 'Stp.');

function leesBezetting(regel) {
  let t = netjes(regel.replace(/^[–-]\s*/, ''));
  const regelOut = {};
  const bereik = /[:\s(]*(\d{1,2}\.\d{1,2}\.\d{4})\s*\)?\s*(?:[-–]\s*(\d{1,2}\.\d{1,2}\.\d{4})?)?\s*\)?\s*[–-]?$/.exec(t);
  if (bereik) {
    t = t.slice(0, bereik.index).trim();
    const iso = (d) => {
      const [, dd, mm, jj] = DATUM.exec(d);
      return `${jj}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`;
    };
    regelOut.van = iso(bereik[1]);
    if (bereik[2]) regelOut.tot = iso(bereik[2]);
  } else {
    // Een jaartal tussen haakjes, of 07/1942, of 19xx: niet het nummer in "HKAA 1244".
    // Ook een periode "( 1943-1944)", en een haakje dat vergeten is: "412 1943)".
    const los = /\s*\(\s*((?:\d{2}\/)?\d{4}(?:\s*[-–]\s*\d{4})?)\s*\)$|\s+(19[34]\d)\)$|\s+(\d{2}\/\d{4}|19[34]\d)$/.exec(t);
    if (los && t.length > los[0].length) {
      t = t.slice(0, los.index).trim();
      regelOut.opmerking = (los[1] ?? los[2] ?? los[3]).replace(/\s*[-–]\s*/, '-');
    }
  }
  t = t
    .replace(/\s*:$/, '')
    .replace(/\/{2,}/g, '/')
    .replace(/(\d)\s+\.\//g, '$1./') // "2 ./ Flak"
    .replace(/\.\/\s+/g, './')
    .replace(/\b(Rgt|Gren|Gr|Res)\.(?=[\dA-Z])/g, '$1. ') // "Gren.Rgt.26"
    .replace(/(\d)\.\s+\/\s*/g, '$1./') // "8. / 18" → "8./18"; "I. / 574" blijft
    .replace(/Luftwaffenjäger\s*[-–]\s*Reg(?:\.t|iment)/i, 'Luftwaffenjäger-Regiment');
  const eenheid = { eenheid: t };
  const rgt = /^(Inf\. Rgt\. \d+) - /.exec(t);
  if (rgt) eenheid.paginas = [rgt[1]];
  return { ...eenheid, ...regelOut };
}

function leesWapen(regel) {
  const m = WAPEN.exec(netjes(regel));
  if (!m) return { wapen: netjes(regel) };
  return { aantal: +m[1], wapen: m[2].trim() };
}

// Ook met een woord eraan vast ("R667Kleinstschartenstand") of in het meervoud ("R 669s").
const BUNKER = /\b(?:R|L|M|H|FL|Fl)\s?\d{3}(?:[a-rt-z]\b|(?![\da-rt-z]))|\bVf\s?\d[a-z]?\b/g;
function bunkersUit(teksten) {
  const types = new Map();
  for (const t of teksten)
    for (const m of t.matchAll(BUNKER)) {
      const type = leesBunkertype(m[0].replace(/\s/g, ''));
      types.set(type, 1);
    }
  return [...types].map(([type, aantal]) => ({ type, aantal }));
}

/** Maakt van de regels één of meer eenheden: de Stp. zelf en eventuele WN's erin. */
function verwerk(bestand) {
  const regels = leesRegels(join(bron, bestand));
  const map = bestand.replace(/\.htm$/i, '_bestanden');
  // Zonder titel begint de pagina meteen met "KVA occupied by": dan geldt de bestandsnaam.
  const eerste = regels.find((r) => r.tekst);
  const kop = eerste && Object.values(KOP).some((k) => k.test(kopVorm(eerste.tekst))) ? undefined : eerste?.tekst;
  const titel = titelVan(bestand, kop);
  const slug = slugVan(titel);
  const hoofd = { titel, slug, type: typeVan(titel), bezetting: [], bewapening: [], tekst: [], groepen: [], kinderen: [] };

  let sectie = null; // 'kva' | 'bezetting' | 'bewapening' | 'tekst'
  let eenheid = hoofd;
  let fotoGezien = false;
  let jaarkop; // "Heer, 1943"
  let wapenblokken = 0;
  let groep = null; // { fotos: [], regels: [] }
  const gebruikt = new Map(); // bestand → aantal keer: Word hergebruikt soms image001

  const sluitGroep = () => {
    if (groep && groep.fotos.length) eenheid.groepen.push(groep);
    groep = null;
  };

  for (const [i, r] of regels.entries()) {
    if (r.fotos) {
      for (const f of r.fotos) {
        gebruikt.set(f.bestand, (gebruikt.get(f.bestand) ?? 0) + 1);
        if (isEmbleem(f)) {
          emblemen.push({ bestand: join(bron, map, f.bestand), pagina: titel });
          continue;
        }
        if (!groep || groep.regels.length) {
          sluitGroep();
          groep = { fotos: [], regels: [] };
        }
        groep.fotos.push(f);
        fotoGezien = true;
      }
      continue;
    }
    const t = kopVorm(r.tekst);
    if (r === eerste && kop) continue;
    if (KOP.kva.test(t)) { sectie = 'kva'; continue; }
    if (KOP.bezetting.test(t)) {
      // "Region occupied by" met de divisies eronder is eigenlijk de KVA.
      const volgende = regels.slice(i + 1).find((x) => x.tekst)?.tekst ?? '';
      sectie = DIVISIE.test(volgende) ? 'kva' : 'bezetting';
      continue;
    }
    if (KOP.bewapening.test(t)) {
      sectie = 'bewapening';
      if (++wapenblokken === 2) meldingen.push(`${bestand}: meer dan één blok bewapening; zet in de tekst welke wapens bij welke eenheid horen`);
      continue;
    }
    const jaarRegel = !fotoGezien && JAARKOP.exec(t);
    if (jaarRegel) {
      jaarkop = `${jaarRegel[1]}, ${jaarRegel[2]}`;
      sectie = 'bezetting';
      continue;
    }
    // Vlak boven een nieuw "Armament", of duidelijk een eenheid: terug naar de bezetting.
    const erna = regels.slice(i + 1).find((x) => x.tekst)?.tekst ?? '';
    if (sectie === 'bewapening' && !fotoGezien && (EENHEID.test(netjes(t)) || KOP.bewapening.test(kopVorm(erna)))) {
      eenheid.bezetting.push({ ...leesBezetting(t), ...(jaarkop && { opmerking: jaarkop }) });
      continue;
    }
    const deel = ONDERDEEL.exec(t);
    if (deel) {
      sluitGroep();
      const letter = deel[1].toLowerCase();
      eenheid = { titel: `WN ${letter}`, slug: `wn-${letter}`, type: 'WN', bezetting: [], bewapening: [], tekst: [], groepen: [], kinderen: [] };
      hoofd.kinderen.push(eenheid);
      sectie = 'tekst';
      continue;
    }
    // Ook "2,5 cm PaK (f)" zonder aantal is een wapen, zolang er nog geen foto's begonnen zijn.
    const woorden = (t.match(/[a-zäöüß]{3,}/gi) ?? []).length;
    if (sectie === 'bewapening' && t.length < 60 && woorden <= 4 && (WAPEN.test(t) || (!fotoGezien && /\d/.test(t)))) {
      const wapen = leesWapen(t);
      eenheid.bewapening.push(wapen);
      // Een tekening naast de bewapening toont dat wapen; ze mag het bijschrift van de volgende foto niet krijgen.
      if (groep && !groep.regels.length) {
        groep.regels.push(wapen.wapen);
        sluitGroep();
      }
      continue;
    }
    if (!fotoGezien) {
      if (DIVISIE.test(t) && (sectie === null || sectie === 'kva')) continue;
      if (sectie === 'kva') {
        if (!DIVISIE.test(t)) meldingen.push(`${bestand}: regel bij de KVA-bezetting nakijken: "${t}"`);
        continue;
      }
      // Een jaartal op een eigen regel hoort bij de eenheid erboven: "Inf. Rgt. 36" / "(1944)".
      const jaar = /^\(?\s*((?:\d{2}\/)?\d{4})\s*\)?$/.exec(t);
      if (sectie === 'bezetting' && jaar && eenheid.bezetting.length) {
        eenheid.bezetting.at(-1).opmerking = jaar[1];
        continue;
      }
      // Een eenheid is kort en heeft een nummer; een zin ("According to the owner …") niet.
      if (sectie === 'bezetting' && t.length < 70 && /\d|rgt|regiment/i.test(t) && (t.match(/[a-zäöüß]{3,}/gi) ?? []).length <= 5) {
        eenheid.bezetting.push({ ...leesBezetting(t), ...(jaarkop && { opmerking: jaarkop }) });
        continue;
      }
      sectie = 'tekst';
      eenheid.tekst.push(t);
      continue;
    }
    if (groep) groep.regels.push(t);
    else eenheid.tekst.push(t); // tekst na een kopje, vóór de eerste foto daarvan
  }
  sluitGroep();
  return { hoofd, map, gebruikt };
}

const MAX = 2000; // zoals verklein-fotos.mjs

/** Gemiddeld verschil in grijswaarde (0-255) tussen twee beelden, los van hun grootte. */
async function verschil(a, b) {
  const [x, y] = await Promise.all([a, b].map((beeld) => beeld.flatten({ background: '#fff' }).greyscale().resize(48, 48, { fit: 'fill' }).raw().toBuffer()));
  return x.reduce((som, w, i) => som + Math.abs(w - y[i]), 0) / x.length;
}

/** Een bewerking in een eigen stap, op ruwe pixels: binnen één stap kiest sharp zelf de volgorde. */
const stap = async ({ data, info }, bewerk) =>
  bewerk(sharp(data, { raw: { width: info.width, height: info.height, channels: info.channels } })).raw().toBuffer({ resolveWithObject: true });

/** Het grote origineel zoals de pagina het toont, zonder metadata; null als het niet overeenkomt of niet groter is. */
async function uitOrigineel(map, f, getoond) {
  const o = f.origineel;
  if (!o || o.bestand === f.bestand || o.draai % 90 || !existsSync(join(bron, map, o.bestand))) return null;
  const draai = ((o.draai % 360) + 360) % 360;
  const klein = await sharp(getoond).metadata();
  const bronbeeld = await sharp(join(bron, map, o.bestand)).flatten({ background: '#fff' }).raw().toBuffer({ resolveWithObject: true });
  const snij = (beeld) => {
    const { width: b, height: h } = beeld.info;
    const deel = (n, maat) => Math.round(maat * Math.max(0, n));
    const [left, top] = [deel(o.snij.links, b), deel(o.snij.boven, h)];
    const vak = { left, top, width: b - left - deel(o.snij.rechts, b), height: h - top - deel(o.snij.onder, h) };
    return stap(beeld, (x) => x.extract(vak).flop(o.spiegel.includes('x')).flip(o.spiegel.includes('y')));
  };
  let beeld = await snij(bronbeeld);
  if (draai) beeld = await stap(beeld, (x) => x.rotate(draai));
  const { width, height, channels } = beeld.info;
  const raw = { width, height, channels };
  const past = width > klein.width && Math.abs(width / height / (klein.width / klein.height) - 1) <= 0.04;
  if (past && (await verschil(sharp(beeld.data, { raw }), sharp(getoond))) <= 10)
    return sharp(beeld.data, { raw }).resize({ width: MAX, height: MAX, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
  meldingen.push(`${map}/${f.bestand}: het origineel ${o.bestand} is niet groter of ziet er anders uit; de getoonde versie gebruikt. Staat die gekanteld, neem dan het origineel`);
  return null;
}

async function kopieerFoto(map, f, naam) {
  const van = join(bron, map, f.bestand);
  if (!existsSync(van)) {
    meldingen.push(`${map}/${f.bestand} ontbreekt`);
    return null;
  }
  const groot = await uitOrigineel(map, f, van);
  if (groot) {
    writeFileSync(join(UPLOADS, `${naam}.jpg`), groot);
    return `${naam}.jpg`;
  }
  if (/\.gif$/i.test(f.bestand)) {
    await sharp(van).png().toFile(join(UPLOADS, `${naam}.png`));
    return `${naam}.png`;
  }
  const ext = f.bestand.split('.').pop().toLowerCase().replace('jpeg', 'jpg');
  copyFileSync(van, join(UPLOADS, `${naam}.${ext}`));
  return `${naam}.${ext}`;
}

async function schrijf(eenheid, map, pad, fotoPrefix) {
  const index = join(pad, 'index.md');
  if (existsSync(index) && !opnieuw) {
    meldingen.push(`${index} bestaat al; overgeslagen (gebruik --opnieuw)`);
    return;
  }
  mkdirSync(pad, { recursive: true });
  // Foto's per zes tegelijk: vlot, zonder de computer vol te zetten.
  const werk = eenheid.groepen.flatMap((g) => g.fotos).map((f, i) => ({ f, naam: `${fotoPrefix}-${String(i + 1).padStart(2, '0')}` }));
  const namen = new Map();
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let w = werk.shift(); w; w = werk.shift()) namen.set(w.f, await kopieerFoto(map, w.f, w.naam));
  }));
  const fotos = [];
  for (const g of eenheid.groepen) {
    const bijschrift = g.regels.length ? drieTalen('bijschrift', splitsTalen(g.regels), `${eenheid.titel}, foto's ${g.fotos.map((f) => f.bestand).join(' ')}`) : {};
    for (const f of g.fotos) {
      const naam = namen.get(f);
      if (naam) fotos.push({ foto: `/uploads/${uploadmap}/${naam}`, ...bijschrift });
    }
  }
  const tekst = eenheid.tekst.length ? drieTalen('tekst', splitsTalen(eenheid.tekst), `${eenheid.titel}, tekst`) : {};
  const { tekst: nl, ...tekstVelden } = tekst;
  const bunkers = bunkersUit(eenheid.groepen.flatMap((g) => g.regels));
  const kopVelden = {
    titel: eenheid.titel,
    type: eenheid.type,
    ...(bunkers.length && { bunkers }),
    ...(eenheid.bezetting.length && { bezetting: eenheid.bezetting }),
    ...(eenheid.bewapening.length && { bewapening: eenheid.bewapening }),
    ...tekstVelden,
    ...(fotos.length && { fotos }),
  };
  writeFileSync(index, `---\n${stringify(kopVelden, { lineWidth: 0, aliasDuplicateObjects: false })}---\n${nl ? `${nl}\n` : ''}`);
  for (const kind of eenheid.kinderen) await schrijf(kind, map, join(pad, kind.slug), `${fotoPrefix}-${kind.slug}`);
}

// ---------- Uitvoeren ----------

mkdirSync(UPLOADS, { recursive: true });
const bestanden = readdirSync(bron).filter((n) => /\.htm$/i.test(n) && !overslaan.has(n));
for (const bestand of bestanden) {
  const { hoofd, map, gebruikt } = verwerk(bestand);
  for (const [f, keer] of gebruikt) if (keer > 1) meldingen.push(`${bestand}: ${f} wordt ${keer} keer gebruikt (embleem overschreven?)`);
  await schrijf(hoofd, map, join(doel, hoofd.slug), hoofd.slug);
  console.log(`${bestand} → ${hoofd.slug} (${hoofd.groepen.reduce((s, g) => s + g.fotos.length, 0)} foto's${hoofd.kinderen.length ? `, ${hoofd.kinderen.map((k) => k.slug).join(', ')}` : ''})`);
}

const todoPad = join(bron, 'import-todo.json');
writeFileSync(todoPad, JSON.stringify(todo, null, 2));
console.log(`\n${Object.keys(todo).length} teksten zonder volledige vertaling → ${todoPad}`);

const perEmbleem = new Map();
for (const e of emblemen) {
  if (!existsSync(e.bestand)) {
    meldingen.push(`embleem ${e.bestand} ontbreekt`);
    continue;
  }
  // Word hergebruikt soms de naam van een embleem voor een gewone foto (Stp. T24).
  const { width, height } = await sharp(e.bestand).metadata();
  if (Math.max(width, height) >= 100) continue;
  const sleutel = readFileSync(e.bestand).toString('base64');
  const rij = perEmbleem.get(sleutel) ?? { voorbeeld: e.bestand, paginas: new Set() };
  rij.paginas.add(e.pagina);
  perEmbleem.set(sleutel, rij);
}
console.log(`\nEmblemen (niet ingevoerd), ${perEmbleem.size} verschillende:`);
for (const { voorbeeld, paginas } of perEmbleem.values()) console.log(`- ${voorbeeld} (${paginas.size} pagina's: ${[...paginas].slice(0, 3).join(', ')}${paginas.size > 3 ? ' …' : ''})`);
if (meldingen.length) console.log(`\nNakijken:\n${meldingen.map((m) => `- ${m}`).join('\n')}`);

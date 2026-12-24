// Vervangt korte Google Maps-links (maps.app.goo.gl, van de deelknop op een telefoon)
// in het veld "locatie" door coördinaten, zodat de build zelf nooit van Google afhangt.
// Herstelt ook tikfouten in coördinaten, als de posities in de buurt tonen wat er bedoeld is.
import { writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { EENHEDEN, leesBestand, lijst } from '../src/lib/bestanden.mjs';
import { herstelLocatie, leesLocatie } from '../src/lib/locatie.mjs';

async function volg(link) {
  let url = link;
  for (let stap = 0; stap < 6; stap++) {
    const antwoord = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(10_000) });
    const volgende = antwoord.headers.get('location');
    if (!volgende) return;
    url = new URL(volgende, url).href;
    if (!/(^|\.)(google\.(com|[a-z]{2}|com?\.[a-z]{2})|goo\.gl|g\.co)$/.test(new URL(url).hostname)) return;
    const punt = leesLocatie(url);
    if (!('korteLink' in punt)) {
      // Een volledige link zonder coördinaten kan nog verder verwijzen.
      if ('lat' in punt || !punt.fout.startsWith('in deze link')) return punt;
    }
  }
}

const eenheden = [];
for (const naam of lijst(EENHEDEN).filter((n) => n.endsWith('.md'))) {
  try {
    const bestand = leesBestand(`${EENHEDEN}/${naam}`);
    const { locatie } = bestand.velden;
    if (typeof locatie === 'string' && locatie.trim()) {
      eenheden.push({ naam, ...bestand, locatie, punt: leesLocatie(locatie) });
    }
  } catch (e) {
    // De controle hierna meldt het probleem in gewone taal.
    console.warn(`${naam} overgeslagen: ${e.message}`);
  }
}

/** De locaties in de dichtste tak van de boom waar er al zijn: eerst dezelfde KVA, dan de AOK, dan alles. */
function buren(naam) {
  for (let map = dirname(dirname(naam)); ; map = dirname(map)) {
    const punten = eenheden
      .filter((e) => 'lat' in e.punt && (map === '.' || e.naam.startsWith(`${map}/`)))
      .map((e) => e.punt);
    if (punten.length || map === '.') return punten;
  }
}

for (const eenheid of eenheden) {
  const { naam, kop, tekst, locatie, punt } = eenheid;
  if ('lat' in punt) continue;
  try {
    const nieuw = punt.korteLink ? await volg(punt.korteLink) : herstelLocatie(locatie, buren(naam));
    if (!nieuw || !('lat' in nieuw)) {
      console.warn(`${naam}: ${locatie} leverde geen bruikbare coördinaten op`);
      continue;
    }
    kop.set('locatie', `${nieuw.lat}, ${nieuw.lng}`);
    writeFileSync(`${EENHEDEN}/${naam}`, `---\n${kop.toString({ lineWidth: 0 })}---\n${tekst}`);
    eenheid.punt = nieuw;
    console.log(`${naam}: ${locatie} → ${nieuw.lat}, ${nieuw.lng}`);
  } catch (e) {
    console.warn(`${naam} overgeslagen: ${e.message}`);
  }
}

// Vervangt korte Google Maps-links (maps.app.goo.gl, van de deelknop op een telefoon)
// in het veld "locatie" door coördinaten, zodat de build zelf nooit van Google afhangt.
import { writeFileSync } from 'node:fs';
import { EENHEDEN, leesBestand, lijst } from '../src/lib/bestanden.mjs';
import { leesLocatie } from '../src/lib/locatie.mjs';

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

for (const naam of lijst(EENHEDEN).filter((n) => n.endsWith('.md'))) {
  const pad = `${EENHEDEN}/${naam}`;
  try {
    const { kop, velden, tekst } = leesBestand(pad);
    if (typeof velden.locatie !== 'string') continue;
    const { korteLink } = leesLocatie(velden.locatie);
    if (!korteLink) continue;
    const punt = await volg(korteLink);
    if (!punt || !('lat' in punt)) {
      console.warn(`${naam}: ${korteLink} leverde geen bruikbare coördinaten op`);
      continue;
    }
    kop.set('locatie', `${punt.lat}, ${punt.lng}`);
    writeFileSync(pad, `---\n${kop.toString({ lineWidth: 0 })}---\n${tekst}`);
    console.log(`${naam}: ${korteLink} → ${punt.lat}, ${punt.lng}`);
  } catch (e) {
    // De controle hierna meldt het probleem in gewone taal.
    console.warn(`${naam} overgeslagen: ${e.message}`);
  }
}

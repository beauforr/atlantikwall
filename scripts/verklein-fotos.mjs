// Verkleint foto's in src/uploads ter plaatse. Naam en formaat blijven gelijk, zodat
// verwijzingen blijven kloppen. Metadata (ook GPS) verdwijnt.
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { FOTOFORMATEN, UPLOADS, lijst } from '../src/lib/bestanden.mjs';

const MAX = 2000; // pixels, langste zijde

for (const naam of lijst(UPLOADS).filter((n) => /\.(jpe?g|png|webp)$/i.test(n))) {
  const pad = `${UPLOADS}/${naam}`;
  try {
    const bron = readFileSync(pad);
    const { width, height, exif, xmp, iptc, comments, format } = await sharp(bron).metadata();
    // Wat hier al door ging, is klein genoeg en heeft geen metadata: nooit twee keer comprimeren.
    if (Math.max(width, height) <= MAX && !exif && !xmp && !iptc && !comments?.length) continue;
    // Geen echte foto: de controle meldt dat in gewone taal.
    if (!FOTOFORMATEN.includes(format)) continue;

    const beeld = sharp(bron)
      .autoOrient()
      .resize({ width: MAX, height: MAX, fit: 'inside', withoutEnlargement: true });
    const klein = await {
      jpeg: () => beeld.jpeg({ quality: 80, mozjpeg: true }),
      png: () => beeld.png({ compressionLevel: 9 }),
      webp: () => beeld.webp({ quality: 80 }),
    }
      [format]()
      .toBuffer();
    writeFileSync(pad, klein);
    console.log(`${naam}: ${kb(bron.length)} → ${kb(statSync(pad).size)}`);
  } catch (e) {
    // Niet stoppen: de controle meldt een onleesbare foto in gewone taal als ze gebruikt wordt.
    console.warn(`${naam} overgeslagen: ${e.message}`);
  }
}

function kb(bytes) {
  return `${Math.round(bytes / 1024)} kB`;
}

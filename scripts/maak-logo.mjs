// Maakt uit src/assets/logo.png (zwarte inkt op wit, met transparante achtergrond) alle afgeleide
// beelden: een versie voor donkere achtergronden, het PNG-browsericoon en het telefoonicoon.
// Opnieuw draaien na een nieuw logo: npm run logo
import sharp from 'sharp';

const BRON = 'src/assets/logo.png';
const ZWART = '#0d0d0c';

/** Voor donkere achtergronden: inkt en papier wisselen om, de transparantie blijft. */
const donker = (beeld) => sharp(beeld).negate({ alpha: false });

const bron = await sharp(BRON).png().toBuffer();
await donker(bron).png({ palette: true, quality: 95, compressionLevel: 9 }).toFile('src/assets/logo-donker.png');

// Het browsericoon blijft de eenvoudige bunker uit public/favicon.svg: het logo is te fijn voor 16-32 px.
// Daaruit komen de PNG's: 32 px voor browsers zonder SVG-icoon, 96 px voor Google (dat vraagt meer dan 48 px).
for (const maat of [32, 96]) {
  await sharp('public/favicon.svg', { density: 288 }).resize(maat, maat).png({ compressionLevel: 9 }).toFile(`public/favicon-${maat}.png`);
}

// Telefoons willen een vierkant zonder transparantie: het volledige logo op de zwarte balkkleur.
const rand = 14;
await sharp({ create: { width: 180, height: 180, channels: 4, background: ZWART } })
  .composite([{ input: await donker(bron).resize(180 - 2 * rand).png().toBuffer(), left: rand, top: rand }])
  .png({ compressionLevel: 9 })
  .toFile('public/apple-touch-icon.png');

console.log('Logo verwerkt: src/assets/logo-donker.png, public/favicon-32.png, favicon-96.png, apple-touch-icon.png');

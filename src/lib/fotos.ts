import type { ImageMetadata } from 'astro';
import { getImage } from 'astro:assets';

const bestanden = import.meta.glob<ImageMetadata>(
  // Ook "Foto.Jpg": de extensie mag in hoofdletters, kleine letters of gemengd staan.
  '/src/uploads/**/*.{[jJ][pP][gG],[jJ][pP][eE][gG],[pP][nN][gG],[wW][eE][bB][pP]}',
  { eager: true, import: 'default' },
);

/** Zoekt de foto bij een CMS-pad als "/uploads/bunker.jpg". */
export function foto(pad: string): ImageMetadata {
  const gevonden = bestanden[`/src${pad}`];
  if (!gevonden) throw new Error(`Foto niet gevonden: ${pad}`);
  return gevonden;
}

/** Eén verkleinde WebP. Lijntekeningen (emblemen) willen een hogere kwaliteit dan foto's. */
export const verklein = (pad: string, width: number, quality = 72) =>
  getImage({ src: foto(pad), width, format: 'webp', quality });

/** WebP in meerdere breedtes; de browser kiest zelf de kleinste die volstaat. */
export async function responsief(pad: string, sizes: string) {
  const src = foto(pad);
  const widths = [480, 960, 1600].filter((w) => w < src.width);
  const beeld = await getImage({
    src,
    width: Math.min(src.width, 1600),
    widths: widths.length ? widths : undefined,
    sizes,
    format: 'webp',
    quality: 72,
  });
  return {
    src: beeld.src,
    srcset: beeld.srcSet.attribute || undefined,
    sizes,
    width: beeld.attributes.width as number,
    height: beeld.attributes.height as number,
  };
}

const voorbeelden = new Map<string, Promise<string>>();

/**
 * Een piepklein voorbeeld (16 px breed) als data-URL: de browser rekt het wazig uit zolang de echte
 * foto laadt. Zo staat er meteen iets met de juiste kleuren, in plaats van een leeg vlak.
 */
export function voorbeeld(pad: string) {
  let gevonden = voorbeelden.get(pad);
  if (!gevonden) {
    gevonden = import('sharp').then(async ({ default: sharp }) => {
      const buffer = await sharp(`src${pad}`).rotate().resize(16).webp({ quality: 50 }).toBuffer();
      return `data:image/webp;base64,${buffer.toString('base64')}`;
    });
    voorbeelden.set(pad, gevonden);
  }
  return gevonden;
}

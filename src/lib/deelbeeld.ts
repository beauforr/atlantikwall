import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import satori from 'satori';
import sharp from 'sharp';

/** Het beeld dat WhatsApp, Facebook en dergelijke tonen bij een gedeelde link. */
export interface Deelbeeld {
  titel: string;
  boven?: string;
  onder?: string;
  /** Treden van het schietgat, zoals op de pagina zelf. */
  treden: number;
  /** Pad onder src, bv. "/uploads/bunker.jpg" zoals het CMS het bewaart. */
  foto?: string;
  /** Het hele beeld tonen, gecentreerd op zwart, in plaats van bij te snijden (voor het logo). */
  passend?: boolean;
}

const BREED = 1200;
const HOOG = 630;
const RAND = 36;
const STAP = 13;

const letter = (pakket: string, set: string, dikte: number) =>
  readFileSync(`node_modules/@fontsource/${pakket}/files/${pakket}-${set}-${dikte}-normal.woff`);
const fonts = (
  [
    ['Sjabloon', 'big-shoulders-stencil', 700],
    ['Gewoon', 'barlow', 400],
  ] as const
).flatMap(([name, pakket, weight]) => [
  { name, weight, data: letter(pakket, 'latin', weight) },
  { name: `${name}Ext`, weight, data: letter(pakket, 'latin-ext', weight) },
]);

const muur = sharp('src/assets/beton-bekisting.webp').resize(BREED, HOOG, { fit: 'cover' }).toBuffer();

/** Dezelfde getrapte randen als .trede in site.css: licht van boven. */
function schietgat(treden: number) {
  let svg = '';
  for (let n = 0; n < treden; n++) {
    const [a, b] = [RAND + n * STAP, RAND + (n + 1) * STAP];
    const [r, o, ri, oi] = [BREED - a, HOOG - a, BREED - b, HOOG - b];
    const vlak = (punten: string, kleur: string) => `<path d="M${punten}z" fill="${kleur}"/>`;
    svg +=
      vlak(`${a} ${a}H${r}V${o}H${a}`, 'rgba(0,0,0,.13)') +
      vlak(`${a} ${a}H${r}L${ri} ${b}H${b}`, 'rgba(0,0,0,.46)') +
      vlak(`${r} ${a}V${o}L${ri} ${oi}V${b}`, 'rgba(0,0,0,.3)') +
      vlak(`${a} ${o}H${r}L${ri} ${oi}H${b}`, 'rgba(255,255,255,.2)') +
      vlak(`${a} ${a}V${o}L${b} ${oi}V${b}`, 'rgba(0,0,0,.36)');
  }
  const m = RAND + treden * STAP;
  svg += `<path d="M${m} ${m}H${BREED - m}V${HOOG - m}H${m}z" fill="#0d0d0c"/>`;
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${BREED}" height="${HOOG}">${svg}</svg>`,
  );
}

/** De grootste letter waarbij de titel op hoogstens twee regels past. */
function lettergrootte(titel: string, breedte: number) {
  for (const px of [150, 128, 108, 92, 78, 66]) {
    let regels = 1;
    let vol = 0;
    for (const woord of titel.split(/\s+/)) {
      const w = woord.length * px * 0.43;
      if (vol && vol + px * 0.25 + w > breedte) [regels, vol] = [regels + 1, w];
      else vol += (vol ? px * 0.25 : 0) + w;
      if (w > breedte) regels = 99;
    }
    if (regels === 1 || (regels === 2 && px <= 108)) return px;
  }
  return 56;
}

// Verhoog dit als het ontwerp hieronder verandert: dan worden alle beelden opnieuw gemaakt.
const VERSIE = 2;
const BEWAARD = '.astro-cache/deel';

/** Een beeld tekenen duurt even; wat niet veranderd is, komt uit de cache. */
export async function deelbeeld(velden: Deelbeeld) {
  const sleutel = createHash('sha256').update(JSON.stringify([VERSIE, velden]));
  if (velden.foto) sleutel.update(readFileSync(`src${velden.foto}`));
  const pad = `${BEWAARD}/${sleutel.digest('hex')}.jpg`;
  if (existsSync(pad)) return readFileSync(pad);
  const beeld = await maakDeelbeeld(velden);
  mkdirSync(BEWAARD, { recursive: true });
  writeFileSync(pad, beeld);
  return beeld;
}

async function maakDeelbeeld({ titel, boven, onder, treden, foto, passend }: Deelbeeld) {
  const m = RAND + treden * STAP;
  const [breed, hoog] = [BREED - 2 * m, HOOG - 2 * m];
  const fotobreedte = foto ? Math.round(breed * 0.48) : 0;
  const tekstbreedte = breed - fotobreedte;

  const regel = (tekst: string | undefined, style: object) =>
    tekst ? { type: 'div', props: { style: { width: tekstbreedte - 88, ...style }, children: tekst } } : null;
  const tekst = await satori(
    {
      type: 'div',
      props: {
        style: {
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          width: '100%',
          height: '100%',
          paddingLeft: 44,
          paddingRight: 44,
          color: '#c9c7c0',
          fontFamily: 'Gewoon, GewoonExt',
          fontSize: 32,
          lineHeight: 1.3,
        },
        children: [
          regel(boven, {}),
          regel(titel, {
            color: '#f1efe9',
            fontFamily: 'Sjabloon, SjabloonExt',
            fontSize: lettergrootte(titel, tekstbreedte - 88),
            lineHeight: 1,
            margin: '10px 0 14px',
          }),
          regel(onder, { display: 'block', lineClamp: 2 }),
        ].filter(Boolean),
      },
    } as Parameters<typeof satori>[0],
    { width: tekstbreedte, height: hoog, fonts },
  );

  const lagen = [
    { input: schietgat(treden), left: 0, top: 0 },
    { input: Buffer.from(tekst), left: m, top: m },
  ];
  if (foto) {
    const rand = passend ? Math.round(hoog * 0.1) : 0;
    const input = await sharp(`src${foto}`)
      .rotate()
      .resize(fotobreedte - 2 * rand, hoog - 2 * rand, { fit: passend ? 'contain' : 'cover', background: '#0d0d0c' })
      .extend({ top: rand, bottom: rand, left: rand, right: rand, background: '#0d0d0c' })
      .flatten({ background: '#0d0d0c' })
      .toBuffer();
    lagen.push({ input, left: m + tekstbreedte, top: m });
  }
  return sharp(await muur).composite(lagen).jpeg({ quality: 80 }).toBuffer();
}

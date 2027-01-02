// Gedeeld door de scripts die vóór de build draaien.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseDocument } from 'yaml';

export const EENHEDEN = 'src/content/eenheden';
/** De pagina's van de rubriek "Buiten de Atlantikwall". */
export const BUITENMAP = 'src/content/buiten';
export const UPLOADS = 'src/uploads';
export const OMLEIDINGEN = 'omleidingen.json';
/** Wat een foto echt moet zijn, los van de extensie in haar naam. */
export const FOTOFORMATEN = ['jpeg', 'png', 'webp'];

/** Verhuisde eenheden: oud pad → nieuw pad, bv. { "aok-15/kva-x": "aok-07/kva-x" }. */
export const leesOmleidingen = (wortel = '.') => {
  const pad = join(wortel, OMLEIDINGEN);
  return existsSync(pad) ? JSON.parse(readFileSync(pad, 'utf8')) : {};
};

/** Alle bestanden onder een map, als paden met "/" relatief aan die map. */
export function lijst(map) {
  return readdirSync(map, { recursive: true, withFileTypes: true })
    .filter((d) => d.isFile() && !d.name.startsWith('.'))
    .map((d) =>
      join(d.parentPath, d.name)
        .slice(join(map).length + 1)
        .replaceAll('\\', '/'),
    )
    .sort();
}

/** Splitst een Markdown-bestand in YAML-kop en tekst. Gooit een fout bij ongeldige YAML. */
export function leesBestand(pad) {
  const bron = readFileSync(pad, 'utf8').replace(/^\uFEFF/, '');
  const delen = /^---[ \t]*\r?\n(?:([\s\S]*?)\r?\n)?---[ \t]*(?:\r?\n([\s\S]*))?$/.exec(bron);
  if (!delen) throw new Error('het bestand heeft geen geldige kop met velden (tussen --- en ---)');
  const kop = parseDocument(delen[1] ?? '');
  if (kop.errors.length) throw new Error(`de velden zijn onleesbaar: ${kop.errors[0].message}`);
  return { kop, velden: kop.toJS() ?? {}, tekst: delen[2] ?? '' };
}

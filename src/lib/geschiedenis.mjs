import { execFileSync } from 'node:child_process';

const MAP = 'src/content/eenheden';
const INDEX = new RegExp(`^${MAP}/(.+)/index\\.md$`);
/** Zo lang heet een eenheid "nieuw" in de lijsten. */
const NIEUW_DAGEN = 30;
/** Kwamen er sindsdien meer bij dan dit, dan zegt "nieuw" niets meer en krijgt geen ervan het label. */
const NIEUW_HOOGSTENS = 8;

const git = (...args) =>
  execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });

/**
 * Leest de geschiedenis van src/content/eenheden één keer: per eenheid de datum van de commit die
 * haar index.md aanmaakte (toegevoegd) en van de laatste commit die ze wijzigde (gewijzigd). Nog
 * niet bewaarde wijzigingen zijn "nu". Zonder git (of zonder geschiedenis) leeg.
 *
 * De workflow haalt daarvoor de volledige geschiedenis op, maar zonder oude foto's
 * (fetch-depth: 0, filter: blob:none): --no-renames heeft enkel de lijst van bestanden nodig.
 */
function lees() {
  const toegevoegd = new Map();
  const gewijzigd = new Map();
  try {
    // Nieuwste eerst: bij "gewijzigd" wint de eerste vermelding, bij "toegevoegd" de laatste.
    const log = git('log', '--no-renames', '--name-status', '--format=%x00%aI', '--', MAP);
    for (const blok of log.split('\0').filter(Boolean)) {
      const [datum, ...regels] = blok.trim().split('\n');
      const iso = new Date(datum.trim()).toISOString();
      for (const regel of regels) {
        const [status, bestand] = regel.trim().split('\t');
        const m = bestand && INDEX.exec(bestand);
        if (!m) continue;
        if (!gewijzigd.has(m[1])) gewijzigd.set(m[1], iso);
        if (status === 'A') toegevoegd.set(m[1], iso);
      }
    }
    const nu = new Date().toISOString();
    for (const regel of git('status', '--porcelain', '--untracked-files=all', '--', MAP).split('\n')) {
      const m = INDEX.exec(regel.slice(3).trim());
      if (!m) continue;
      gewijzigd.set(m[1], nu);
      if (regel.startsWith('??') || regel.startsWith('A')) toegevoegd.set(m[1], nu);
    }
  } catch {
    // Geen git: dan toont de site geen datums.
  }
  return { toegevoegd, gewijzigd };
}

let bewaard;
let gelezen = 0;
/** Tijdens de build één keer; in `astro dev` hooguit om de 10 seconden opnieuw. */
function geschiedenis() {
  if (!bewaard || (!import.meta.env?.PROD && Date.now() - gelezen > 10_000)) {
    bewaard = lees();
    gelezen = Date.now();
  }
  return bewaard;
}

/** @returns {Map<string, string>} pad van de eenheid ("aok-15/kva-b") → ISO-datum van toevoegen */
export const toegevoegdOp = () => geschiedenis().toegevoegd;

/** @returns {Map<string, string>} pad van de eenheid → ISO-datum van de laatste wijziging */
export const gewijzigdOp = () => geschiedenis().gewijzigd;

/**
 * Kwam deze eenheid de laatste 30 dagen bij? Niet wat er op de allereerste dag in stond: dat is de
 * eerste versie van de site, niet iets nieuws. En ook niet wat met een hele lading tegelijk kwam (een
 * import van tientallen posities): als bijna alles nieuw heet, valt er niets meer op.
 */
export function isNieuw(pad, nu = new Date()) {
  const { toegevoegd } = geschiedenis();
  const datum = toegevoegd.get(pad);
  if (!datum) return false;
  const eerste = [...toegevoegd.values()].reduce((a, b) => (a < b ? a : b));
  if (datum.slice(0, 10) === eerste.slice(0, 10)) return false;
  if (nu.getTime() - new Date(datum).getTime() >= NIEUW_DAGEN * 24 * 60 * 60 * 1000) return false;
  const sindsdien = [...toegevoegd.values()].filter((d) => d.slice(0, 10) >= datum.slice(0, 10)).length;
  return sindsdien <= NIEUW_HOOGSTENS;
}

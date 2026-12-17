// Controleert alle inhoud vóór de build. Bij een fout stopt de build, en blijft de
// vorige versie van de site online. De meldingen zijn bedoeld om door te sturen.
import { rmSync, writeFileSync } from 'node:fs';
import { controleerInhoud } from '../src/lib/controle.mjs';

const RAPPORT = 'controle-rapport.md';
const { fouten, eenheden, fotos } = await controleerInhoud();

rmSync(RAPPORT, { force: true });
if (fouten.length) {
  const rapport = fouten
    .map(({ waar, wat }) => `- **${waar}**: ${wat}${/[.?]$/.test(wat) ? '' : '.'}`)
    .join('\n')
    // Het rapport komt in een GitHub-issue: een @ in een naam mag daar niemand verwittigen.
    .replaceAll('@', '@\u200b');
  writeFileSync(RAPPORT, rapport + '\n');
  console.error(
    `\n✗ ${fouten.length} fout(en) in de inhoud. De site wordt niet gepubliceerd.\n\n${rapport}\n`,
  );
  process.exit(1);
}
console.log(`✓ Inhoud in orde: ${eenheden} eenheden, ${fotos} foto('s) in gebruik.`);

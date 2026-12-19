// Controleert alle inhoud vóór de build. Bij een fout stopt de build, en blijft de
// vorige versie van de site online. De meldingen zijn bedoeld om door te sturen.
//
// Waarschuwingen (kleine foto's, conceptvertalingen, posities zonder locatie...) houden de site
// nooit tegen: ze staan in de uitvoer en in de samenvatting van de workflow, niet in het rapport
// dat een issue opent.
import { appendFileSync, rmSync, writeFileSync } from 'node:fs';
import { controleerInhoud } from '../src/lib/controle.mjs';

const RAPPORT = 'controle-rapport.md';
const { fouten, waarschuwingen, eenheden, fotos } = await controleerInhoud();

const regels = (lijst) =>
  lijst
    .map(({ waar, wat }) => `- **${waar}**: ${wat}${/[.?]$/.test(wat) ? '' : '.'}`)
    .join('\n')
    // Komt in GitHub terecht: een @ in een naam mag daar niemand verwittigen.
    .replaceAll('@', '@\u200b');

if (waarschuwingen.length) {
  const tekst = regels(waarschuwingen);
  console.warn(`\n! ${waarschuwingen.length} waarschuwing(en), de site wordt wel gepubliceerd:\n\n${tekst}\n`);
  // In GitHub Actions: zichtbaar in de samenvatting van de run, zonder iets te laten mislukken.
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(
      process.env.GITHUB_STEP_SUMMARY,
      `### Waarschuwingen (houden de site niet tegen)\n\n${tekst}\n`,
    );
  }
}

rmSync(RAPPORT, { force: true });
if (fouten.length) {
  const rapport = regels(fouten);
  writeFileSync(RAPPORT, rapport + '\n');
  console.error(
    `\n✗ ${fouten.length} fout(en) in de inhoud. De site wordt niet gepubliceerd.\n\n${rapport}\n`,
  );
  process.exit(1);
}
console.log(`✓ Inhoud in orde: ${eenheden} eenheden, ${fotos} foto('s) in gebruik.`);

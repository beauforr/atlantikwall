/**
 * "vanaf 10 dec 1941", "10 dec 1941 – 6 feb 1943", "tot 1 jun 1944" of "zonder datum".
 * @param {{ van?: string, tot?: string }} regel
 * @param {ReturnType<import('./vertalingen.mjs').vertaler>} t
 */
export const periode = (regel, t) =>
  regel.van && regel.tot
    ? `${t.datum(regel.van)} – ${t.datum(regel.tot)}`
    : regel.van
      ? t('vanaf', t.datum(regel.van))
      : regel.tot
        ? t('tot', t.datum(regel.tot))
        : t('zonderDatum');

const DAG = 864e5;
const tijdstip = (iso) => Date.parse(`${iso}T00:00:00Z`);

/** Zo lang vervaagt een balk zonder einde (en zonder latere periode in dezelfde rij). */
const UITLOOP = 180 * DAG;

/**
 * Een tijdlijn uit periodes, enkel met de data die er zijn. Een periode zonder einde loopt tot het
 * begin van de volgende in dezelfde rij, of vervaagt over een half jaar, en wordt "open" getekend.
 * @template T
 * @param {{ naam: string, href?: string, periodes: { van?: string, tot?: string, titel: string }[] }[]} rijen
 * @returns {{ jaren: { jaar: number, x: number }[], rijen: { naam: string, href?: string, balken: { x: number, breed: number, open: boolean, titel: string }[] }[], zonderDatum: { naam: string, href?: string }[] } | undefined}
 *   x en breed in procent van de as.
 */
export function maakTijdlijn(rijen) {
  const data = rijen.flatMap((r) => r.periodes.flatMap((p) => [p.van, p.tot].filter(Boolean)));
  if (!data.length) return undefined;
  const jaren = data.map((d) => Number(d.slice(0, 4)));
  // Ruimte voor de uitloop van een open balk.
  const uitlopen = rijen.flatMap((r) => r.periodes.filter((p) => p.van && !p.tot)).map((p) => new Date(tijdstip(p.van) + UITLOOP).getUTCFullYear());
  const eersteJaar = Math.min(...jaren);
  const laatsteJaar = Math.max(...jaren, ...uitlopen);
  const begin = tijdstip(`${eersteJaar}-01-01`);
  const einde = tijdstip(`${laatsteJaar + 1}-01-01`);
  const pct = (t) => ((t - begin) / (einde - begin)) * 100;

  const metDatum = [];
  const zonderDatum = [];
  for (const rij of rijen) {
    const gedateerd = rij.periodes
      .filter((p) => p.van || p.tot)
      .sort((a, b) => (a.van ?? a.tot).localeCompare(b.van ?? b.tot));
    if (!gedateerd.length) {
      zonderDatum.push({ naam: rij.naam, href: rij.href });
      continue;
    }
    const balken = gedateerd.map((p, n) => {
      // Enkel een einddatum: een kort stukje vóór dat einde, open naar links.
      const van = p.van ? tijdstip(p.van) : tijdstip(p.tot) - 60 * DAG;
      const volgende = gedateerd.slice(n + 1).find((q) => q.van && q.van > (p.van ?? ''));
      const tot = p.tot ? tijdstip(p.tot) : volgende ? tijdstip(volgende.van) : Math.min(einde, van + UITLOOP);
      const x = pct(Math.max(begin, van));
      return { x, breed: Math.max(0.8, pct(tot) - x), open: !p.tot || !p.van, titel: p.titel };
    });
    metDatum.push({ naam: rij.naam, href: rij.href, balken });
  }
  return {
    jaren: Array.from({ length: laatsteJaar - eersteJaar + 1 }, (_, n) => ({
      jaar: eersteJaar + n,
      x: pct(tijdstip(`${eersteJaar + n}-01-01`)),
    })),
    rijen: metDatum,
    zonderDatum,
  };
}

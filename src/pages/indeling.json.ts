import { bunkertypes, laadBoom, type Eenheid } from '../lib/boom';

/** Alle eenheden in de volgorde van de boom, en de bunkertypes, voor het zoekvenster. */
export async function GET() {
  const plat = (lijst: Eenheid[]): object[] =>
    lijst.flatMap((e) => [
      { pad: e.pad, href: e.href, titel: e.titel, gebied: e.gebied },
      ...plat(e.kinderen),
    ]);
  const { wortels } = await laadBoom();
  const types = bunkertypes(wortels).map(({ naam, href, eenheden }) => ({
    href,
    titel: naam,
    // "Regelbau 621" erbij, zodat ook zoeken op enkel het nummer lukt.
    gebied: [
      'Bunkertype',
      /^R\d/.test(naam) && `Regelbau ${naam.slice(1)}`,
      eenheden.length === 1 ? '1 plaats' : `${eenheden.length} plaatsen`,
    ]
      .filter(Boolean)
      .join(', '),
  }));
  return new Response(JSON.stringify({ eenheden: plat(wortels), types }));
}

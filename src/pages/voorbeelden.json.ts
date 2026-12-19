import { laadBoom, voorouders } from '../lib/boom';
import { verklein } from '../lib/fotos';

/**
 * Het kaartje bij een link naar een eenheid (src/lib/eenheidkaart.ts): per pad de naam, het soort,
 * waar ze onder hangt, de bunkertypes en een kleine foto. Zonder vertaalde tekst, dus één bestand
 * voor alle talen; de browser haalt het pas op bij de eerste link waar de muis op rust.
 */
export async function GET() {
  const { alle } = await laadBoom();
  const lijst = await Promise.all(
    alle.map(async (e) => {
      const eerste = e.fotos[0] ?? e.infopagina.fotos[0];
      return [
        e.pad,
        {
          titel: e.titel,
          type: e.type,
          onder: voorouders(e).map((v) => v.titel).join(' › '),
          ...(e.bunkers.length && { bunkers: [...new Set(e.bunkers.map((b) => b.type))].join(', ') }),
          ...(eerste && { foto: (await verklein(eerste.foto, 320)).src }),
        },
      ] as const;
    }),
  );
  return new Response(JSON.stringify(Object.fromEntries(lijst)));
}

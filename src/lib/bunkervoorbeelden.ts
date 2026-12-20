import { bunkertypes, laadBoom, type Bunkertype } from './boom';
import { verklein } from './fotos';
import { vertaler } from './vertalingen.mjs';

/**
 * Een foto die het type toont. Eerst een foto waarvan het bijschrift het typenummer noemt
 * ("R 622", "Regelbau 622"); dan de eerste foto van een plaats met enkel dit type; anders de eerste
 * foto van een plaats waar het voorkomt. Zo toont het kaartje zo vaak mogelijk de bunker zelf.
 */
function fotoVan({ naam, eenheden }: Bunkertype) {
  const nummer = /\d+[a-z]?$/i.exec(naam)?.[0];
  const noemt = nummer && new RegExp(`(^|[^\\d])${nummer}([^\\d]|$)`, 'i');
  const alle = eenheden.flatMap((e) => e.fotos.map((f) => ({ f, enkel: e.bunkers.length === 1 })));
  return (
    (noemt && alle.find(({ f }) => noemt.test(String(f.bijschrift ?? ''))))?.f ??
    alle.find(({ enkel }) => enkel)?.f ??
    alle[0]?.f
  );
}

/**
 * Het kaartje bij een link naar een bunkertype (src/lib/bunkerkaart.ts): per slug de naam, het
 * aantal plaatsen (al in de taal van de pagina) en een kleine foto.
 */
export async function bunkerVoorbeelden(taal: string) {
  const t = vertaler(taal);
  const { wortels } = await laadBoom();
  const lijst = await Promise.all(
    bunkertypes(wortels).map(async (type) => {
      const foto = fotoVan(type);
      return [
        type.slug,
        {
          naam: type.naam,
          plaatsen: t('plaatsen', type.eenheden.length),
          ...(foto && { foto: (await verklein(foto.foto, 320)).src }),
        },
      ] as const;
    }),
  );
  return Object.fromEntries(lijst);
}

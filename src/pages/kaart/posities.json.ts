import { laadBoom, posities, sectorVan } from '../../lib/boom';
import { bunkerSlug } from '../../lib/bunkers.mjs';
import { verklein } from '../../lib/fotos';

/**
 * Alle posities als GeoJSON, gemaakt tijdens de build. Elke kaart op de site leest dit bestand, in
 * elke taal: het adres van een positie maakt de kaart zelf (pad + taal), toestand en toegang staan
 * er onvertaald in, net als de KVA (sector) en de bunkertypes (als slug).
 */
export async function GET() {
  const { wortels } = await laadBoom();
  const features = await Promise.all(
    posities(wortels).map(async (e) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [e.locatie.lng, e.locatie.lat] },
      properties: {
        pad: e.pad,
        titel: e.titel,
        type: e.type,
        ouder: e.ouder?.titel,
        toestand: e.toestand,
        toegang: e.toegang,
        // Voor de filters op de kaart: de KVA waaronder de positie valt, en haar bunkertypes.
        sector: sectorVan(e)?.titel,
        bunkers: [...new Set(e.bunkers.map((b) => bunkerSlug(b.type)))],
        foto: e.fotos[0] && (await verklein(e.fotos[0].foto, 480)).src,
      },
    })),
  );
  return new Response(JSON.stringify({ type: 'FeatureCollection', features }));
}

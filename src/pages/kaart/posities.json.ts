import { laadBoom, posities } from '../../lib/boom';
import { verklein } from '../../lib/fotos';

/** Alle posities als GeoJSON, gemaakt tijdens de build. Elke kaart op de site leest dit bestand. */
export async function GET() {
  const { wortels } = await laadBoom();
  const features = await Promise.all(
    posities(wortels).map(async (e) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [e.locatie.lng, e.locatie.lat] },
      properties: {
        pad: e.pad,
        href: e.href,
        titel: e.titel,
        type: e.type,
        ouder: e.ouder?.titel,
        toestand: e.toestand,
        toegang: e.toegang,
        foto: e.fotos[0] && (await verklein(e.fotos[0].foto, 480)).src,
      },
    })),
  );
  return new Response(JSON.stringify({ type: 'FeatureCollection', features }));
}

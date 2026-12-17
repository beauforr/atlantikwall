import type { APIRoute, GetStaticPaths } from 'astro';
import { getEntry } from 'astro:content';
import { bunkertypes, heeftInfopagina, laadBoom, voorouders } from '../../lib/boom';
import { deelbeeld, type Deelbeeld } from '../../lib/deelbeeld';
import { INFOPAGINA } from '../../lib/schema.mjs';
import { uitleg } from '../../lib/types.mjs';

export const getStaticPaths = (async () => {
  const start = (await getEntry('startpagina', 'startpagina'))!.data;
  const { wortels, alle } = await laadBoom();
  const beeld = (pad: string, velden: Deelbeeld) => ({ params: { pad }, props: velden });

  return [
    beeld('start', { titel: start.titel, onder: start.ondertitel, treden: 5, foto: '/assets/kust.webp' }),
    ...alle.map((e) =>
      beeld(e.pad, {
        titel: e.titel,
        boven: uitleg[e.type],
        onder: e.gebied,
        foto: e.fotos[0]?.foto,
        treden: Math.min(voorouders(e).length + 2, 5),
      }),
    ),
    ...alle.filter(heeftInfopagina).map((e) =>
      beeld(`${e.pad}/${INFOPAGINA}`, {
        titel: 'Bezettende troepen',
        boven: e.titel,
        onder: e.gebied,
        foto: e.infopagina.fotos[0]?.foto,
        treden: Math.min(voorouders(e).length + 3, 5),
      }),
    ),
    ...bunkertypes(wortels).map((t) =>
      beeld(`bunkertypes/${t.slug}`, {
        titel: t.naam,
        boven: 'Bunkertype',
        onder: t.eenheden.length === 1 ? '1 plaats' : `${t.eenheden.length} plaatsen`,
        foto: t.eenheden.find((e) => e.fotos.length)?.fotos[0].foto,
        treden: 3,
      }),
    ),
  ];
}) satisfies GetStaticPaths;

export const GET: APIRoute<Deelbeeld> = async ({ props }) =>
  new Response(new Uint8Array(await deelbeeld(props)), {
    headers: { 'Content-Type': 'image/jpeg' },
  });

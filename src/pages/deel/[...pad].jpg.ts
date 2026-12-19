import type { APIRoute, GetStaticPaths } from 'astro';
import { getEntry } from 'astro:content';
import { bunkertypes, heeftInfopagina, laadBoom, voorouders } from '../../lib/boom';
import { deelbeeld, type Deelbeeld } from '../../lib/deelbeeld';
import { INFOPAGINA } from '../../lib/schema.mjs';
import { STANDAARDTAAL, TALEN, vertaald } from '../../lib/talen.mjs';
import { uitleg } from '../../lib/types.mjs';
import { vertaler } from '../../lib/vertalingen.mjs';

export const getStaticPaths = (async () => {
  const start = (await getEntry('startpagina', 'startpagina'))!.data;
  const { wortels, alle } = await laadBoom();
  const types = bunkertypes(wortels);
  const beeld = (pad: string, velden: Deelbeeld) => ({ params: { pad }, props: velden });

  // De beelden van een eenheid hebben enkel namen, in elke taal dezelfde. Wat tekst van de site
  // bevat, bestaat per taal: /deel/start.jpg, /deel/en/start.jpg.
  const perTaal = TALEN.flatMap((taal) => {
    const t = vertaler(taal);
    const voor = taal === STANDAARDTAAL ? '' : `${taal}/`;
    return [
      beeld(`${voor}start`, {
        titel: vertaald(start, 'titel', taal)!.tekst,
        onder: vertaald(start, 'ondertitel', taal)?.tekst,
        treden: 5,
        foto: '/assets/logo-donker.png',
        passend: true,
      }),
      ...alle.filter(heeftInfopagina).map((e) =>
        beeld(`${voor}${e.pad}/${INFOPAGINA}`, {
          titel: t('bezettendeTroepen'),
          boven: e.titel,
          onder: e.gebied,
          foto: e.infopagina.fotos[0]?.foto,
          treden: Math.min(voorouders(e).length + 3, 5),
        }),
      ),
      ...types.map((type) =>
        beeld(`${voor}bunkertypes/${type.slug}`, {
          titel: type.naam,
          boven: t('bunkertype'),
          onder: t('plaatsen', type.eenheden.length),
          foto: type.eenheden.find((e) => e.fotos.length)?.fotos[0].foto,
          treden: 3,
        }),
      ),
    ];
  });

  return [
    ...perTaal,
    ...alle.map((e) =>
      beeld(e.pad, {
        titel: e.titel,
        boven: uitleg[e.type],
        onder: e.gebied,
        foto: e.fotos[0]?.foto,
        treden: Math.min(voorouders(e).length + 2, 5),
      }),
    ),
  ];
}) satisfies GetStaticPaths;

export const GET: APIRoute<Deelbeeld> = async ({ props }) =>
  new Response(new Uint8Array(await deelbeeld(props)), {
    headers: { 'Content-Type': 'image/jpeg' },
  });

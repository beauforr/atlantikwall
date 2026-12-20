import type { APIContext } from 'astro';
import { bunkerVoorbeelden } from '../../lib/bunkervoorbeelden';
import { andereTalen } from '../../lib/url';

export const getStaticPaths = andereTalen;

/** Het kaartje bij een link naar een bunkertype, in het Engels of Frans. */
export const GET = async ({ params }: APIContext) =>
  new Response(JSON.stringify(await bunkerVoorbeelden(params.taal!)));

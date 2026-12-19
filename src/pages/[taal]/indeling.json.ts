import type { APIContext } from 'astro';
import { indeling } from '../../lib/indeling';
import { andereTalen } from '../../lib/url';

export const getStaticPaths = andereTalen;

/** Het zoekvenster in het Engels of Frans. */
export const GET = async ({ params }: APIContext) =>
  new Response(JSON.stringify(await indeling(params.taal!)));

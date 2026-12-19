import type { APIRoute } from 'astro';
import { maakFeed } from '../../lib/feed';
import { andereTalen } from '../../lib/url';

export const getStaticPaths = andereTalen;

/** De nieuwste eenheden als RSS, in het Engels of Frans. */
export const GET: APIRoute = ({ params, site, url }) => maakFeed(params.taal!, site ?? url);

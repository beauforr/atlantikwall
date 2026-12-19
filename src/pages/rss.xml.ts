import type { APIRoute } from 'astro';
import { maakFeed } from '../lib/feed';

/** De nieuwste eenheden als RSS, in het Nederlands. */
export const GET: APIRoute = ({ site, url }) => maakFeed('nl', site ?? url);

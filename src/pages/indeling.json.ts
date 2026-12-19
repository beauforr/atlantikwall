import { indeling } from '../lib/indeling';

/** Het zoekvenster: eenheden, bunkertypes, troepen en bijschriften, in het Nederlands. */
export const GET = async () => new Response(JSON.stringify(await indeling('nl')));

import { bunkerVoorbeelden } from '../lib/bunkervoorbeelden';

/** Het kaartje bij een link naar een bunkertype, in het Nederlands. */
export const GET = async () => new Response(JSON.stringify(await bunkerVoorbeelden('nl')));

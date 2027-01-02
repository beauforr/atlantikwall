import { getCollection, type CollectionEntry } from 'astro:content';
import { BUITEN, schrijfWN } from './schema.mjs';
import { link } from './url';

export interface Buitenpagina extends Omit<CollectionEntry<'buiten'>['data'], 'tekst_en' | 'tekst_fr'> {
  /** De bestandsnaam, tegelijk het laatste deel van het adres. */
  slug: string;
  /** De Nederlandse beschrijving (de tekst onder de velden). */
  tekst: string;
  tekst_en?: string;
  tekst_fr?: string;
}

async function lees(): Promise<Buitenpagina[]> {
  return (await getCollection('buiten'))
    .map(({ id, data, body }) => ({
      ...data,
      slug: id,
      tekst: schrijfWN(body ?? ''),
      tekst_en: schrijfWN(data.tekst_en),
      tekst_fr: schrijfWN(data.tekst_fr),
    }))
    .sort(
      (a, b) =>
        (a.volgorde ?? Infinity) - (b.volgorde ?? Infinity) || a.titel.localeCompare(b.titel, 'nl', { numeric: true }),
    );
}

let bewaard: ReturnType<typeof lees> | undefined;
/**
 * De pagina's van de rubriek "Buiten de Atlantikwall", in volgorde. Zijn er geen, dan bestaat de rubriek
 * niet: geen pagina, en ook geen link in het menu of de voet.
 */
export const laadBuiten = () => (import.meta.env.PROD ? (bewaard ??= lees()) : lees());

/** Het pad zonder taal: van de rubriek zelf, of van één pagina erin. */
export const buitenPad = (slug?: string) => `/${BUITEN}/${slug ? `${slug}/` : ''}`;
export const buitenHref = (taal: string, slug?: string) => link(buitenPad(slug), taal);

/** Voor getStaticPaths: de rubriek zelf (zonder slug) en elke pagina erin, of niets als ze leeg is. */
export async function buitenRoutes() {
  const paginas = await laadBuiten();
  return paginas.length
    ? [{ slug: undefined, pagina: undefined }, ...paginas.map((pagina) => ({ slug: pagina.slug, pagina }))]
    : [];
}

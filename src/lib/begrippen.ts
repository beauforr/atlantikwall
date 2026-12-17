import { getEntry } from 'astro:content';
import { vereenvoudig } from './zoektekst.mjs';
import { uitleg } from './types.mjs';
import { url } from './url';

/** De begrippenlijst, alfabetisch, elk met een eigen anker op /begrippen/. */
export async function laadBegrippen() {
  const { begrippen } = (await getEntry('begrippen', 'begrippen'))!.data;
  return begrippen
    .map((b) => ({ ...b, anker: vereenvoudig(b.naam).replaceAll(' ', '-') }))
    .sort((a, b) => a.naam.localeCompare(b.naam, 'nl'));
}

/** Link naar de uitleg bij een type eenheid, als die in de lijst staat. */
export async function begripHref(type: string) {
  const b = (await laadBegrippen()).find((b) => b.naam === uitleg[type] || b.afkorting === type);
  return b && url(`/begrippen/#${b.anker}`);
}

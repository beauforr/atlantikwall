import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { begrippenSchema, bunkertypesSchema, eenheidSchema, startpaginaSchema } from './lib/schema.mjs';

// De mappenstructuur is de hiërarchie: aok-15/kva-a1/index.md hoort onder aok-15/index.md.
const eenheden = defineCollection({
  loader: glob({
    base: './src/content/eenheden',
    pattern: '**/index.md',
    generateId: ({ entry }) => entry.replace(/\/?index\.md$/, ''),
  }),
  schema: eenheidSchema,
});

const startpagina = defineCollection({
  loader: glob({ base: './src/content', pattern: 'startpagina.md' }),
  schema: startpaginaSchema,
});

const begrippen = defineCollection({
  loader: glob({ base: './src/content', pattern: 'begrippen.md' }),
  schema: begrippenSchema,
});

const bunkertypes = defineCollection({
  loader: glob({ base: './src/content', pattern: 'bunkertypes.md' }),
  schema: bunkertypesSchema,
});

export const collections = { eenheden, startpagina, begrippen, bunkertypes };

import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { docsSchema } from '@astrojs/starlight/schema';

// The site renders the hub's docs/ folder in place: one copy for agents and people (docs/04-public-docs-site.md §1).
export const collections = {
  docs: defineCollection({
    loader: glob({ base: '../../../docs', pattern: '**/[^_]*.{md,mdx}' }),
    schema: docsSchema(),
  }),
};

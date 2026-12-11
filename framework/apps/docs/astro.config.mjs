import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import { remarkDocs } from './src/remark-docs.ts';

// GitHub Pages serves the hub's site at https://openv-fivem.github.io/openv/ (docs/04-public-docs-site.md §5).
const site = 'https://openv-fivem.github.io';
const base = '/openv';
const docsDir = fileURLToPath(new URL('../../../docs', import.meta.url));

export default defineConfig({
  site,
  base,
  markdown: { remarkPlugins: [[remarkDocs, { docsDir, base }]] },
  integrations: [
    starlight({
      title: 'OpenV',
      description: 'A server-authoritative FiveM framework and the complete roleplay server built on it.',
      social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/OpenV-FiveM/openv' }],
      editLink: { baseUrl: 'https://github.com/OpenV-FiveM/openv/edit/main/docs/' },
      lastUpdated: false,
      sidebar: [
        {
          label: 'Introduction',
          items: [{ slug: 'index', label: 'Welcome' }, 'feature-catalogue', 'sandbox-parity'],
        },
        {
          label: 'Architecture',
          items: [
            '00-vision-and-architecture',
            '01-workspace-and-tooling',
            '02-core-kernel-spec',
            '03-control-plane-and-ui',
            '04-public-docs-site',
            '05-roadmap',
            '06-realtime-sidecar',
          ],
        },
        {
          label: 'Phase 4 inventory',
          collapsed: true,
          items: [{ autogenerate: { directory: 'inventory/phase-4' } }],
        },
        { label: 'Server owners', items: [{ autogenerate: { directory: 'guides/owners' } }] },
        { label: 'Module developers', items: [{ autogenerate: { directory: 'guides/modules' } }] },
        { label: 'Reference', items: [{ autogenerate: { directory: 'reference' } }] },
        { label: 'Decisions', items: ['decisions'] },
      ],
    }),
  ],
});

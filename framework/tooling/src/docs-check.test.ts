import { describe, expect, it } from 'vitest';
import { checkFrontmatter, internalLinks } from './docs-check.ts';

describe('docs-check', () => {
  it('requires title and description', () => {
    expect(checkFrontmatter('a.md', '---\ntitle: A\ndescription: B\n---\n# A')).toEqual([]);
    expect(checkFrontmatter('a.md', '---\ntitle: A\n---\n').map((i) => i.message)).toEqual([
      'frontmatter has no description',
    ]);
    expect(checkFrontmatter('a.md', '# A')).toHaveLength(1);
  });

  it('collects internal links outside code', () => {
    const md = '[a](./a.md) [b](https://x.y) [c](/02-x/#y) `[d](e.md)`\n```\n[f](g.md)\n```';
    expect(internalLinks(md)).toEqual(['./a.md', '/02-x/']);
  });
});

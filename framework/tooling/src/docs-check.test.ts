import { describe, expect, it } from 'vitest';
import { checkFrontmatter, internalLinks } from './docs-check.ts';

describe('docs-check', () => {
  it('requires title and description', () => {
    expect(checkFrontmatter('a.md', '---\ntitle: A\ndescription: B\n---\n# A')).toEqual([]);
    expect(checkFrontmatter('a.md', '---\ntitle: A\n---\n').map((i) => i.message)).toEqual([
      'frontmatter has no description',
    ]);
    expect(checkFrontmatter('a.md', '# A')).toHaveLength(1);
    expect(checkFrontmatter('a.md', '---\ntitle: A\ndescription: x: y\n---\n')).toHaveLength(1);
    expect(checkFrontmatter('a.md', '---\ntitle: A\ndescription: "x: y"\n---\n')).toEqual([]);
  });

  it('collects internal links outside code', () => {
    const md = '[a](./a.md) [b](https://x.y) [c](/02-x/#y) `[d](e.md)`\n```\n[f](g.md)\n```';
    expect(internalLinks(md)).toEqual(['./a.md', '/02-x/']);
  });
});

describe('docs-check contract checks', () => {
  it('finds undocumented and unknown names', async () => {
    const { crossCheck } = await import('./docs-check.ts');
    const page = '| `a:one` | x |\n| `a:ghost` | y |\nsee `a:two now`';
    const issues = crossCheck('p.md', page, ['a:one', 'a:two', 'a:three'], /^a:\w+$/).map((i) => i.message);
    expect(issues).toEqual([
      '`a:three` is in @openv/contracts but not documented here',
      '`a:ghost` is documented here but missing from @openv/contracts',
    ]);
  });

  it('compares migrations with database.md', async () => {
    const { checkTables } = await import('./docs-check.ts');
    const issues = checkTables(['ov_a', 'ov_b'], '### `ov_a`\n### `ov_c` (old)').map((i) => i.message);
    expect(issues).toEqual([
      'table `ov_b` is not documented',
      'table `ov_c` is documented but no migration creates it',
    ]);
    expect(
      checkTables(
        ['ov_a'],
        '### `ov_a`\n### `ov_m` (`openv-gone`, migration 0001)',
        (r) => r !== 'openv-gone',
      ),
    ).toEqual([]);
  });

  it('lists natives called in code but missing from the ledger', async () => {
    const { unlistedNatives } = await import('./docs-check.ts');
    const declared = new Set(['GetPlayerPed', 'GetEntityCoords', 'setTimeout', 'DropPlayer']);
    const code =
      'GetPlayerPed(src); obj.DropPlayer(x); // DropPlayer(y)\nsetTimeout(f, 1); GetEntityCoords(p);';
    expect(unlistedNatives(declared, [code], '| `GetPlayerPed`, `GetEntityCoords(entity)` |')).toEqual([]);
    expect(unlistedNatives(declared, ['DropPlayer(1)'], '')).toEqual(['DropPlayer']);
  });
});

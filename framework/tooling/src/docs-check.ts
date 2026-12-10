/**
 * `pnpm docs:check` (docs/04-public-docs-site.md §4). Current checks: Starlight frontmatter (`title`, `description`)
 * and internal links. The contract ↔ reference checks are added together with `docs:gen`.
 */
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { glob } from 'tinyglobby';
import { DOCS_DIR } from './paths.ts';

export interface DocIssue {
  file: string;
  message: string;
}

export function checkFrontmatter(file: string, content: string): DocIssue[] {
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(content);
  if (!match) return [{ file, message: 'missing frontmatter (title, description)' }];
  const issues: DocIssue[] = [];
  for (const key of ['title', 'description']) {
    if (!new RegExp(`^${key}:\\s*\\S`, 'm').test(match[1]!))
      issues.push({ file, message: `frontmatter has no ${key}` });
  }
  return issues;
}

/** Markdown links outside code spans and fences. */
export function internalLinks(content: string): string[] {
  const prose = content.replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '');
  const links: string[] = [];
  for (const m of prose.matchAll(/\]\(([^)\s]+)\)/g)) {
    const target = m[1]!;
    if (/^[a-z]+:/i.test(target) || target.startsWith('#')) continue;
    links.push(target.split('#')[0]!);
  }
  return links;
}

/** Resolves a link from `file` (relative to docs/) to a file under docs/, or undefined if it points nowhere. */
export function resolveLink(docsDir: string, file: string, link: string): string | undefined {
  const candidates: string[] = [];
  if (link.startsWith('/')) {
    const slug = link.replace(/^\/|\/$/g, '');
    candidates.push(path.join(docsDir, `${slug}.md`), path.join(docsDir, slug, 'index.md'));
    if (slug === '') candidates.push(path.join(docsDir, 'index.md'));
  } else {
    const base = path.resolve(docsDir, path.dirname(file), link);
    candidates.push(base, `${base}.md`, path.join(base, 'index.md'));
  }
  return candidates.find((c) => existsSync(c) && path.extname(c) !== '');
}

export async function runDocsCheck(): Promise<DocIssue[]> {
  const files = (await glob(['**/*.md', '**/*.mdx'], { cwd: DOCS_DIR })).sort();
  const issues: DocIssue[] = [];
  for (const file of files) {
    const content = await readFile(path.join(DOCS_DIR, file), 'utf8');
    issues.push(...checkFrontmatter(file, content));
    for (const link of internalLinks(content)) {
      if (!resolveLink(DOCS_DIR, file, link)) issues.push({ file, message: `broken link: ${link}` });
    }
  }
  return issues;
}

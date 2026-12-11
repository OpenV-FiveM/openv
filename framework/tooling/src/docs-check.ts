/**
 * `pnpm docs:check` (docs/04-public-docs-site.md §4): frontmatter, internal links, generated reference up to date,
 * contracts ↔ reference pages, migrations ↔ database.md, and natives used in code ↔ the FXServer API ledger.
 */
import { existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { glob } from 'tinyglobby';
import * as contracts from '@openv/contracts';
import { contractMessages, GENERATED_DIR, generatedReference } from './docs-gen.ts';
import { DOCS_DIR, ROOT } from './paths.ts';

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
  // An unquoted value containing ": " is not valid YAML, and the site build fails on it.
  for (const line of match[1]!.split(/\r?\n/)) {
    const value = /^[a-z]+:\s*(.*)$/.exec(line)?.[1] ?? '';
    if (value.includes(': ') && !/^(['"]).*\1$/.test(value))
      issues.push({ file, message: `frontmatter value needs quotes: ${line.trim()}` });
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
  issues.push(...(await runContractChecks()));
  return issues;
}

// ---------------------------------------------------------------- contracts ↔ reference (docs/04 §4.3)

const backticked = (text: string) => [...text.matchAll(/`([^`\n]+)`/g)].map((m) => m[1]!);
const firstCells = (page: string) =>
  page
    .split('\n')
    .filter((line) => /^\|\s*`/.test(line))
    .flatMap((line) => backticked(line.split('|')[1] ?? ''));

/** Names a contract declares that its page never mentions, and names a page's tables list that no contract has. */
export function crossCheck(
  file: string,
  page: string,
  declared: readonly string[],
  tableName?: RegExp,
): DocIssue[] {
  const mentioned = new Set(backticked(page).flatMap((t) => [t, t.split(' ')[0]!]));
  const issues = declared
    .filter((name) => !mentioned.has(name))
    .map((name) => ({ file, message: `\`${name}\` is in @openv/contracts but not documented here` }));
  if (tableName) {
    const known = new Set(declared);
    for (const name of firstCells(page)) {
      if (tableName.test(name) && !known.has(name))
        issues.push({ file, message: `\`${name}\` is documented here but missing from @openv/contracts` });
    }
  }
  return issues;
}

/**
 * `ov_*` tables created by migrations compared with the `### \`ov_…\`` headings of database.md. A module table's
 * heading names its resource (`### \`ov_x\` (\`openv-gov\`, …)`), others are openv-core's; a table is skipped when its
 * resource isn't checked out.
 */
export function checkTables(
  created: readonly string[],
  databasePage: string,
  present: (resource: string) => boolean = () => true,
): DocIssue[] {
  const documented = new Set(
    [...databasePage.matchAll(/^###\s+`(ov_[a-z0-9_]+)`(?:\s+\(`(openv-[a-z0-9-]+)`)?/gm)]
      .filter((m) => present(m[2] ?? 'openv-core'))
      .map((m) => m[1]!),
  );
  const made = new Set(created);
  const file = 'reference/database.md';
  return [
    ...[...made]
      .filter((t) => !documented.has(t))
      .map((t) => ({ file, message: `table \`${t}\` is not documented` })),
    ...[...documented]
      .filter((t) => !made.has(t))
      .map((t) => ({ file, message: `table \`${t}\` is documented but no migration creates it` })),
  ];
}

/** Standard JavaScript timers the @citizenfx typings also declare; not FXServer APIs. */
const STANDARD_JS = new Set([
  'setTimeout',
  'clearTimeout',
  'setInterval',
  'clearInterval',
  'setImmediate',
  'clearImmediate',
  'queueMicrotask',
]);

/** FXServer functions (declared in the @citizenfx typings) that code calls but the API ledger does not list. */
export function unlistedNatives(
  declared: ReadonlySet<string>,
  sources: readonly string[],
  ledger: string,
): string[] {
  const listed = new Set(
    backticked(ledger).flatMap((t) => [...t.matchAll(/[A-Za-z_]\w*/g)].map((m) => m[0])),
  );
  const used = new Set<string>();
  for (const source of sources) {
    const code = source.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const m of code.matchAll(/(?<![.\w])([A-Za-z_]\w*)\s*\(/g)) if (declared.has(m[1]!)) used.add(m[1]!);
  }
  return [...used].filter((name) => !listed.has(name) && !STANDARD_JS.has(name)).sort();
}

async function citizenfxFunctions(): Promise<Set<string>> {
  const names = new Set<string>();
  const typings = await glob(['node_modules/@citizenfx/{server,client}/*.d.ts'], { cwd: ROOT });
  for (const file of typings) {
    const text = await readFile(path.join(ROOT, file), 'utf8');
    for (const m of text.matchAll(/declare function (\w+)/g)) names.add(m[1]!);
  }
  return names;
}

/** Every keybind id declared in contracts. */
function contractKeybinds(): string[] {
  const ids: string[] = [];
  for (const value of Object.values(contracts))
    if (value && typeof value === 'object' && !Array.isArray(value))
      for (const entry of Object.values(value as Record<string, unknown>)) {
        const def = entry as { kind?: unknown; id?: unknown } | null;
        if (def && typeof def === 'object' && def.kind === 'keybind' && typeof def.id === 'string')
          ids.push(def.id);
      }
  return ids;
}

async function runContractChecks(): Promise<DocIssue[]> {
  const read = (rel: string) => readFile(path.join(DOCS_DIR, rel), 'utf8');
  const issues: DocIssue[] = [];

  const expected = generatedReference();
  const present = existsSync(GENERATED_DIR) ? await readdir(GENERATED_DIR) : [];
  for (const [file, content] of expected) {
    const current = present.includes(file) ? await readFile(path.join(GENERATED_DIR, file), 'utf8') : null;
    if (current?.replace(/\r\n/g, '\n') !== content)
      issues.push({ file: `reference/generated/${file}`, message: 'stale: run pnpm docs:gen' });
  }
  for (const file of present.filter((f) => !expected.has(f)))
    issues.push({
      file: `reference/generated/${file}`,
      message: 'not generated any more: run pnpm docs:gen',
    });

  const messages = contractMessages().map((d) => d.name);
  const rawEvents = Object.values(contracts.NET_EVENTS);
  issues.push(
    ...crossCheck(
      'reference/rpc.md',
      await read('reference/rpc.md'),
      [...messages, ...rawEvents],
      MESSAGE_NAME,
    ),
    ...crossCheck(
      'reference/permissions.md',
      await read('reference/permissions.md'),
      contracts.ALL_PERMISSIONS.map((p) => p.node),
      contracts.PERMISSION_NODE_PATTERN,
    ),
    ...crossCheck(
      'reference/telemetry.md',
      await read('reference/telemetry.md'),
      Object.keys(contracts.TELEMETRY_EVENTS),
      MESSAGE_NAME,
    ),
    ...crossCheck('reference/config.md', await read('reference/config.md'), [
      ...Object.values(contracts.KERNEL_CONFIG_NAMESPACES),
      ...contracts.MODULE_CONFIG_NAMESPACES.map((d) => d.namespace),
    ]),
    ...crossCheck('reference/sdk.md', await read('reference/sdk.md'), [
      ...contracts.KERNEL_SERVER_EXPORTS,
      ...contracts.KERNEL_CLIENT_EXPORTS,
    ]),
    ...crossCheck('reference/keybinds.md', await read('reference/keybinds.md'), contractKeybinds()),
    ...crossCheck(
      'reference/commands.md',
      await read('reference/commands.md'),
      Object.values(contracts.KERNEL_COMMANDS),
    ),
  );

  const created: string[] = [];
  for (const file of await glob(['resources/*/*/migrations/*.sql'], { cwd: ROOT })) {
    const sql = await readFile(path.join(ROOT, file), 'utf8');
    for (const m of sql.matchAll(/CREATE TABLE (?:IF NOT EXISTS )?`?(ov_[a-z0-9_]+)`?/gi))
      created.push(m[1]!);
  }
  // A resource repo's CI checks out the hub without openv-core's submodule: no migrations, nothing to compare.
  if (created.length > 0) {
    const resources = new Set(
      (await glob(['resources/*/*/resource.config.ts'], { cwd: ROOT })).map((f) => f.split('/')[2]!),
    );
    if (resources.has('openv-core')) created.push('ov_schema_migrations');
    issues.push(...checkTables(created, await read('reference/database.md'), (r) => resources.has(r)));
  }

  const sources: string[] = [];
  for (const file of await glob(['resources/*/*/src/**/*.ts', 'packages/sdk-*/src/**/*.ts'], {
    cwd: ROOT,
    ignore: ['**/domain/**', '**/*.test.ts'],
  })) {
    sources.push(await readFile(path.join(ROOT, file), 'utf8'));
  }
  for (const name of unlistedNatives(
    await citizenfxFunctions(),
    sources,
    await read('reference/fxserver-apis.md'),
  ))
    issues.push({
      file: 'reference/fxserver-apis.md',
      message: `\`${name}\` is used in code but not in the API ledger`,
    });

  return issues;
}

/** `module:action`, and the raw transport names such as `openv:rpc:reply`. */
const MESSAGE_NAME = /^[a-z][a-zA-Z0-9]*:[a-z][a-zA-Z0-9]*(:[a-z][a-zA-Z0-9]*)?$/;

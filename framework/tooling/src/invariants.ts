/**
 * `pnpm check:invariants`: static checks for the architecture invariants (AGENTS.md §3,
 * docs/01-workspace-and-tooling.md §5). The rules are pure functions over (path, content) so they are unit-tested;
 * `runInvariantChecks` feeds them the real files.
 */
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { glob } from 'tinyglobby';
import { REPO_ROOT, ROOT, SERVER_DATA_DIR } from './paths.ts';

export interface Violation {
  rule: string;
  file: string;
  line: number;
  message: string;
}

/** Path relative to `framework/`, forward slashes. */
type RelPath = string;

const OPENV_UI = 'resources/[ui]/openv-ui/';
const RPC_DIRS = [
  'resources/[core]/openv-core/src/runtime/rpc/',
  'resources/[core]/openv-core/src/client/rpc/',
  // Dev resources play a cheating client on purpose (owner, 2026-12-10); they stop themselves in production.
  'resources/[dev]/',
];
const SQL_DIRS = [
  /^resources\/\[core\]\/openv-core\/src\/runtime\/db\//,
  /^resources\/\[[a-z]+\]\/[^/]+\/src\/server\/(?:.+\/)?services\//,
];

const NUI_PATTERN =
  /\b(SetNuiFocus|SetNuiFocusKeepInput|SendNUIMessage|RegisterNuiCallback|RegisterNUICallback|ui_page|CreateDui|SendDuiMessage)\b/g;
const NET_PATTERN =
  /\b(onNet|emitNet|RegisterNetEvent|TriggerClientEvent|TriggerServerEvent|TriggerLatentClientEvent|TriggerLatentServerEvent)\b/g;
const SAVE_FILE_PATTERN = /\bSaveResourceFile\b/g;
const BACKDROP_PATTERN = /backdrop-filter|backdropFilter/g;
const SQL_START =
  /^\s*(SELECT\s+\S|(INSERT\s+INTO|UPDATE|DELETE\s+FROM|CREATE\s+TABLE|ALTER\s+TABLE|DROP\s+TABLE)\b)/;
const STRING_LITERAL = /(['"`])((?:\\[\s\S]|(?!\1)[^\\])*)\1/g;
const IMPORT_SPECIFIER = /(?:\bfrom\s*|\bimport\s*\(?\s*)(['"])([^'"]+)\1/g;
const TABLE_REF = /\bov_[a-z0-9_]+\b/g;
const CREATE_TABLE = /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?`?(ov_[a-z0-9_]+)`?/gi;

const PURE_IMPORTS = [
  /^\./,
  /^@openv\/contracts(\/|$)/,
  /^@openv\/shared(\/|$)/,
  /^zod\/mini$/,
  /^zod\/v4\/core$/,
];

const MODULE_IMPORTS = [
  /^@openv\/sdk-(server|client)(\/|$)/,
  /^@openv\/contracts(\/|$)/,
  /^@openv\/shared(\/|$)/,
  /^zod\/mini$/,
  /^node:/,
];
// openv-control-plane sits in [core] but reaches the kernel through the SDK only, like a module (docs/00).
const MODULE_ROOT = /^(resources\/(?:\[(?:modules|ui)\]\/[^/]+|\[core\]\/openv-control-plane)\/)/;
/** Page code (openv-ui's page, and module views compiled into it) may also use these. */
const PAGE_IMPORTS = [
  /^react(-dom)?(\/|$)/,
  /^lucide-react$/,
  /^@fontsource\/[a-z-]+\/[\w-]+\.css$/,
  /^@openv\/ui-kit$/,
  /^virtual:openv-views$/,
];
const PAGE_ROOT = /^resources\/\[[a-z]+\]\/[^/]+\/ui\//;
const CORE_EXPORTS = /\bexports\s*(?:\[\s*['"`]openv-core['"`]\s*\]|\.openv)/g;

/** A module reaches the kernel through the SDK only (docs/reference/sdk.md). */
function moduleImports(file: RelPath, content: string): Violation[] {
  const root = MODULE_ROOT.exec(file)?.[1];
  if (!root || !isCode(file) || file.endsWith('resource.config.ts')) return [];
  const out: Violation[] = [];
  const dir = file.slice(0, file.lastIndexOf('/') + 1);
  for (const m of content.matchAll(IMPORT_SPECIFIER)) {
    const spec = m[2]!;
    if (spec === 'vitest' && file.endsWith('.test.ts')) continue;
    const local = spec.startsWith('.') && normalise(dir + spec).startsWith(root);
    const page = PAGE_ROOT.test(file) && PAGE_IMPORTS.some((allowed) => allowed.test(spec));
    if (!local && !page && !MODULE_IMPORTS.some((allowed) => allowed.test(spec)))
      out.push({
        rule: 'module-imports',
        file,
        line: lineOf(content, m.index),
        message: `a module may import only the SDK, contracts, shared and its own files, not "${spec}"`,
      });
  }
  for (const m of content.matchAll(CORE_EXPORTS))
    out.push({
      rule: 'module-imports',
      file,
      line: lineOf(content, m.index),
      message: 'call openv-core through @openv/sdk-server / @openv/sdk-client, not its exports',
    });
  return out;
}

/** Resolves `.` and `..` segments of a forward-slash path. */
function normalise(rel: string): string {
  const parts: string[] = [];
  for (const part of rel.split('/')) {
    if (part === '..') parts.pop();
    else if (part !== '.') parts.push(part);
  }
  return parts.join('/');
}

const lineOf = (content: string, index: number) => content.slice(0, index).split('\n').length;

/** Blanks comments (keeping newlines and offsets) so documentation can name banned APIs. Code files only. */
export function stripComments(content: string): string {
  return content.replace(/\/\*[\s\S]*?\*\/|(^|[^:'"`\\])\/\/.*$/gm, (match, prefix: string | undefined) => {
    const keep = prefix ?? '';
    return keep + match.slice(keep.length).replace(/[^\n]/g, ' ');
  });
}

const isCode = (file: RelPath) => /\.(ts|tsx|js|mjs|cjs)$/.test(file);
const isPure = (file: RelPath) =>
  file.includes('/src/domain/') ||
  file.startsWith('packages/contracts/') ||
  file.startsWith('packages/shared/');

function matches(
  rule: string,
  file: RelPath,
  content: string,
  pattern: RegExp,
  message: (name: string) => string,
) {
  const found: Violation[] = [];
  for (const m of content.matchAll(pattern)) {
    found.push({ rule, file, line: lineOf(content, m.index), message: message(m[1] ?? m[0]) });
  }
  return found;
}

/** Rules that look at one file at a time. `owners` maps each `ov_*` table to the resource that creates it. */
export function checkFile(file: RelPath, raw: string, owners: Map<string, string>): Violation[] {
  const content = isCode(file) ? stripComments(raw) : raw;
  const out: Violation[] = [];

  if (!file.startsWith(OPENV_UI)) {
    out.push(...matches('nui-host', file, content, NUI_PATTERN, (n) => `${n} is only allowed in openv-ui`));
  }
  if (isCode(file) && !RPC_DIRS.some((dir) => file.startsWith(dir))) {
    out.push(
      ...matches(
        'net-events',
        file,
        content,
        NET_PATTERN,
        (n) => `${n} is only allowed in openv-core's RPC module (and resources/[dev])`,
      ),
    );
  }
  out.push(
    ...matches(
      'no-resource-file-writes',
      file,
      content,
      SAVE_FILE_PATTERN,
      () => 'SaveResourceFile is banned',
    ),
  );
  out.push(
    ...matches(
      'no-backdrop-filter',
      file,
      content,
      BACKDROP_PATTERN,
      () => 'backdrop-filter is broken in NUI',
    ),
  );

  out.push(...moduleImports(file, content));

  if (isCode(file) && isPure(file)) {
    for (const m of content.matchAll(IMPORT_SPECIFIER)) {
      const spec = m[2]!;
      if (spec === 'vitest' && file.endsWith('.test.ts')) continue;
      if (!PURE_IMPORTS.some((allowed) => allowed.test(spec))) {
        out.push({
          rule: 'pure-domain',
          file,
          line: lineOf(content, m.index),
          message: `pure code may not import "${spec}"`,
        });
      }
    }
  }

  if (isCode(file)) {
    const sqlAllowed = SQL_DIRS.some((dir) => dir.test(file));
    for (const m of content.matchAll(STRING_LITERAL)) {
      const body = m[2]!;
      if (!SQL_START.test(body)) continue;
      const line = lineOf(content, m.index);
      if (!sqlAllowed)
        out.push({
          rule: 'sql-location',
          file,
          line,
          message: 'SQL is only allowed in openv-core runtime/db or a services/ folder',
        });
      if (m[1] === '`' && body.includes('${'))
        out.push({
          rule: 'sql-params',
          file,
          line,
          message: 'SQL must use ? parameters, never interpolation',
        });
    }
  }

  const owner = resourceOf(file);
  if (owner && (isCode(file) || file.endsWith('.sql'))) {
    for (const m of content.matchAll(TABLE_REF)) {
      const tableOwner = owners.get(m[0]);
      if (tableOwner && tableOwner !== owner) {
        out.push({
          rule: 'table-ownership',
          file,
          line: lineOf(content, m.index),
          message: `${m[0]} is owned by ${tableOwner}`,
        });
      }
    }
  }

  return out;
}

/** `resources/[core]/openv-core/...` → `openv-core`. */
export function resourceOf(file: RelPath): string | undefined {
  return /^resources\/\[[a-z]+\]\/([^/]+)\//.exec(file)?.[1];
}

/** Collects `ov_*` table ownership from every resource's migrations. A table created by two resources is an error. */
export function tableOwners(migrations: { file: RelPath; content: string }[]): {
  owners: Map<string, string>;
  violations: Violation[];
} {
  const owners = new Map<string, string>();
  const violations: Violation[] = [];
  for (const { file, content } of migrations) {
    const resource = resourceOf(file);
    if (!resource) continue;
    for (const m of content.matchAll(CREATE_TABLE)) {
      const table = m[1]!.toLowerCase();
      const existing = owners.get(table);
      if (existing && existing !== resource) {
        violations.push({
          rule: 'table-ownership',
          file,
          line: lineOf(content, m.index),
          message: `${table} is already created by ${existing}`,
        });
      } else {
        owners.set(table, resource);
      }
    }
  }
  return { owners, violations };
}

/** Every pure folder must typecheck without FiveM typings, which is what keeps FiveM globals out of it. */
export function checkPureTsconfig(file: RelPath, content: string): Violation[] {
  let types: unknown;
  try {
    types = (JSON.parse(content) as { compilerOptions?: { types?: unknown } }).compilerOptions?.types;
  } catch {
    return [{ rule: 'pure-domain', file, line: 1, message: 'tsconfig.json is not valid JSON' }];
  }
  if (types === undefined || (Array.isArray(types) && types.length === 0)) return [];
  return [
    {
      rule: 'pure-domain',
      file,
      line: 1,
      message: 'pure code must not load type packages (compilerOptions.types must be [])',
    },
  ];
}

const SCANNED = ['packages/**/*', 'resources/**/*'];
const IGNORED = ['**/node_modules/**', '**/dist/**'];

/**
 * Moodboard images are other people's work and must never be published: only these files may be tracked. Covers
 * every `design/moodboard*` folder (`moodboard/`, `moodboard-new/`, …).
 */
export const MOODBOARD_DIR = 'design/moodboard';
/** Local-only image folders: every `design/moodboard*` folder and the UI dev backdrops. */
const PRIVATE_DIRS = [MOODBOARD_DIR, 'design/ui-backdrops'];
const MOODBOARD_TRACKED = new Set(['design/moodboard/README.md', 'design/moodboard/notes.md']);

export function checkMoodboard(trackedFiles: readonly string[]): Violation[] {
  return trackedFiles
    .filter((f) => PRIVATE_DIRS.some((d) => f.startsWith(d)) && !MOODBOARD_TRACKED.has(f))
    .map((file) => ({
      rule: 'moodboard-private',
      file,
      line: 1,
      message: 'moodboard images must never be committed; run git rm --cached on it (it stays on disk)',
    }));
}

/** Files git tracks or has staged under the moodboard; empty when git is unavailable (e.g. a source tarball). */
function trackedMoodboardFiles(): string[] {
  try {
    const out = execFileSync(
      'git',
      ['ls-files', '--cached', '--', `${MOODBOARD_DIR}*`, 'design/ui-backdrops'],
      {
        cwd: REPO_ROOT,
        encoding: 'utf8',
      },
    );
    return out.split('\n').filter(Boolean);
  } catch {
    return [];
  }
}

export async function runInvariantChecks(): Promise<Violation[]> {
  const files = (await glob(SCANNED, { cwd: ROOT, ignore: IGNORED, dot: false })).sort();
  const violations: Violation[] = [...checkMoodboard(trackedMoodboardFiles())];

  for (const file of files.filter((f) => path.posix.basename(f) === 'fxmanifest.lua')) {
    violations.push({
      rule: 'generated-manifest',
      file,
      line: 1,
      message: 'fxmanifest.lua is generated from resource.config.ts; delete it',
    });
  }

  const migrations = await Promise.all(
    files
      .filter((f) => /\/migrations\/[^/]+\.sql$/.test(f))
      .map(async (file) => ({ file, content: await readFile(path.join(ROOT, file), 'utf8') })),
  );
  const { owners, violations: ownership } = tableOwners(migrations);
  violations.push(...ownership);

  const textFiles = files.filter((f) => /\.(ts|tsx|js|mjs|cjs|lua|css|scss|html|sql)$/.test(f));
  for (const file of textFiles) {
    violations.push(...checkFile(file, await readFile(path.join(ROOT, file), 'utf8'), owners));
  }

  const pureDirs = new Set<string>(['packages/contracts', 'packages/shared']);
  for (const file of files) {
    const at = file.indexOf('/src/domain/');
    if (at !== -1) pureDirs.add(file.slice(0, at + '/src/domain'.length));
  }
  for (const dir of pureDirs) {
    const tsconfig = `${dir}/tsconfig.json`;
    if (!existsSync(path.join(ROOT, dir))) continue;
    if (!existsSync(path.join(ROOT, tsconfig))) {
      violations.push({
        rule: 'pure-domain',
        file: tsconfig,
        line: 1,
        message: 'pure folders need their own tsconfig.json with types: []',
      });
      continue;
    }
    violations.push(...checkPureTsconfig(tsconfig, await readFile(path.join(ROOT, tsconfig), 'utf8')));
  }

  for (const dir of [REPO_ROOT, SERVER_DATA_DIR, path.join(SERVER_DATA_DIR, 'resources')]) {
    for (const name of ['package.json', 'node_modules']) {
      if (existsSync(path.join(dir, name))) {
        violations.push({
          rule: 'server-data-isolation',
          file: path.relative(ROOT, path.join(dir, name)),
          line: 1,
          message: `${name} above server-data resources breaks FXServer's Node`,
        });
      }
    }
  }

  return violations;
}

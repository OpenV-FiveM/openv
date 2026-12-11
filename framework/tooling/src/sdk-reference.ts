/**
 * The SDK pages of `pnpm docs:gen`: the compiler emits each SDK package's declarations (with their doc comments)
 * into a temporary folder, and every exported area, function and type is listed from them.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { PACKAGES_DIR } from './paths.ts';

const require = createRequire(import.meta.url);

/** Exports of `index.d.ts`, in order, with the file each comes from (`index` for its own declarations). */
export function indexExports(index: string): { name: string; type: boolean; file: string }[] {
  const out: { name: string; type: boolean; file: string }[] = [];
  for (const m of index.matchAll(/^export (?:declare (?:const|function) |interface )(\w+)/gm))
    out.push({ name: m[1]!, type: false, file: 'index' });
  for (const m of index.matchAll(/export \{([^}]+)\} from '\.\/([\w-]+)\.ts';/g))
    for (const part of m[1]!.split(',')) {
      const name = part.trim().replace(/^type\s+/, '');
      if (name) out.push({ name, type: part.trim().startsWith('type '), file: m[2]! });
    }
  return out;
}

const docText = (lines: string[]): string =>
  lines
    .map((l) =>
      l
        .trim()
        .replace(/^\/\*\*\s?/, '')
        .replace(/\s?\*\/$/, '')
        .replace(/^\*\s?/, ''),
    )
    .filter((l, i, all) => l !== '' || (i > 0 && i < all.length - 1))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();

/** The doc comment directly above line `at`, if any. */
function docAbove(lines: string[], at: number): string {
  if (!lines[at - 1]?.trim().endsWith('*/')) return '';
  let start = at - 1;
  while (start > 0 && !lines[start]!.trim().startsWith('/**')) start -= 1;
  return docText(lines.slice(start, at));
}

export interface Member {
  name: string;
  doc: string;
  signature: string;
}

export interface Area {
  name: string;
  kind: 'object' | 'function' | 'interface';
  doc: string;
  members: Member[];
  /** The whole declaration, for functions and interfaces. */
  code: string;
}

/** Reads one exported name out of a declaration file. */
export function readArea(dts: string, name: string): Area | null {
  const lines = dts.split(/\r?\n/);
  const start = lines.findIndex(
    (l) =>
      l.startsWith(`export declare const ${name}:`) ||
      l.startsWith(`export declare function ${name}(`) ||
      l.startsWith(`export interface ${name} `),
  );
  if (start < 0) return null;
  const doc = docAbove(lines, start);
  const first = lines[start]!;
  if (first.startsWith('export declare function'))
    return { name, kind: 'function', doc, members: [], code: first.replace('export declare ', '') };

  let end = start;
  while (end < lines.length && !/^\};?$/.test(lines[end]!)) end += 1;
  const body = lines.slice(start + 1, end);
  if (first.startsWith('export interface'))
    return {
      name,
      kind: 'interface',
      doc,
      members: [],
      code: [first.replace('export ', ''), ...body, '}'].join('\n'),
    };

  const members: Member[] = [];
  const starts = body.map((l, i) => (/^ {4}\w+[<(:?]/.test(l) ? i : -1)).filter((i) => i >= 0);
  starts.forEach((s, k) => {
    let stop = k + 1 < starts.length ? starts[k + 1]! : body.length;
    while (stop > s + 1 && body[stop - 1]!.trim().match(/^(\/\*\*|\*|\*\/)/)) stop -= 1;
    const text = body
      .slice(s, stop)
      .map((l) => l.replace(/^ {4}/, ''))
      .join('\n')
      .replace(/;$/, '');
    members.push({ name: /^(\w+)/.exec(text)![1]!, doc: docAbove(body, s), signature: text });
  });
  return { name, kind: 'object', doc, members, code: '' };
}

/** File-local `type X = …` aliases, which signatures refer to. */
const localTypes = (dts: string): string[] => dts.split(/\r?\n/).filter((l) => /^type \w+/.test(l));

export function sdkPage(pkg: 'sdk-server' | 'sdk-client', intro: string): string[] {
  const out = mkdtempSync(path.join(tmpdir(), 'openv-sdk-'));
  try {
    const dir = path.join(PACKAGES_DIR, pkg);
    execFileSync(
      process.execPath,
      [
        path.join(path.dirname(require.resolve('typescript/package.json')), 'bin', 'tsc'),
        ...['-p', dir, '--noEmit', 'false', '--declaration', '--emitDeclarationOnly'],
        ...['--rootDir', path.join(dir, 'src'), '--outDir', out],
      ],
      { stdio: 'pipe' },
    );
    const read = (file: string) => readFileSync(path.join(out, `${file}.d.ts`), 'utf8');
    const body: string[] = [intro, ''];
    for (const { name, file } of indexExports(read('index'))) {
      const dts = read(file);
      const area = readArea(dts, name);
      if (!area) continue;
      body.push(`## \`${name}\``, '');
      if (area.doc) body.push(area.doc, '');
      if (area.kind !== 'object') {
        body.push('```ts', area.code, '```', '');
        continue;
      }
      const aliases = localTypes(dts).filter((t) =>
        area.members.some((m) => m.signature.includes(t.split(/[\s<=]/)[1]!)),
      );
      if (aliases.length) body.push('```ts', ...aliases, '```', '');
      for (const m of area.members) {
        body.push(`### \`${name}.${m.name}\``, '');
        if (m.doc) body.push(m.doc, '');
        body.push('```ts', m.signature, '```', '');
      }
    }
    return body;
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
}

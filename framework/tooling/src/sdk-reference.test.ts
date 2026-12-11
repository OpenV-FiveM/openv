import { describe, expect, it } from 'vitest';
import { indexExports, readArea } from './sdk-reference.ts';

const dts = [
  "import type { Result } from '@openv/contracts';",
  'type Outcome<T> = Promise<Result<T, string>>;',
  '/** Area doc. */',
  'export declare const Db: {',
  '    /** Applies migrations. */',
  '    migrate: () => Outcome<string[]>;',
  '    query: <T = Row>(sql: string) => Outcome<T[]>;',
  '    /**',
  '     * Two lines',
  '     * of doc.',
  '     */',
  '    every(name: string, fn: () => void, options?: {',
  '        immediate?: boolean;',
  '    }): Job;',
  '};',
  '/** Makes a logger. */',
  'export declare function createLogger(scope: string): Logger;',
].join('\n');

describe('sdk reference', () => {
  it('lists re-exports and own declarations', () => {
    const index =
      "export { Db } from './db.ts';\nexport { createLogger, type Logger } from './logger.ts';\nexport declare const Keybinds: {\n};";
    expect(indexExports(index)).toEqual([
      { name: 'Keybinds', type: false, file: 'index' },
      { name: 'Db', type: false, file: 'db' },
      { name: 'createLogger', type: false, file: 'logger' },
      { name: 'Logger', type: true, file: 'logger' },
    ]);
  });

  it('reads members with their docs and multi-line signatures', () => {
    const area = readArea(dts, 'Db')!;
    expect(area.doc).toBe('Area doc.');
    expect(area.members.map((m) => [m.name, m.doc])).toEqual([
      ['migrate', 'Applies migrations.'],
      ['query', ''],
      ['every', 'Two lines of doc.'],
    ]);
    expect(area.members[2]!.signature).toBe(
      'every(name: string, fn: () => void, options?: {\n    immediate?: boolean;\n}): Job',
    );
    expect(readArea(dts, 'createLogger')).toMatchObject({ kind: 'function', doc: 'Makes a logger.' });
    expect(readArea(dts, 'Nope')).toBeNull();
  });
});

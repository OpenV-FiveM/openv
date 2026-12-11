import { describe, expect, it } from 'vitest';
import {
  checkFile,
  checkPureTsconfig,
  resourceOf,
  stripComments,
  tableOwners,
  checkMoodboard,
} from './invariants.ts';

const none = new Map<string, string>();
const rules = (file: string, content: string, owners = none) =>
  checkFile(file, content, owners).map((v) => v.rule);

describe('invariants', () => {
  it('allows NUI natives only in openv-ui', () => {
    expect(rules('resources/[core]/openv-core/src/client/a.ts', 'SetNuiFocus(true, true);')).toEqual([
      'nui-host',
    ]);
    expect(rules('resources/[ui]/openv-ui/src/client/a.ts', 'SetNuiFocus(true, true);')).toEqual([]);
    expect(rules('resources/[dev]/openv-x/fxmanifest.lua', "ui_page 'x.html'")).toEqual(['nui-host']);
  });

  it('ignores banned names in comments', () => {
    expect(
      rules(
        'resources/[core]/openv-core/src/server/a.ts',
        '// only openv-ui calls SetNuiFocus\n/* emitNet */',
      ),
    ).toEqual([]);
    expect(stripComments("const url = 'https://x'; // emitNet")).toContain("'https://x'");
  });

  it('allows raw net events only in the RPC module', () => {
    expect(rules('resources/[core]/openv-core/src/server/a.ts', "emitNet('x', 1);")).toEqual(['net-events']);
    expect(rules('resources/[core]/openv-core/src/runtime/rpc/transport.ts', "emitNet('x', 1);")).toEqual([]);
    expect(rules('resources/[core]/openv-core/src/client/rpc/transport.ts', "onNet('x', f);")).toEqual([]);
    expect(rules('resources/[dev]/openv-devtest/src/client/attacks.ts', "emitNet('x', 1);")).toEqual([]);
  });

  it('bans SaveResourceFile and backdrop-filter', () => {
    expect(rules('packages/shared/src/a.ts', 'SaveResourceFile(a, b, c, -1);')).toEqual([
      'no-resource-file-writes',
    ]);
    expect(rules('resources/[ui]/openv-ui/web/a.css', '.x { backdrop-filter: blur(4px); }')).toEqual([
      'no-backdrop-filter',
    ]);
  });

  it('keeps pure code free of runtime imports', () => {
    expect(
      rules('resources/[core]/openv-core/src/domain/ledger/a.ts', "import { x } from '../runtime/db';"),
    ).toEqual([]);
    expect(
      rules(
        'resources/[core]/openv-core/src/domain/ledger/a.ts',
        "import type { X } from '@citizenfx/server';",
      ),
    ).toEqual(['pure-domain']);
    expect(
      rules(
        'packages/shared/src/a.ts',
        "import { z } from 'zod/mini';\nimport { y } from '@openv/contracts';",
      ),
    ).toEqual([]);
    expect(checkPureTsconfig('t.json', '{"compilerOptions":{"types":["@citizenfx/server"]}}')).toHaveLength(
      1,
    );
    expect(checkPureTsconfig('t.json', '{"extends":"x"}')).toHaveLength(0);
  });

  it('keeps SQL in adapters and services, parameterised', () => {
    expect(rules('resources/[ui]/openv-ui/src/client/a.ts', "playUi('SELECT')")).toEqual([]);
    expect(rules('resources/[core]/openv-core/src/server/a.ts', "q('SELECT * FROM x WHERE id = ?')")).toEqual(
      ['sql-location'],
    );
    expect(
      rules('resources/[core]/openv-core/src/runtime/db/a.ts', "q('SELECT * FROM x WHERE id = ?')"),
    ).toEqual([]);
    expect(
      rules('resources/[modules]/openv-gov/src/server/tax/services/a.ts', 'q(`UPDATE x SET a = ${a}`)'),
    ).toEqual(['sql-params']);
  });

  it('enforces table ownership', () => {
    const { owners, violations } = tableOwners([
      {
        file: 'resources/[core]/openv-core/migrations/0001_a.sql',
        content: 'CREATE TABLE IF NOT EXISTS `ov_ledger_accounts` (id INT)',
      },
      {
        file: 'resources/[modules]/openv-gov/migrations/0001_a.sql',
        content: 'CREATE TABLE ov_ledger_accounts (id INT)',
      },
    ]);
    expect(violations).toHaveLength(1);
    expect(owners.get('ov_ledger_accounts')).toBe('openv-core');
    expect(
      rules(
        'resources/[modules]/openv-gov/src/server/x/services/a.ts',
        "q('SELECT 1 FROM ov_ledger_accounts')",
        owners,
      ),
    ).toEqual(['table-ownership']);
    expect(
      rules(
        'resources/[core]/openv-core/src/runtime/db/a.ts',
        "q('SELECT 1 FROM ov_ledger_accounts')",
        owners,
      ),
    ).toEqual([]);
  });

  it('finds the owning resource of a path', () => {
    expect(resourceOf('resources/[core]/openv-core/src/a.ts')).toBe('openv-core');
    expect(resourceOf('packages/shared/src/a.ts')).toBeUndefined();
  });
});

describe('moodboard-private', () => {
  it('allows only the README and notes to be tracked', () => {
    expect(
      checkMoodboard(['design/moodboard/README.md', 'design/moodboard/notes.md', 'docs/index.md']),
    ).toEqual([]);
    expect(checkMoodboard(['design/moodboard/hud.png']).map((v) => v.rule)).toEqual(['moodboard-private']);
    expect(checkMoodboard(['design/moodboard-new/hud.jpg']).map((v) => v.rule)).toEqual([
      'moodboard-private',
    ]);
    expect(checkMoodboard(['design/ui-backdrops/city.jpg']).map((v) => v.rule)).toEqual([
      'moodboard-private',
    ]);
  });
});

describe('module-imports', () => {
  const file = 'resources/[modules]/openv-example/src/server/example/controllers/a.ts';
  const rule = (content: string) =>
    checkFile(file, content, new Map()).filter((v) => v.rule === 'module-imports');

  it('allows the SDK, contracts, shared and local files', () => {
    expect(
      rule(
        "import { Rpc } from '@openv/sdk-server';\nimport { z } from 'zod/mini';\nimport { x } from '../services/b.ts';\nimport { y } from '../../../shared/c.ts';",
      ),
    ).toEqual([]);
  });

  it('lets module views use React and the UI kit, but not the kernel', () => {
    const view = (content: string) =>
      checkFile('resources/[core]/openv-control-plane/ui/views.tsx', content, new Map()).filter(
        (v) => v.rule === 'module-imports',
      );
    expect(view("import { Button } from '@openv/ui-kit';\nimport { useState } from 'react';")).toEqual([]);
    expect(view("import { kernel } from '../../openv-core/src/runtime/kernel.ts';")).toHaveLength(1);
  });

  it('refuses kernel imports, other resources and raw exports', () => {
    expect(
      rule("import { kernel } from '../../../../../[core]/openv-core/src/runtime/kernel.ts';"),
    ).toHaveLength(1);
    expect(rule("import x from 'lodash';")).toHaveLength(1);
    expect(rule("exports['openv-core'].ledgerTransfer({});")).toHaveLength(1);
  });
});

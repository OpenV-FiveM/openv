import { describe, expect, it } from 'vitest';
import { MANIFEST_HEADER, renderManifest } from './manifest.ts';

describe('renderManifest', () => {
  it('renders a server+client resource with dependencies', () => {
    const out = renderManifest({
      name: 'openv-core',
      config: { description: "Kernel's core", version: '0.1.0', dependencies: ['oxmysql'] },
      hasClient: true,
      hasServer: true,
      files: [],
    });
    expect(out).toBe(
      [
        MANIFEST_HEADER,
        "fx_version 'cerulean'",
        "game 'gta5'",
        '',
        "name 'openv-core'",
        "description 'Kernel\\'s core'",
        "version '0.1.0'",
        '',
        "client_script 'dist/client.js'",
        "node_version '22'",
        "server_script 'dist/server.js'",
        '',
        'dependencies {',
        "  'oxmysql',",
        '}',
        '',
      ].join('\n'),
    );
  });

  it('never emits ui_page or loadscreen', () => {
    const out = renderManifest({
      name: 'openv-x',
      config: {},
      hasClient: true,
      hasServer: false,
      files: ['a.json'],
    });
    expect(out).not.toMatch(/ui_page|loadscreen/);
    expect(out).not.toMatch(/node_version/);
    expect(out).toContain("files {\n  'a.json',\n}");
  });
});

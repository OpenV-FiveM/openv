import { existsSync } from 'node:fs';
import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { ResourceConfig } from './index.ts';
import { OUTPUT_DIR, RESOURCES_DIR } from './paths.ts';

export interface Resource {
  name: string;
  /** Group folder, e.g. `[core]`. */
  group: string;
  dir: string;
  outDir: string;
  config: ResourceConfig;
  clientEntry?: string;
  serverEntry?: string;
}

export const GROUPS = ['core', 'ui', 'modules', 'dev'] as const;

/** The single NUI host (AGENTS.md §3.3). */
export const UI_HOST = 'openv-ui';
export const RESOURCE_NAME = /^openv-[a-z0-9-]+$/;

export async function discoverResources(filter: string[] = []): Promise<Resource[]> {
  const resources: Resource[] = [];
  if (!existsSync(RESOURCES_DIR)) return resources;

  for (const group of await readdir(RESOURCES_DIR, { withFileTypes: true })) {
    if (!group.isDirectory()) continue;
    const groupName = group.name.slice(1, -1);
    if (!group.name.startsWith('[') || !(GROUPS as readonly string[]).includes(groupName)) {
      throw new Error(
        `Resource group folders must be one of ${GROUPS.map((g) => `[${g}]`).join(', ')}; found "${group.name}"`,
      );
    }

    const groupDir = path.join(RESOURCES_DIR, group.name);
    for (const entry of await readdir(groupDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      if (filter.length > 0 && !filter.includes(entry.name)) continue;

      const dir = path.join(groupDir, entry.name);
      const configFile = path.join(dir, 'resource.config.ts');
      if (!existsSync(configFile)) continue;
      if (!RESOURCE_NAME.test(entry.name)) {
        throw new Error(`Resource names must look like openv-<name>; found "${entry.name}"`);
      }

      resources.push(await loadResource(entry.name, group.name, dir, configFile));
    }
  }

  const missing = filter.filter((name) => !resources.some((r) => r.name === name));
  if (missing.length > 0) throw new Error(`Unknown resource(s): ${missing.join(', ')}`);

  return resources.sort((a, b) => a.name.localeCompare(b.name));
}

async function loadResource(name: string, group: string, dir: string, configFile: string): Promise<Resource> {
  const mod = (await import(pathToFileURL(configFile).href)) as { default?: ResourceConfig };
  if (!mod.default) throw new Error(`${configFile} must default-export defineResource({...})`);
  const config = mod.default;
  if ('ui' in config && name !== UI_HOST)
    throw new Error(
      `${name}: only ${UI_HOST} may set 'ui'; other resources open views through the client SDK`,
    );

  if (config.views && (name === UI_HOST || !existsSync(path.join(dir, 'ui', 'views.tsx'))))
    throw new Error(`${name}: 'views' needs ui/views.tsx (and is for resources other than ${UI_HOST})`);

  const clientEntry = path.join(dir, 'src', 'client', 'index.ts');
  const serverEntry = path.join(dir, 'src', 'server', 'index.ts');

  return {
    name,
    group,
    dir,
    outDir: path.join(OUTPUT_DIR, group, name),
    config,
    clientEntry: config.client !== false && existsSync(clientEntry) ? clientEntry : undefined,
    serverEntry: config.server !== false && existsSync(serverEntry) ? serverEntry : undefined,
  };
}

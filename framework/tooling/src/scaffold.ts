import { existsSync } from 'node:fs';
import { cp, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { MODULE_TEMPLATE_DIR, RESOURCES_DIR, TEMPLATE_DIR } from './paths.ts';
import { RESOURCE_NAME } from './resources.ts';

// `ui` belongs to openv-ui (Phase 3). Modules get the SDK template (docs/reference/sdk.md).
const SCAFFOLD_GROUPS = ['core', 'dev', 'modules'];

export async function scaffoldResource(name: string, group: string): Promise<string> {
  if (!RESOURCE_NAME.test(name)) throw new Error(`Resource names must look like openv-<name>; got "${name}"`);
  if (!SCAFFOLD_GROUPS.includes(group))
    throw new Error(`Group must be one of: ${SCAFFOLD_GROUPS.join(', ')}`);

  const target = path.join(RESOURCES_DIR, `[${group}]`, name);
  if (existsSync(target)) throw new Error(`${path.relative(process.cwd(), target)} already exists`);

  await cp(group === 'modules' ? MODULE_TEMPLATE_DIR : TEMPLATE_DIR, target, { recursive: true });
  await replaceInTree(target, '__NAME__', name);
  return target;
}

async function replaceInTree(dir: string, token: string, value: string): Promise<void> {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await replaceInTree(file, token, value);
    } else {
      const content = await readFile(file, 'utf8');
      if (content.includes(token)) await writeFile(file, content.replaceAll(token, value));
    }
  }
}

import * as esbuild from 'esbuild';
import { existsSync } from 'node:fs';
import { cp, mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { glob } from 'tinyglobby';
import { log } from './log.ts';
import { renderManifest } from './manifest.ts';
import type { Resource } from './resources.ts';
import { buildUi, watchUi } from './ui.ts';

// Pattern: Framework-V `framework/tooling/src/build.ts` and `ui.ts` (the page build, openv-ui only).

export interface BuildOptions {
  prod: boolean;
}

type Side = 'client' | 'server';

function bundleOptions(resource: Resource, side: Side, { prod }: BuildOptions): esbuild.BuildOptions {
  const entry = side === 'client' ? resource.clientEntry : resource.serverEntry;
  return {
    entryPoints: [entry!],
    outfile: path.join(resource.outDir, 'dist', `${side}.js`),
    bundle: true,
    // FiveM client scripts run in plain V8 (no Node APIs); server scripts run in FXServer's Node.
    platform: side === 'client' ? 'browser' : 'node',
    format: side === 'client' ? 'iife' : 'cjs',
    target: side === 'client' ? 'es2020' : `node${resource.config.nodeVersion ?? '22'}`,
    minify: prod,
    sourcemap: prod ? false : 'inline',
    legalComments: 'none',
    // FXServer runs every server script in one global scope: wrap the bundle so its top-level names (e.g. a helper
    // called `emit`) can never replace FiveM globals. The client bundle is an iife already.
    ...(side === 'server' ? { banner: { js: '(() => {' }, footer: { js: '})();' } } : {}),
    define: { 'process.env.NODE_ENV': JSON.stringify(prod ? 'production' : 'development') },
    logLevel: 'silent',
  };
}

function sides(resource: Resource): Side[] {
  const result: Side[] = [];
  if (resource.clientEntry) result.push('client');
  if (resource.serverEntry) result.push('server');
  return result;
}

export const MIGRATION_PATTERN = /^\d{4}_[a-z0-9_]+\.sql$/;

/** Copies the .sql files and writes `migrations/index.json`, the ordered list openv-core's migration runner reads. */
async function writeMigrations(resource: Resource, source: string): Promise<void> {
  const files = (await readdir(source)).filter((file) => file.endsWith('.sql')).sort();
  const invalid = files.filter((file) => !MIGRATION_PATTERN.test(file));
  if (invalid.length > 0) {
    throw new Error(
      `${resource.name}: migrations must be named like 0001_create_things.sql: ${invalid.join(', ')}`,
    );
  }

  const target = path.join(resource.outDir, 'migrations');
  await mkdir(target, { recursive: true });
  for (const file of files) await cp(path.join(source, file), path.join(target, file));
  await writeFile(path.join(target, 'index.json'), `${JSON.stringify(files, null, 2)}\n`);
}

/** Copies static files and migrations, then writes fxmanifest.lua. */
async function writeAssets(resource: Resource): Promise<void> {
  const { dir, outDir, config } = resource;

  const files = config.files?.length ? await glob(config.files, { cwd: dir }) : [];
  const missing = (config.dataFiles ?? []).filter((d) => !files.includes(d.path));
  if (missing.length)
    throw new Error(`data_file not listed by files: ${missing.map((d) => d.path).join(', ')}`);
  for (const file of files) {
    const target = path.join(outDir, file);
    await mkdir(path.dirname(target), { recursive: true });
    await cp(path.join(dir, file), target);
  }

  if (config.stream) {
    const streamed = await glob('stream/**/*', { cwd: dir });
    for (const file of streamed) {
      const target = path.join(outDir, file);
      await mkdir(path.dirname(target), { recursive: true });
      await cp(path.join(dir, file), target);
    }
  }

  const migrations = path.join(dir, 'migrations');
  if (existsSync(migrations)) await writeMigrations(resource, migrations);

  const manifest = renderManifest({
    name: resource.name,
    config,
    hasClient: Boolean(resource.clientEntry),
    hasServer: Boolean(resource.serverEntry),
    files: files.sort(),
  });
  await writeFile(path.join(outDir, 'fxmanifest.lua'), manifest);
}

function formatErrors(error: unknown): string {
  if (error && typeof error === 'object' && 'errors' in error) {
    const messages = esbuild.formatMessagesSync((error as esbuild.BuildFailure).errors, {
      kind: 'error',
      color: true,
    });
    return messages.join('\n');
  }
  return String(error);
}

export async function buildResource(resource: Resource, options: BuildOptions): Promise<boolean> {
  const started = performance.now();
  try {
    await rm(resource.outDir, { recursive: true, force: true });
    await mkdir(resource.outDir, { recursive: true });
    await Promise.all([
      ...sides(resource).map((side) => esbuild.build(bundleOptions(resource, side, options))),
      ...(resource.config.ui ? [buildUi(resource, options.prod)] : []),
    ]);
    await writeAssets(resource);
    log.success(resource.name, `built in ${Math.round(performance.now() - started)}ms`);
    return true;
  } catch (error) {
    log.error(resource.name, `build failed\n${formatErrors(error)}`);
    return false;
  }
}

export async function watchResource(resource: Resource, options: BuildOptions): Promise<void> {
  await rm(resource.outDir, { recursive: true, force: true });
  await mkdir(resource.outDir, { recursive: true });
  await writeAssets(resource);
  if (resource.config.ui) await watchUi(resource);

  for (const side of sides(resource)) {
    const ctx = await esbuild.context({
      ...bundleOptions(resource, side, options),
      plugins: [
        {
          name: 'openv-log',
          setup(build) {
            let started = 0;
            build.onStart(() => {
              started = performance.now();
            });
            build.onEnd((result) => {
              if (result.errors.length > 0)
                log.error(resource.name, `${side} failed\n${formatErrors(result)}`);
              else
                log.success(resource.name, `${side} rebuilt in ${Math.round(performance.now() - started)}ms`);
            });
          },
        },
      ],
    });
    await ctx.watch();
  }
}

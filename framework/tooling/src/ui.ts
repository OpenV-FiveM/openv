import react from '@vitejs/plugin-react';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { build, createServer, type InlineConfig, type Plugin, type Rollup } from 'vite';
import { log } from './log.ts';
import { REPO_ROOT } from './paths.ts';
import { discoverResources, type Resource } from './resources.ts';

// Pattern: Framework-V `framework/tooling/src/ui.ts` (Vite + React, relative asset paths for nui://).

/** The owner's local backdrop images (docs/03 §A.6): served by the dev preview only, never built or bundled. */
const BACKDROPS_DIR = path.join(REPO_ROOT, 'design', 'ui-backdrops');
const BACKDROP_FILE = /^[\w.-]+\.(?:jpe?g|png|webp)$/i;

const VIEWS_MODULE = 'virtual:openv-views';

/**
 * The build-time view registry (docs/03 §A.2): `virtual:openv-views` imports every `views: true` resource's
 * `ui/views.tsx`; `@openv/ui-kit` is openv-ui's kit, which those views use.
 */
function moduleViews(host: Resource, contributors: Resource[]): Plugin {
  const resolved = `\0${VIEWS_MODULE}`;
  const files = contributors.map((r) => path.join(r.dir, 'ui', 'views.tsx').split(path.sep).join('/'));
  return {
    name: 'openv-views',
    resolveId: (id) => (id === VIEWS_MODULE ? resolved : null),
    load: (id) =>
      id !== resolved
        ? null
        : [
            ...files.map((file, i) => `import { views as v${i} } from ${JSON.stringify(file)};`),
            `export const views = Object.assign({}, ${files.map((_, i) => `v${i}`).join(', ')});`,
          ].join('\n'),
    config: () => ({
      resolve: { alias: { '@openv/ui-kit': path.join(host.dir, 'ui', 'src', 'kit', 'index.ts') } },
      server: { fs: { allow: [path.join(REPO_ROOT, 'framework')] } },
    }),
  };
}

async function uiConfig(resource: Resource, prod: boolean): Promise<InlineConfig> {
  const root = path.join(resource.dir, 'ui');
  if (!existsSync(path.join(root, 'index.html')))
    throw new Error(`${resource.name}: ui is enabled but ui/index.html does not exist`);
  const contributors = (await discoverResources()).filter((r) => r.config.views);
  return {
    root,
    // NUI serves the page from nui://<resource>/..., so every asset path must be relative.
    base: './',
    configFile: false,
    logLevel: 'warn',
    plugins: [react(), moduleViews(resource, contributors)],
    define: { 'process.env.NODE_ENV': JSON.stringify(prod ? 'production' : 'development') },
    build: {
      outDir: path.join(resource.outDir, 'dist', 'ui'),
      emptyOutDir: true,
      // Until NUI's Chromium version is measured in game and recorded in the API ledger (docs/03 §A.5).
      target: 'es2020',
      minify: prod,
      sourcemap: !prod,
      reportCompressedSize: false,
    },
  };
}

export async function buildUi(resource: Resource, prod: boolean): Promise<void> {
  await build(await uiConfig(resource, prod));
}

/** Rebuilds the page on change; restart openv-ui in game to load it. */
export async function watchUi(resource: Resource): Promise<void> {
  const config = await uiConfig(resource, false);
  const watcher = (await build({ ...config, build: { ...config.build, watch: {} } })) as Rollup.RollupWatcher;
  let started = 0;
  watcher.on('event', (event) => {
    if (event.code === 'START') started = performance.now();
    else if (event.code === 'END')
      log.success(resource.name, `ui rebuilt in ${Math.round(performance.now() - started)}ms`);
    else if (event.code === 'ERROR') log.error(resource.name, `ui failed\n${event.error.message}`);
    if ('result' in event && event.result) void event.result.close();
  });
}

/** `/backdrops/index.json` lists the images; `/backdrops/<file>` serves one. Dev server only. */
function backdrops(): Plugin {
  const list = () =>
    existsSync(BACKDROPS_DIR)
      ? readdirSync(BACKDROPS_DIR)
          .filter((f) => BACKDROP_FILE.test(f))
          .sort()
      : [];
  return {
    name: 'openv-backdrops',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/backdrops/', (req, res) => {
        const name = decodeURIComponent((req.url ?? '').replace(/^\//, '').split('?')[0] ?? '');
        if (name === 'index.json') {
          res.setHeader('content-type', 'application/json');
          return res.end(JSON.stringify(list()));
        }
        if (!list().includes(name)) {
          res.statusCode = 404;
          return res.end();
        }
        res.end(readFileSync(path.join(BACKDROPS_DIR, name)));
      });
    },
  };
}

/** The page in a browser with mock data, over a local backdrop (`pnpm ui:dev`). */
export async function previewUi(resource: Resource): Promise<void> {
  const config = await uiConfig(resource, false);
  const server = await createServer({
    ...config,
    plugins: [...(config.plugins ?? []), backdrops()],
    server: { port: 5173, strictPort: false, open: false },
  });
  await server.listen();
  const url = server.resolvedUrls?.local[0] ?? 'http://localhost:5173/';
  log.info(resource.name, `preview at ${url} (backdrops from design/ui-backdrops, local only)`);
}

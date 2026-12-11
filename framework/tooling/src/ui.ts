import react from '@vitejs/plugin-react';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { build, createServer, type InlineConfig, type Plugin, type Rollup } from 'vite';
import { log } from './log.ts';
import { REPO_ROOT } from './paths.ts';
import type { Resource } from './resources.ts';

// Pattern: Framework-V `framework/tooling/src/ui.ts` (Vite + React, relative asset paths for nui://).

/** The owner's local backdrop images (docs/03 §A.6): served by the dev preview only, never built or bundled. */
const BACKDROPS_DIR = path.join(REPO_ROOT, 'design', 'ui-backdrops');
const BACKDROP_FILE = /^[\w.-]+\.(?:jpe?g|png|webp)$/i;

function uiConfig(resource: Resource, prod: boolean): InlineConfig {
  const root = path.join(resource.dir, 'ui');
  if (!existsSync(path.join(root, 'index.html')))
    throw new Error(`${resource.name}: ui is enabled but ui/index.html does not exist`);
  return {
    root,
    // NUI serves the page from nui://<resource>/..., so every asset path must be relative.
    base: './',
    configFile: false,
    logLevel: 'warn',
    plugins: [react()],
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
  await build(uiConfig(resource, prod));
}

/** Rebuilds the page on change; restart openv-ui in game to load it. */
export async function watchUi(resource: Resource): Promise<void> {
  const config = uiConfig(resource, false);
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
  const config = uiConfig(resource, false);
  const server = await createServer({
    ...config,
    plugins: [...(config.plugins ?? []), backdrops()],
    server: { port: 5173, strictPort: false, open: false },
  });
  await server.listen();
  const url = server.resolvedUrls?.local[0] ?? 'http://localhost:5173/';
  log.info(resource.name, `preview at ${url} (backdrops from design/ui-backdrops, local only)`);
}

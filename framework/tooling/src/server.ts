import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { unzipSync } from 'fflate';
import { log } from './log.ts';
import { OUTPUT_DIR, REPO_ROOT, ROOT, SERVER_DATA_DIR } from './paths.ts';

// Pattern: Framework-V `framework/tooling/src/server.ts`. OpenV does not depend on ox_lib (docs/decisions.md).

interface Dependency {
  name: string;
  url: string;
  /** Archive folder prefix → destination folder. A release that changes its layout fails loudly. */
  extract: { from: string; to: string }[];
}

const DEPENDENCIES: Dependency[] = [
  {
    name: 'oxmysql',
    url: 'https://github.com/overextended/oxmysql/releases/latest/download/oxmysql.zip',
    extract: [{ from: 'oxmysql/', to: path.join(OUTPUT_DIR, '[ox]', 'oxmysql') }],
  },
  {
    name: 'cfx-server-data',
    url: 'https://github.com/citizenfx/cfx-server-data/archive/refs/heads/master.zip',
    extract: [{ from: 'cfx-server-data-master/resources/', to: path.join(OUTPUT_DIR, '[cfx-default]') }],
  },
];

async function install(dep: Dependency, force: boolean): Promise<void> {
  if (dep.extract.every((e) => existsSync(e.to)) && !force) {
    log.info(dep.name, 'already installed (use --force to re-download)');
    return;
  }

  const response = await fetch(dep.url);
  if (!response.ok) throw new Error(`${dep.name}: download failed with HTTP ${response.status}`);
  const entries = Object.entries(unzipSync(new Uint8Array(await response.arrayBuffer())));

  for (const { from, to } of dep.extract) {
    const files = entries.filter(([name]) => name.startsWith(from) && !name.endsWith('/'));
    if (files.length === 0) throw new Error(`${dep.name}: archive has no files under "${from}"`);

    await rm(to, { recursive: true, force: true });
    for (const [name, data] of files) {
      const file = path.join(to, name.slice(from.length));
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, data);
    }
    log.success(dep.name, `installed ${files.length} files to ${path.relative(REPO_ROOT, to)}`);
  }
}

export async function installServerDependencies(force: boolean): Promise<void> {
  for (const dep of DEPENDENCIES) await install(dep, force);
}

/** FXServer's embedded Node must not inherit tsx/pnpm loader settings from this process. */
export function serverEnv(source: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  const env = { ...source };
  for (const key of Object.keys(env)) {
    if (/^(NODE_OPTIONS|NODE_PATH|TSX_|npm_|PNPM_)/i.test(key)) delete env[key];
  }
  return env;
}

export async function runServer(): Promise<number> {
  const envFile = path.join(ROOT, '.env');
  if (existsSync(envFile)) process.loadEnvFile(envFile);

  const dir = process.env.FXSERVER_DIR;
  if (!dir)
    throw new Error(
      'Set FXSERVER_DIR in framework/.env (see .env.example) to your FXServer artifacts folder',
    );

  const executable = path.join(dir, process.platform === 'win32' ? 'FXServer.exe' : 'run.sh');
  if (!existsSync(executable)) throw new Error(`FXServer not found at ${executable}`);
  if (!existsSync(path.join(SERVER_DATA_DIR, 'server.cfg'))) {
    throw new Error('server-data/server.cfg is missing. Copy server.cfg.example and fill in the secrets.');
  }

  // Downloads oxmysql and the default resources on first run; already-installed ones are skipped.
  await installServerDependencies(false);

  const child = spawn(executable, ['+exec', 'server.cfg'], {
    cwd: SERVER_DATA_DIR,
    stdio: ['pipe', 'inherit', 'inherit'],
    env: serverEnv(process.env),
  });

  // Console commands are forwarded line by line (as txAdmin does): inheriting the terminal loses input on Windows
  // once Node has opened its own stdin. The pipe is never ended: FXServer quits when its console input closes.
  const input = createInterface({ input: process.stdin });
  input.on('line', (line) => child.stdin.write(`${line}\n`));

  return new Promise((resolve) =>
    child.on('exit', (code) => {
      input.close();
      process.stdin.destroy();
      resolve(code ?? 0);
    }),
  );
}

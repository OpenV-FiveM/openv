import path from 'node:path';
import { parseArgs } from 'node:util';
import { buildResource, watchResource } from './build.ts';
import { runDocsCheck } from './docs-check.ts';
import { writeGeneratedReference } from './docs-gen.ts';
import { runInvariantChecks } from './invariants.ts';
import { log } from './log.ts';
import { discoverResources, UI_HOST } from './resources.ts';
import { scaffoldResource } from './scaffold.ts';
import { previewUi } from './ui.ts';
import { installServerDependencies, runServer } from './server.ts';

const USAGE = `Usage (run from framework/):
  pnpm build [resource...] [--prod]   Build all (or the named) resources into ../server-data/resources
  pnpm dev [resource...]              Build, then rebuild on change
  pnpm ui:dev                         Preview openv-ui in a browser with mock data over a local backdrop
  pnpm new <name> --group core|dev|modules  Create a resource from the template (modules use the SDK)
  pnpm server:deps [--force]          Download oxmysql
  pnpm server                         Start FXServer from server-data (needs FXSERVER_DIR in .env; runs server:deps first if needed)
  pnpm check:invariants               Static architecture checks
  pnpm docs:gen                       Regenerate docs/reference/generated from @openv/contracts
  pnpm docs:check                     Docs checks (frontmatter, links, generated reference, contracts, tables, natives)`;

async function main(): Promise<number> {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      prod: { type: 'boolean', default: false },
      force: { type: 'boolean', default: false },
      group: { type: 'string', default: 'core' },
      help: { type: 'boolean', short: 'h', default: false },
    },
  });
  const [command, ...args] = positionals;

  if (values.help || !command) {
    console.log(USAGE);
    return command ? 0 : 1;
  }

  switch (command) {
    case 'build': {
      const resources = await discoverResources(args);
      const results = await Promise.all(resources.map((r) => buildResource(r, { prod: values.prod })));
      const failed = results.filter((ok) => !ok).length;
      log.info('build', `${resources.length - failed}/${resources.length} resources built`);
      return failed > 0 ? 1 : 0;
    }

    case 'watch': {
      const resources = await discoverResources(args);
      await Promise.all(resources.map((r) => watchResource(r, { prod: false })));
      log.info(
        'watch',
        `watching ${resources.length} resource(s). Run \`ensure <name>\` in FXServer to reload.`,
      );
      return new Promise<number>(() => {});
    }

    case 'ui-dev': {
      const [host] = await discoverResources([UI_HOST]);
      await previewUi(host!);
      return new Promise<number>(() => {});
    }
    case 'new': {
      const [name] = args;
      if (!name) {
        console.log(USAGE);
        return 1;
      }
      const dir = await scaffoldResource(name, values.group);
      log.success(name, `created ${path.relative(process.cwd(), dir)}`);
      log.info(name, 'run `pnpm install` to link it into the workspace');
      return 0;
    }

    case 'server-deps':
      await installServerDependencies(values.force);
      return 0;

    case 'server':
      return runServer();

    case 'check-invariants': {
      const violations = await runInvariantChecks();
      for (const v of violations) log.error(v.rule, `${v.file}:${v.line} ${v.message}`);
      if (violations.length === 0) log.success('invariants', 'all checks passed');
      return violations.length > 0 ? 1 : 0;
    }

    case 'docs-gen': {
      const files = await writeGeneratedReference();
      log.success('docs', `wrote docs/reference/generated/{${files.join(',')}}`);
      return 0;
    }

    case 'docs-check': {
      const issues = await runDocsCheck();
      for (const issue of issues) log.error('docs', `docs/${issue.file}: ${issue.message}`);
      if (issues.length === 0) log.success('docs', 'all checks passed');
      return issues.length > 0 ? 1 : 0;
    }

    default:
      console.log(USAGE);
      return 1;
  }
}

main().then(
  (code) => process.exit(code),
  (error: unknown) => {
    log.error('tooling', error instanceof Error ? error.message : String(error));
    process.exit(1);
  },
);

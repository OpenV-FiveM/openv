import path from 'node:path';

/** The pnpm workspace (`framework/`). */
export const ROOT = path.resolve(import.meta.dirname, '../..');
/** The git root (parent of `framework/`). It must never contain a package.json. */
export const REPO_ROOT = path.resolve(ROOT, '..');
export const DOCS_DIR = path.join(REPO_ROOT, 'docs');
export const RESOURCES_DIR = path.join(ROOT, 'resources');
export const PACKAGES_DIR = path.join(ROOT, 'packages');
export const TEMPLATE_DIR = path.join(ROOT, 'tooling', 'templates', 'resource');
export const MODULE_TEMPLATE_DIR = path.join(ROOT, 'tooling', 'templates', 'module');

// server-data must stay outside the workspace: FXServer's Node permission model makes any package.json or
// node_modules above a resource fatal or leaky for that resource (docs/01-workspace-and-tooling.md §2).
export const SERVER_DATA_DIR = path.join(REPO_ROOT, 'server-data');
export const OUTPUT_DIR = path.join(SERVER_DATA_DIR, 'resources');

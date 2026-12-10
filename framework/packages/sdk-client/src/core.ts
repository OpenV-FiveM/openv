import type { KernelClientExports } from '@openv/contracts';

/** openv-core's client export surface (docs/reference/sdk.md). */
export function core(): KernelClientExports {
  const g = globalThis as unknown as { exports: Record<string, KernelClientExports | undefined> };
  const api = g.exports['openv-core'];
  if (!api) throw new Error('openv-core is not running');
  return api;
}

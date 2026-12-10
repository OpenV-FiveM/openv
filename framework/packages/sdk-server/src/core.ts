import type { KernelServerExports } from '@openv/contracts';

/** openv-core's export surface. Every module call goes through here (docs/reference/sdk.md). */
export function core(): KernelServerExports {
  const g = globalThis as unknown as { exports: Record<string, KernelServerExports | undefined> };
  const api = g.exports['openv-core'];
  if (!api)
    throw new Error("openv-core is not running: add it to this resource's dependencies and start it first");
  return api;
}

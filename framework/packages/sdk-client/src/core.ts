import type { KernelClientExports } from '@openv/contracts';

/** This instance of the resource: a restart gets a new one, so the kernel can tell a restart from a stop. */
export const INSTANCE = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
let greeted = false;

/** openv-core's client export surface (docs/reference/sdk.md). */
export function core(): KernelClientExports {
  const g = globalThis as unknown as { exports: Record<string, KernelClientExports | undefined> };
  const api = g.exports['openv-core'];
  if (!api) throw new Error('openv-core is not running');
  if (!greeted) {
    greeted = true;
    api.sdkHello(INSTANCE);
  }
  return api;
}

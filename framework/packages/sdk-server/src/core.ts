import type { KernelServerExports } from '@openv/contracts';

/** This instance of the resource: a restart gets a new one, so the kernel can tell a restart from a stop. */
const INSTANCE = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
let greeted = false;

/** openv-core's export surface. Every module call goes through here (docs/reference/sdk.md). */
export function core(): KernelServerExports {
  const g = globalThis as unknown as { exports: Record<string, KernelServerExports | undefined> };
  const api = g.exports['openv-core'];
  if (!api)
    throw new Error("openv-core is not running: add it to this resource's dependencies and start it first");
  if (!greeted) {
    greeted = true;
    api.sdkHello(INSTANCE);
  }
  return api;
}

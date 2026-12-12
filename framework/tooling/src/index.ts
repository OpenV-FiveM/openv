/**
 * The shape of `resource.config.ts`. `fxmanifest.lua` is generated from it by `pnpm build` and never hand-edited.
 *
 * `ui` is accepted only for `openv-ui`, the single NUI host (AGENTS.md §3.3); any other resource fails the build.
 */
export interface ResourceConfig {
  description?: string;
  version?: string;
  /** Resources that must be started first. Start order comes from dependencies, never from polling. */
  dependencies?: string[];
  /** Set to false to skip the client bundle even if `src/client/index.ts` exists. */
  client?: boolean;
  /** Set to false to skip the server bundle even if `src/server/index.ts` exists. */
  server?: boolean;
  /** Globs (relative to the resource) copied to the output and listed in `files`, so clients can load them. */
  files?: string[];
  /** openv-ui only: build `ui/` (index.html + React) with Vite and serve it as the `ui_page`. */
  ui?: boolean;
  /**
   * This resource's views (`ui/views.tsx`, exporting `views` by view id) are compiled into openv-ui's page
   * (docs/03 §A.2). Rebuild openv-ui after changing them.
   */
  views?: boolean;
  /** Copy `stream/` (Legacy GTA V) to the output; FXServer streams it to players. Never listed in `files`. */
  stream?: boolean;
  /** `data_file` entries, e.g. a `SCALEFORM_DLC_FILE`; each path must also be listed by `files`. */
  dataFiles?: { type: 'SCALEFORM_DLC_FILE'; path: string }[];
  /** Node version requested from FXServer for the server bundle. */
  nodeVersion?: '22';
}

export function defineResource(config: ResourceConfig): ResourceConfig {
  return config;
}

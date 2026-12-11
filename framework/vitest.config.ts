import { defineConfig } from 'vitest/config';

// Unit tests cover pure code only: packages/* and every resource's src/domain/ (no FiveM globals there).
export default defineConfig({
  test: {
    include: [
      'packages/*/src/**/*.test.ts',
      'resources/*/*/src/domain/**/*.test.ts',
      'tooling/src/**/*.test.ts',
      'apps/realtime/src/**/*.test.ts',
    ],
    environment: 'node',
  },
});

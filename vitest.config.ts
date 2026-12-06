import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    // These drive the real bridge server / boss collector / driver — product runtime that
// lives in dyyz1993/xbrowser. They run there; this repo tests the plugins.
exclude: [
      'tests/plugins/boss-local-browser.test.ts',
      'tests/plugins/twitter-local-browser.test.ts',
      'tests/plugins/boss.test.ts',
      'tests/plugins/chrome-bridge.test.ts',
      'tests/plugins/chrome-bridge-click.test.ts',
      'tests/plugins/chrome-bridge-guard.test.ts',
      'tests/plugins/chrome-bridge-server-concurrency.test.ts',
      'tests/plugins/chrome-bridge-setfiles.test.ts',
      'tests/plugins/chrome-bridge-supersede.test.ts',
      'node_modules/**',
    ],
    testTimeout: 60000,
  },
});

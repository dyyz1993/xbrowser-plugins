import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    exclude: ['tests/plugins/boss-local-browser.test.ts', 'tests/plugins/twitter-local-browser.test.ts', 'node_modules/**'],
    testTimeout: 60000,
  },
});

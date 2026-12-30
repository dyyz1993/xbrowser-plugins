import project from './tsconfig.json';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    // Driver and bridge integration specs live and run in dyyz1993/xbrowser.
    // Keep the test runner and compiler on the same set of plugin tests.
    exclude: [...project.exclude, 'node_modules/**'],
    testTimeout: 60000,
  },
});

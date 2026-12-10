import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';
import { WxtVitest } from 'wxt/testing/vitest-plugin';

export default defineConfig({
  // Fake `browser` API, so code using WXT storage can be tested.
  plugins: [WxtVitest()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: {
    maxWorkers: 3,
    include: ['src/**/*.test.ts'],
  },
});

import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  // Every test starts its own browser with the extension loaded.
  workers: 1,
  timeout: 20_000,
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
});

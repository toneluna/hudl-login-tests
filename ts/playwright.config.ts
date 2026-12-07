import { defineConfig, devices } from '@playwright/test';
import { QUICKPIZZA_TOKEN, QUICKPIZZA_URL } from './api/quickpizza';

export default defineConfig({
  outputDir: './test-results',
  // Keep load on live sites low: no parallel workers.
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      testDir: './tests',
      use: { ...devices['Desktop Chrome'], baseURL: 'https://www.hudl.com' },
    },
    {
      name: 'api',
      testDir: './api',
      use: {
        baseURL: QUICKPIZZA_URL,
        extraHTTPHeaders: { Authorization: `token ${QUICKPIZZA_TOKEN}` },
      },
    },
  ],
});
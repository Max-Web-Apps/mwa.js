import { defineConfig } from '@playwright/test';

const origin = 'http://127.0.0.1:5184';

export default defineConfig({
  testDir: './tests/browser',
  testMatch: '**/*.browser.ts',
  use: {
    baseURL: origin,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    ...(process.env.PLAYWRIGHT_CHANNEL ? { channel: process.env.PLAYWRIGHT_CHANNEL } : {}),
  },
  webServer: {
    command: 'pnpm --filter mwa-docs exec vitepress preview --host 127.0.0.1 --port 5184 --strictPort',
    url: origin + '/mwa.js/',
    reuseExistingServer: false,
  },
});

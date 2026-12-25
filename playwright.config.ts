import { defineConfig } from '@playwright/test';

/** Tests run against a production build so they never depend on a running dev server. */
export default defineConfig({
  testDir: 'e2e',
  outputDir: 'test-results',
  timeout: 45_000,
  use: { baseURL: 'http://localhost:5199', viewport: { width: 1440, height: 860 } },
  webServer: {
    command: 'npx vite build && npx vite preview --port 5199 --strictPort',
    url: 'http://localhost:5199',
    reuseExistingServer: false,
    timeout: 120_000,
  },
});

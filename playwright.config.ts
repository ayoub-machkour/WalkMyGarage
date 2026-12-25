import { defineConfig } from '@playwright/test';

/** Tests run against a production build so they never depend on a running dev server. */
export default defineConfig({
  testDir: 'e2e',
  outputDir: 'test-results',
  // WebGL runs in software in headless browsers; several 3D tests at once slow every test down.
  timeout: 90_000,
  workers: 2,
  expect: { timeout: 10_000 },
  use: { baseURL: 'http://localhost:5199', viewport: { width: 1440, height: 860 } },
  webServer: {
    command: 'npx vite build && npx vite preview --port 5199 --strictPort',
    url: 'http://localhost:5199',
    reuseExistingServer: false,
    timeout: 120_000,
  },
});

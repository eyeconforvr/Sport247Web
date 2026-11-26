import { defineConfig } from '@playwright/test';
const frontendPort = Number(process.env.E2E_FRONTEND_PORT || 5174);
const frontendUrl = `http://127.0.0.1:${frontendPort}`;
export default defineConfig({
  testDir: './tests',
  testMatch: '*.spec.ts',
  fullyParallel: false,
  workers: 1,
  timeout: 60000,
  expect: { timeout: 15000 },
  reporter: 'list',
  use: {
    baseURL: frontendUrl,
    headless: true,
    viewport: { width: 1440, height: 1000 },
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      command: 'node --experimental-test-module-mocks tests/backend.mjs',
      url: 'http://127.0.0.1:8010/healthz',
      reuseExistingServer: false,
      timeout: 30000,
    },
    {
      command: `npm run dev -- --port ${frontendPort}`,
      url: frontendUrl,
      env: { BACKEND_PROXY_TARGET: 'http://127.0.0.1:8010' },
      reuseExistingServer: false,
    },
  ],
});

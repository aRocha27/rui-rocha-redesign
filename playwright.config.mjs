import { defineConfig, devices } from '@playwright/test';

// Two servers: the built site (dist) for QA and the source tree (prototype) for
// the unbuilt hero harness. Both are plain Node servers, no dependencies.
export default defineConfig({
  testDir: 'tests',
  timeout: 90_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: [
    { command: 'node scripts/serve.mjs --root dist --port 4173 --headers', url: 'http://127.0.0.1:4173/', reuseExistingServer: true },
    { command: 'node scripts/serve.mjs --root prototype --port 4174', url: 'http://127.0.0.1:4174/', reuseExistingServer: true },
  ],
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
});

import { defineConfig, devices } from '@playwright/test';

const url = 'http://localhost:4179/werewolf-assistant/';

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  workers: 4,
  timeout: 20_000,
  use: { baseURL: url },
  projects: [
    { name: 'small-phone', use: { ...devices['Pixel 7'], viewport: { width: 320, height: 568 } } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'npm run build && npx vite preview --port 4179 --strictPort',
    url,
    reuseExistingServer: false,
  },
});

import { defineConfig } from '@playwright/test';
import { existsSync, readdirSync } from 'node:fs';

// Replit's Nix image can supply Chromium without a Playwright download.
// Detect it rather than committing a machine-specific store hash.
const nixChromium = process.platform === 'linux' && existsSync('/nix/store')
  ? readdirSync('/nix/store')
    .filter((name) => /-playwright-chromium(?:-cjk)?-/.test(name))
    .sort().reverse()
    .map((name) => `/nix/store/${name}/chrome-linux/chrome`)
    .find((path) => existsSync(path))
  : undefined;
const executablePath = process.env.CHROMIUM_EXECUTABLE_PATH || nixChromium;

const baseURL = process.env.BROWSER_TEST_BASE_URL
  || (process.env.REPLIT_EXPO_DEV_DOMAIN ? `https://${process.env.REPLIT_EXPO_DEV_DOMAIN}` : undefined);
if (!baseURL) {
  throw new Error('Set BROWSER_TEST_BASE_URL to the running Expo web preview URL.');
}
const url = new URL(baseURL);
if (!['http:', 'https:'].includes(url.protocol)) {
  throw new Error('BROWSER_TEST_BASE_URL must be an HTTP(S) URL.');
}

export default defineConfig({
  testDir: './tests/browser',
  outputDir: '../../generated-artifacts/uber-safety/browser-results',
  reporter: [['list'], ['html', {
    outputFolder: '../../generated-artifacts/uber-safety/browser-report', open: 'never',
  }]],
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL,
    browserName: 'chromium',
    viewport: { width: 400, height: 720 },
    locale: 'en-US',
    timezoneId: 'America/Los_Angeles',
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    launchOptions: executablePath ? { executablePath } : {},
  },
});

import { defineConfig } from 'playwright/test';

const DEFAULT_BASE_URL = 'http://localhost:3000';
const CI_RETRIES = 2;

export default defineConfig({
  testDir: '.',
  testMatch: '*.spec.ts',
  retries: process.env.CI ? CI_RETRIES : 0,
  reporter: [['list']],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? DEFAULT_BASE_URL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure'
  }
});

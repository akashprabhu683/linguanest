import { defineConfig, devices } from '@playwright/test'

const baseURL = 'http://127.0.0.1:5173'

export default defineConfig({
  testDir: './tests/browser',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL,
    // Keep browser acceptance deterministic and avoid waiting through decorative transitions.
    reducedMotion: 'reduce',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    // Keep the iPad viewport/touch characteristics while using the Chromium
    // engine installed by CI (the iPad device preset defaults to WebKit).
    { name: 'tablet-chromium', use: { ...devices['iPad (gen 7)'], browserName: 'chromium' } },
    { name: 'mobile-chromium', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'npm run dev --workspace @linguanest/web -- --host 127.0.0.1',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
    // A syntactically valid, isolated Supabase configuration lets the public
    // UI render. Tests never submit credentials or contact the auth service.
    env: {
      VITE_SUPABASE_URL: process.env.E2E_SUPABASE_URL || 'https://linguanest-playwright.invalid',
      VITE_SUPABASE_PUBLISHABLE_KEY: process.env.E2E_SUPABASE_PUBLISHABLE_KEY || 'playwright-public-test-key',
    },
  },
})

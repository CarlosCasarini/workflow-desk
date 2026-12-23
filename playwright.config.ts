import { defineConfig, devices } from "@playwright/test";

// The production server in CI, or with E2E_PRODUCTION=1. Otherwise the development one, which
// is reused when it is already running.
const production = Boolean(process.env.CI || process.env.E2E_PRODUCTION);

/**
 * Needs the local Supabase running (`supabase start`) and `.env.local` pointing to it.
 * Every run signs up new users and leaves them in the local database.
 */
export default defineConfig({
  testDir: "./e2e",
  forbidOnly: Boolean(process.env.CI),
  // Pages are compiled on their first visit in development, which can be slow.
  timeout: 60_000,
  expect: { timeout: 15_000 },
  workers: 2,
  reporter: "list",
  use: { baseURL: "http://localhost:3000", trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: production ? "npm run build && npm run start" : "npm run dev",
    url: "http://localhost:3000/login",
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});

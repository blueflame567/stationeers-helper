import { defineConfig } from "@playwright/test"

const baseURL = process.env.TEST_URL || "http://127.0.0.1:4188"
export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.ts",
  use: { baseURL, viewport: { width: 1360, height: 880 } },
  webServer: process.env.TEST_URL
    ? undefined
    : {
        command: "npm run preview -- --host 127.0.0.1 --port 4188 --strictPort",
        url: baseURL,
        reuseExistingServer: false,
      },
  reporter: "list",
  expect: { timeout: 7500 },
})

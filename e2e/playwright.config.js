import { defineConfig, devices } from "@playwright/test";

const API = "http://127.0.0.1:8200";
const WEB = "http://127.0.0.1:4173";

// Everything the test backend needs. TESTING turns off rate limits and sends no real email.
const backendEnv = {
  ...process.env,
  TESTING: "true",
  CREATE_INDEXES: "true",
  DATABASE_NAME: "uom_e2e",
  SECRET_KEY: process.env.SECRET_KEY || "e2e-secret-never-used-anywhere-else",
  CORS_ORIGINS: WEB,
  FRONTEND_URL: WEB,
  REQUIRE_EMAIL_VERIFICATION: "false",
  ALLOWED_EMAIL_DOMAINS: "",
  ADMIN_EMAILS: "e2e.admin@example.com",
  // Test accounts are seconds old, so let their reports count
  REPORT_MIN_ACCOUNT_DAYS: "0",
  REDIS_URL: "",
  // In CI there is no backend/.env, so the database address comes from here
  ...(process.env.E2E_MONGO_URL ? { MONGO_URL: process.env.E2E_MONGO_URL } : {}),
};

export default defineConfig({
  testDir: "./tests",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: WEB,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    channel: 'chrome',
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: `${process.env.E2E_PYTHON || "python"} -m uvicorn app.main:app --host 127.0.0.1 --port 8200`,
      cwd: "../backend",
      url: `${API}/`,
      timeout: 120_000,
      reuseExistingServer: false,
      env: backendEnv,
    },
    {
      command: "npm run build && npx vite preview --host 127.0.0.1 --port 4173 --strictPort",
      cwd: "../frontend",
      url: WEB,
      timeout: 240_000,
      reuseExistingServer: false,
      env: {
        ...process.env,
        VITE_API_URL: API,
        VITE_DEMO_LOGINS: "false",
        VITE_REQUIRE_UNI_EMAIL: "false",
        VITE_CHAT_TRANSPORT: "websocket",
      },
    },
  ],
});
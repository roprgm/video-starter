import { defineConfig } from '@playwright/test'

const baseURL = 'http://localhost:5179'

export default defineConfig({
  testDir: './e2e',
  timeout: 60000,
  use: { baseURL, channel: 'chrome', trace: 'retain-on-failure' },
  webServer: {
    command: 'bun run dev --mode test --port 5179 --strictPort',
    url: baseURL,
    gracefulShutdown: { signal: 'SIGTERM', timeout: 5000 },
  },
})

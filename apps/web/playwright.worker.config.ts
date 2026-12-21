import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  testMatch: 'worker.smoke.ts',
  outputDir: 'test-results/worker',
  use: { baseURL: 'http://127.0.0.1:8791' },
  webServer: {
    command: 'wrangler dev --local --port 8791 --var ENABLE_ADMIN:true --persist-to test-results/worker/r2',
    port: 8791,
  },
})

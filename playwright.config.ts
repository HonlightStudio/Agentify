import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'tests/e2e',
  workers: 2,
  use: { baseURL: 'http://localhost:5173', reducedMotion: 'reduce' },
  projects: [
    {
      name: 'chromium',
      use: { browserName: 'chromium', channel: process.env.AGENTIFY_CHROMIUM_CHANNEL },
    },
    { name: 'firefox', use: { browserName: 'firefox' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
  webServer: [
    {
      command: 'pnpm --filter playground dev',
      url: 'http://localhost:5173',
      reuseExistingServer: !process.env.CI,
    },
    {
      command: 'dotnet run --project server/src/Agentify.Server',
      url: 'http://localhost:5080/health',
      reuseExistingServer: !process.env.CI,
      timeout: 120000,
    },
  ],
})

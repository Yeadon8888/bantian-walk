import { defineConfig } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
const portable = process.env.PORTABLE === '1'
const baseURL = portable
  ? pathToFileURL(resolve('portable/坂田漫游.html')).href
  : process.env.SITE || 'http://127.0.0.1:4197/'
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  timeout: process.env.SITE ? 145000 : 85000,
  expect: { timeout: 11000 },
  workers: 1,
  retries: 0,
  use: {
    channel: process.env.CHROMIUM === 'bundled' ? undefined : 'chrome',
    baseURL,
    offline: portable,
    viewport: { width: 1366, height: 812 },
    acceptDownloads: true,
    launchOptions: {
      args: [
        '--ignore-gpu-blocklist',
        '--enable-unsafe-swiftshader',
        ...(process.env.BROWSER_DIRECT ? ['--no-proxy-server'] : []),
      ],
    },
    actionTimeout: 15000,
    screenshot: 'only-on-failure',
  },
  webServer:
    portable || process.env.SITE
      ? undefined
      : { command: 'npm run preview -- --strictPort', url: baseURL, reuseExistingServer: true },
})

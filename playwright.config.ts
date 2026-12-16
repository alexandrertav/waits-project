import { defineConfig } from '@playwright/test';

const production = process.env.VERCEL_ENV === 'production';

export default defineConfig({
  testDir: './tests',
  ...(production
    ? { testMatch: ['**/production-pages.spec.{js,ts}', '**/calibration-guide.spec.{js,ts}', '**/component-catalog.spec.{js,ts}'] }
    : { testIgnore: '**/production-pages.spec.{js,ts}' }),
  workers: 1,
  use: {
    baseURL: 'http://127.0.0.1:4174',
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
  },
  projects: [
    {
      name: 'chromium',
      grepInvert: /@webkit/,
      use: { browserName: 'chromium', launchOptions: { args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] } },
    },
    { name: 'webkit', grep: /@webkit|@cross-browser/, use: { browserName: 'webkit' } },
  ],
  webServer: {
    env: { VERCEL_ENV: production ? 'production' : 'preview' },
    command: 'npm run build && npm start',
    url: 'http://127.0.0.1:4174',
    timeout: 180_000,
  },
});

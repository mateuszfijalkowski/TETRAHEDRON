// Testy E2E sklepu. Adres i hasło sklepu podaje się w zmiennych środowiskowych (nigdy w repozytorium):
//   STORE_URL        np. https://tetrahedron-shop.myshopify.com
//   STORE_PASSWORD   hasło witryny (tylko gdy sklep jest zablokowany hasłem)
//   PREVIEW_THEME_ID opcjonalnie: ID nieopublikowanego motywu do testów (zamiast motywu na żywo)
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  // hasło witryny wpisywane raz, poza testami i bez śladu — patrz tests/e2e/global-setup.mjs
  globalSetup: './tests/e2e/global-setup.mjs',
  timeout: 45_000,
  retries: 1,
  workers: 1, // jeden koszyk na sesję — testy koszyka nie mogą biec równolegle
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'tests/report' }]],
  use: {
    baseURL: process.env.STORE_URL || 'https://tetrahedron-shop.myshopify.com',
    storageState: 'tests/.auth/storefront.json',
    locale: 'pl-PL',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
});

// Jednorazowe odblokowanie sklepu zabezpieczonego hasłem, PRZED testami.
// Działa w osobnej przeglądarce bez nagrywania śladu (trace), więc hasło nie trafia
// do plików test-results/ ani do raportu. Testy dostają tylko zapisaną sesję (cookie).
import { chromium } from '@playwright/test';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

export const STATE_FILE = 'tests/.auth/storefront.json';

export default async function globalSetup(config) {
  const { baseURL } = config.projects[0].use;
  const browser = await chromium.launch();
  try {
    // Zapisana sesja z poprzedniego uruchomienia, jeśli jeszcze działa — wtedy hasło nie jest potrzebne
    const saved = existsSync(STATE_FILE) ? { storageState: STATE_FILE } : {};
    const context = await browser.newContext({ baseURL, ...saved });
    const page = await context.newPage();
    await page.goto('/');
    if (new URL(page.url()).pathname.startsWith('/password')) {
      const password = process.env.STORE_PASSWORD;
      if (!password) throw new Error('Sklep jest zablokowany hasłem — ustaw STORE_PASSWORD');
      const form = page.locator('form[action*="password"]');
      // W motywie pole hasła jest schowane w zwiniętym <details> („Jestem właścicielem”)
      const summary = form.locator('summary');
      if (await summary.count()) await summary.first().click();
      await form.locator('input[type="password"]').fill(password);
      await Promise.all([
        page.waitForURL((u) => !u.pathname.startsWith('/password')),
        form.locator('[type="submit"]').click(),
      ]);
    }
    mkdirSync(dirname(STATE_FILE), { recursive: true });
    await context.storageState({ path: STATE_FILE });
  } finally {
    await browser.close();
  }
}

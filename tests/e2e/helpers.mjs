import { expect } from '@playwright/test';

export const PRODUCT = process.env.TEST_PRODUCT || '/products/test-pierscionek-drop';
const previewId = process.env.PREVIEW_THEME_ID;

/** Adres z opcjonalnym podglądem motywu testowego. */
export const url = (path) => {
  if (!previewId) return path;
  return path + (path.includes('?') ? '&' : '?') + `preview_theme_id=${previewId}`;
};

/** Przechodzi przez stronę z hasłem, jeśli sklep jest zablokowany. Hasło tylko ze zmiennej środowiskowej. */
export async function unlock(page) {
  await page.goto(url('/'));
  if (!new URL(page.url()).pathname.startsWith('/password')) return;
  const password = process.env.STORE_PASSWORD;
  if (!password) throw new Error('Sklep jest zablokowany hasłem — ustaw STORE_PASSWORD');
  await page.locator('form[action*="password"] input[type="password"]').fill(password);
  await page.locator('form[action*="password"] [type="submit"]').click();
  await page.waitForURL((u) => !u.pathname.startsWith('/password'));
}

/** Czyści koszyk przez Ajax API (bez interfejsu). */
export async function clearCart(page) {
  await page.request.post('/cart/clear.js');
}

/** Pierwszy dostępny wariant produktu (z /products/<handle>.js). */
export async function firstAvailableVariant(page, handlePath = PRODUCT) {
  const res = await page.request.get(`${handlePath}.js`);
  expect(res.ok()).toBeTruthy();
  const product = await res.json();
  const variant = product.variants.find((v) => v.available);
  if (!variant) throw new Error(`Brak dostępnego wariantu w ${handlePath}`);
  return { product, variant };
}

/** Strona nie może przewijać się w poziomie. */
export async function expectNoHorizontalOverflow(page) {
  const { scroll, client } = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth,
  }));
  expect(scroll, 'poziome przewijanie strony').toBeLessThanOrEqual(client + 1);
}

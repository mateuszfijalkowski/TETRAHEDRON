import { expect } from '@playwright/test';

export const PRODUCT = process.env.TEST_PRODUCT || '/products/test-pierscionek-drop';
const previewId = process.env.PREVIEW_THEME_ID;

/** Adres z opcjonalnym podglądem motywu testowego. */
export const url = (path) => {
  if (!previewId) return path;
  return path + (path.includes('?') ? '&' : '?') + `preview_theme_id=${previewId}`;
};

/** Sprawdza, że sesja z global-setup odblokowała sklep. Hasła tu nie wpisujemy: wszystko, co robi test,
 *  trafia do śladu (trace), a hasło nie może się tam znaleźć. */
export async function unlock(page) {
  await page.goto(url('/'));
  if (new URL(page.url()).pathname.startsWith('/password')) {
    throw new Error('Sklep nadal pokazuje stronę z hasłem — sprawdź STORE_PASSWORD (global-setup)');
  }
}

/** Zapytanie do Ajax API sklepu wykonane wewnątrz strony (fetch przeglądarki).
 *  Nie używamy page.request: Shopify odrzuca ten klient (HTTP 429) jako ruch spoza przeglądarki.
 *  Strona musi być już otwarta w domenie sklepu (robi to unlock w beforeEach). */
export async function ajax(page, path, body) {
  return page.evaluate(async ({ path, body }) => {
    const init = body === undefined ? {} : {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
    };
    const res = await fetch(path, init);
    let json = null;
    try { json = await res.json(); } catch { /* brak JSON */ }
    return { status: res.status, ok: res.ok, json };
  }, { path, body });
}

/** Czyści koszyk przez Ajax API (bez interfejsu). */
export async function clearCart(page) {
  await ajax(page, '/cart/clear.js', {});
}

/** Dodaje wariant do koszyka; zwraca status HTTP (422 = odrzucone, np. ponad stan). */
export async function addToCart(page, id, quantity = 1) {
  return (await ajax(page, '/cart/add.js', { id, quantity })).status;
}

/** Aktualny koszyk (/cart.js). */
export async function getCart(page) {
  return (await ajax(page, '/cart.js')).json;
}

/** Pierwszy dostępny wariant produktu (z /products/<handle>.js). */
export async function firstAvailableVariant(page, handlePath = PRODUCT) {
  const res = await ajax(page, `${handlePath}.js`);
  expect(res.ok, `GET ${handlePath}.js → HTTP ${res.status}`).toBeTruthy();
  const product = res.json;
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

// Najważniejsze ścieżki sklepu. Żaden test nie wpisuje danych osobowych ani płatniczych
// i nie składa zamówienia — test kasy kończy się na załadowaniu strony Shopify Checkout.
import { test, expect } from '@playwright/test';
import { unlock, clearCart, firstAvailableVariant, expectNoHorizontalOverflow, url, PRODUCT } from './helpers.mjs';

test.beforeEach(async ({ page }) => {
  await unlock(page);
  await clearCart(page);
});

test('1. strona główna się otwiera', async ({ page }) => {
  const res = await page.goto(url('/'));
  expect(res.status()).toBe(200);
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page).toHaveTitle(/TETRAHEDRON/);
  await expectNoHorizontalOverflow(page);
});

test('2. katalog produktów', async ({ page }) => {
  await page.goto(url('/collections/all'));
  const cards = page.locator('.product-card');
  await expect(cards.first()).toBeVisible();
  expect(await cards.count()).toBeGreaterThan(0);
  // pierwsza karta ładuje się od razu (obraz LCP)
  const firstImg = cards.first().locator('img');
  if (await firstImg.count()) await expect(firstImg).toHaveAttribute('loading', 'eager');
  await expectNoHorizontalOverflow(page);
});

test('3. otwarcie produktu z katalogu', async ({ page }) => {
  await page.goto(url('/collections/all'));
  const card = page.locator('.product-card').first();
  const name = (await card.locator('.product-card__name').innerText()).trim();
  await card.click();
  await expect(page).toHaveURL(/\/products\//);
  await expect(page.locator('h1')).toContainText(name);
  await expect(page.locator('[data-product-form]')).toBeVisible();
});

test('4. wybór wariantu zmienia id i adres', async ({ page }) => {
  const { product, variant } = await firstAvailableVariant(page);
  test.skip(product.variants.length < 2, 'produkt testowy ma jeden wariant');
  await page.goto(url(PRODUCT));
  const value = variant.options[0];
  await page.locator(`[data-option-index="0"][value="${value}"]`).check({ force: true });
  await expect(page.locator('[data-variant-id]')).toHaveValue(String(variant.id));
  await expect(page).toHaveURL(new RegExp(`variant=${variant.id}`));
  await expect(page.locator('[data-add-button]')).toBeEnabled();
  // wariant wyprzedany blokuje przycisk
  const soldOut = product.variants.find((v) => !v.available);
  if (soldOut) {
    await page.locator(`[data-option-index="0"][value="${soldOut.options[0]}"]`).check({ force: true });
    await expect(page.locator('[data-add-button]')).toBeDisabled();
  }
});

test('5. dodanie do koszyka otwiera panel koszyka', async ({ page }) => {
  const { variant } = await firstAvailableVariant(page);
  await page.goto(url(`${PRODUCT}?variant=${variant.id}`));
  await page.locator('[data-add-button]').click();
  const drawer = page.locator('[data-cart-drawer]');
  await expect(drawer).toHaveClass(/is-open/);
  await expect(drawer.locator('.cart-line')).toHaveCount(1);
  await expect(page.locator('[data-cart-icon]')).toHaveAttribute('aria-label', /1/);
});

test('6. zmiana ilości na stronie koszyka', async ({ page }) => {
  const { variant } = await firstAvailableVariant(page);
  test.skip(variant.inventory_management && variant.inventory_quantity < 2, 'za mało sztuk na stanie');
  await page.request.post('/cart/add.js', { data: { id: variant.id, quantity: 2 } });
  await page.goto(url('/cart'));
  const qty = page.locator('[data-cart-section] [data-qty-input]').first();
  await expect(qty).toHaveValue('2');
  await page.locator('[data-cart-section] [data-qty-step="-1"]').first().click();
  await expect.poll(async () => (await (await page.request.get('/cart.js')).json()).item_count).toBe(1);
});

test('7. usunięcie produktu bez przeładowania strony', async ({ page }) => {
  const { variant } = await firstAvailableVariant(page);
  await page.request.post('/cart/add.js', { data: { id: variant.id, quantity: 1 } });
  await page.goto(url('/cart'));
  await page.locator('[data-cart-section] [data-cart-remove]').first().click();
  await expect(page.locator('.cart-empty__title, .cart-empty').first()).toBeVisible();
  expect((await (await page.request.get('/cart.js')).json()).item_count).toBe(0);
});

test('8. przejście do kasy (bez danych i bez płatności)', async ({ page }) => {
  const { variant } = await firstAvailableVariant(page);
  await page.request.post('/cart/add.js', { data: { id: variant.id, quantity: 1 } });
  await page.goto(url('/cart'));
  const checkout = page.locator('[data-checkout]');
  // bez wybranej dostawy kasa jest zablokowana
  await page.locator('input[data-delivery-method]').first().waitFor();
  const courier = page.locator('input[data-delivery-method][value="Kurier"]');
  await courier.check({ force: true });
  await expect(checkout).toHaveAttribute('data-delivery-ok', 'true');
  await checkout.click();
  await page.waitForURL(/\/checkouts?\//, { timeout: 30_000 });
  await expect(page.locator('body')).toContainText(/zł|PLN/);
  // koniec testu: nie wpisujemy żadnych danych, nie płacimy
});

test('9. obsługa błędów: 404, puste wyszukiwanie, brak sztuk', async ({ page }) => {
  const res = await page.goto(url('/products/nie-ma-takiego-produktu-e2e'));
  expect(res.status()).toBe(404);
  await expect(page.locator('h1')).toBeVisible();

  await page.goto(url('/search?q=zzqx%3Cb%20id%3De2e%3E'));
  await expect(page.locator('#e2e')).toHaveCount(0); // fraza nie jest wstawiana jako HTML
  await expect(page.locator('.shop-page__empty')).toBeVisible();

  // dodanie ponad stan: Shopify odrzuca nadmiar, a sklep pokazuje komunikat
  const { variant } = await firstAvailableVariant(page);
  test.skip(!variant.inventory_management, 'wariant bez śledzenia stanu');
  const res2 = await page.request.post('/cart/add.js', { data: { id: variant.id, quantity: 999 } });
  const cart = await (await page.request.get('/cart.js')).json();
  expect(res2.status() === 422 || cart.item_count < 999).toBeTruthy();
});

test('10. nawigacja mobilna', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'tylko w projekcie mobile');
  await page.goto(url('/'));
  const toggle = page.locator('#nav-toggle');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#mobile-menu')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(toggle).toBeFocused(); // fokus wraca na przycisk menu
  await toggle.click();
  await page.locator('#mobile-menu a').first().click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expectNoHorizontalOverflow(page);
});

test.describe('responsywność: brak poziomego przewijania', () => {
  for (const width of [320, 360, 375, 390, 430, 768, 1024, 1280, 1440, 1920]) {
    test(`${width}px`, async ({ page, isMobile }) => {
      test.skip(isMobile, 'szerokości ustawiane w projekcie desktop');
      await page.setViewportSize({ width, height: 900 });
      const { variant } = await firstAvailableVariant(page);
      await page.request.post('/cart/add.js', { data: { id: variant.id, quantity: 1 } });
      for (const path of ['/', '/collections/all', PRODUCT, '/cart', '/search?q=a']) {
        await page.goto(url(path));
        await expectNoHorizontalOverflow(page);
      }
    });
  }
});

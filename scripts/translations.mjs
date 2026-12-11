#!/usr/bin/env node
/**
 * Tłumaczenia treści sklepu (produkty, portfolio, teksty strony głównej, strony, dostawy…)
 * na podstawie słownika scripts/content/translations-<język>.json: { "tekst PL": "tekst EN" }.
 * Wartość null = tekst brzmi tak samo w obu językach (nazwy własne) — nie tłumaczymy i nie zgłaszamy.
 *
 * Skrypt przechodzi po wszystkich tłumaczalnych treściach sklepu i dla każdego tekstu, który jest
 * w słowniku, zapisuje tłumaczenie (translationsRegister). Jest idempotentny — pomija teksty,
 * które mają już aktualne, identyczne tłumaczenie. Na końcu wypisuje polskie teksty bez tłumaczenia
 * (np. nowy produkt dodany przez klienta) — wystarczy dopisać je do słownika i uruchomić ponownie.
 *
 * Napisy motywu (przyciski, etykiety) są w locales/*.json, nie tutaj.
 * Uwaga: nazwy kategorii portfolio (metaobiekty) i lista kategorii w ustawieniach sekcji Portfolio
 * muszą być przetłumaczone identycznie — filtr porównuje je po nazwie. Słownik to zapewnia.
 *
 * Wymaga Shopify CLI zalogowanego do sklepu (zakresy read_translations, write_translations
 * oraz odczytu treści: produkty, metaobiekty, strony, motywy, dostawy).
 *
 * Użycie:
 *   node scripts/translations.mjs --store <sklep>.myshopify.com [--locale en] [--dry-run]
 */
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => {
    if (a.startsWith('--')) acc.push([a.slice(2), all[i + 1] && !all[i + 1].startsWith('--') ? all[i + 1] : true]);
    return acc;
  }, [])
);
const STORE = args.store;
const LOCALE = typeof args.locale === 'string' ? args.locale : 'en';
const DRY = Boolean(args['dry-run']);
if (!STORE) {
  console.error('Użycie: node scripts/translations.mjs --store <sklep>.myshopify.com [--locale en] [--dry-run]');
  process.exit(1);
}

const here = dirname(fileURLToPath(import.meta.url));
const dict = JSON.parse(readFileSync(join(here, 'content', `translations-${LOCALE}.json`), 'utf8'));
const tmp = mkdtempSync(join(tmpdir(), 'tetra-translations-'));

let n = 0;
function gql(query, variables = {}) {
  const q = join(tmp, `q${++n}.graphql`);
  const v = join(tmp, `v${n}.json`);
  writeFileSync(q, query);
  writeFileSync(v, JSON.stringify(variables));
  const isMutation = /^\s*mutation/.test(query);
  const res = spawnSync(
    'shopify',
    ['store', 'execute', '--store', STORE, '--query-file', q, '--variable-file', v, '--json', ...(isMutation ? ['--allow-mutations'] : [])],
    { encoding: 'utf8', shell: process.platform === 'win32', maxBuffer: 64 * 1024 * 1024 }
  );
  const start = res.stdout.indexOf('{\n');
  let json;
  try { json = JSON.parse(res.stdout.slice(start)); } catch {
    throw new Error(`Błąd CLI:\n${res.stdout}\n${res.stderr}`);
  }
  if (json.error) throw new Error(JSON.stringify(json.error, null, 2));
  if (json.errors?.length) throw new Error(JSON.stringify(json.errors, null, 2));
  return json.data;
}

// Rodzaje treści, które tłumaczymy. Napisy motywu (ONLINE_STORE_THEME_LOCALE_CONTENT) i e-maile
// Shopify ma już po angielsku; ustawienia motywu (token mapy InPost) i metapola pomijamy celowo.
const TYPES = [
  'PRODUCT', 'COLLECTION', 'METAOBJECT', 'PAGE', 'BLOG', 'ARTICLE', 'MEDIA_IMAGE',
  'PRODUCT_OPTION', 'PRODUCT_OPTION_VALUE', 'FILTER', 'MENU', 'LINK',
  'ONLINE_STORE_THEME_JSON_TEMPLATE', 'ONLINE_STORE_THEME_SECTION_GROUP',
  'SHOP', 'SHOP_POLICY', 'DELIVERY_METHOD_DEFINITION', 'PAYMENT_GATEWAY',
];
const SKIP_KEYS = new Set(['handle']); // adresy URL zostają polskie (przekierowania, linki)

const QUERY = `query($t: TranslatableResourceType!, $after: String, $locale: String!) {
  translatableResources(first: 100, resourceType: $t, after: $after) {
    pageInfo { hasNextPage endCursor }
    nodes { resourceId translatableContent { key value digest } translations(locale: $locale) { key value outdated } }
  }
}`;
const MUTATION = `mutation($id: ID!, $translations: [TranslationInput!]!) {
  translationsRegister(resourceId: $id, translations: $translations) { userErrors { field message } }
}`;

const isTextual = (v) => /[a-ząćęłńóśźż]{3}/i.test(v) && !/^(gid|shopify):\/\//.test(v) && !/^eyJ/.test(v) && !v.startsWith('{');
let saved = 0;
let same = 0;
const missing = new Map();

for (const type of TYPES) {
  let after = null;
  let typeSaved = 0;
  do {
    const data = gql(QUERY, { t: type, after, locale: LOCALE });
    const page = data.translatableResources;
    for (const r of page.nodes) {
      const current = new Map(r.translations.filter((t) => !t.outdated).map((t) => [t.key, t.value]));
      const batch = [];
      for (const c of r.translatableContent) {
        if (!c.value || SKIP_KEYS.has(c.key)) continue;
        const en = dict[c.value];
        if (en === null) continue; // w słowniku: null = brzmi tak samo po angielsku (nazwy własne)
        if (en === undefined) {
          if (isTextual(c.value) && !current.has(c.key)) missing.set(c.value, `${type} ${c.key}`);
          continue;
        }
        if (current.get(c.key) === en) { same++; continue; }
        batch.push({ key: c.key, value: en, locale: LOCALE, translatableContentDigest: c.digest });
      }
      if (!batch.length) continue;
      if (!DRY) {
        const res = gql(MUTATION, { id: r.resourceId, translations: batch });
        const errs = res.translationsRegister.userErrors;
        if (errs.length) throw new Error(`${r.resourceId}: ${JSON.stringify(errs)}`);
      }
      typeSaved += batch.length;
    }
    after = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null;
  } while (after);
  saved += typeSaved;
  if (typeSaved) console.log(`${type}: ${DRY ? 'do zapisania' : 'zapisano'} ${typeSaved}`);
}

console.log(`\n${DRY ? '[dry-run] ' : ''}Tłumaczeń ${DRY ? 'do zapisania' : 'zapisanych'}: ${saved}, już aktualnych: ${same}.`);
if (missing.size) {
  console.log(`\nTeksty bez tłumaczenia w słowniku (${missing.size}) — na stronie ${LOCALE.toUpperCase()} zostaną po polsku:`);
  for (const [pl, where] of missing) console.log(`  [${where}] ${pl.replace(/\s+/g, ' ').slice(0, 90)}`);
}

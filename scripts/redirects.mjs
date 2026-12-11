#!/usr/bin/env node
/**
 * Przekierowania adresów obecnej strony tetrahedron.pl na nowy sklep Shopify.
 * Uruchomić w sklepie docelowym PRZED przepięciem domeny (do tego czasu nic nie zmieniają).
 * Skrypt jest idempotentny: istniejące przekierowanie aktualizuje, brakujące dodaje.
 *
 * Wymaga Shopify CLI zalogowanego do sklepu:
 *   shopify store auth --store <sklep>.myshopify.com --scopes read_online_store_navigation,write_online_store_navigation
 *
 * Użycie:
 *   node scripts/redirects.mjs --store <sklep>.myshopify.com [--dry-run]
 */
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const argv = process.argv.slice(2);
const STORE = argv[argv.indexOf('--store') + 1];
const DRY = argv.includes('--dry-run');
if (!argv.includes('--store') || !STORE || STORE.startsWith('--')) {
  console.error('Użycie: node scripts/redirects.mjs --store <sklep>.myshopify.com [--dry-run]');
  process.exit(1);
}

const here = dirname(fileURLToPath(import.meta.url));
const { redirects } = JSON.parse(readFileSync(join(here, 'content', 'redirects.json'), 'utf8'));
const tmp = mkdtempSync(join(tmpdir(), 'tetra-redirects-'));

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
    { encoding: 'utf8', shell: process.platform === 'win32', maxBuffer: 16 * 1024 * 1024 }
  );
  let json;
  try { json = JSON.parse(res.stdout.slice(res.stdout.indexOf('{\n'))); } catch {
    throw new Error(`Błąd CLI:\n${res.stdout}\n${res.stderr}`);
  }
  if (json.error) throw new Error(JSON.stringify(json.error, null, 2));
  if (json.errors?.length) throw new Error(JSON.stringify(json.errors, null, 2));
  return json.data;
}

// Istniejące przekierowania (po ścieżce)
const existing = new Map();
let after = null;
do {
  const data = gql(
    `query($after: String) { urlRedirects(first: 250, after: $after) { nodes { id path target } pageInfo { hasNextPage endCursor } } }`,
    { after }
  );
  data.urlRedirects.nodes.forEach((r) => existing.set(r.path, r));
  after = data.urlRedirects.pageInfo.hasNextPage ? data.urlRedirects.pageInfo.endCursor : null;
} while (after);

let created = 0, updated = 0, same = 0;
for (const { path, target } of redirects) {
  const found = existing.get(path);
  if (found && found.target === target) { same++; continue; }
  const label = `${found ? 'aktualizacja' : 'nowe'}  ${path} → ${target}`;
  if (DRY) { console.log(`[dry-run] ${label}`); continue; }
  const data = found
    ? gql(`mutation($id: ID!, $r: UrlRedirectInput!) { urlRedirectUpdate(id: $id, urlRedirect: $r) { userErrors { field message } } }`, { id: found.id, r: { path, target } })
    : gql(`mutation($r: UrlRedirectInput!) { urlRedirectCreate(urlRedirect: $r) { userErrors { field message } } }`, { r: { path, target } });
  const errs = (data.urlRedirectUpdate ?? data.urlRedirectCreate).userErrors;
  if (errs.length) { console.error(`BŁĄD ${path}: ${JSON.stringify(errs)}`); process.exitCode = 1; continue; }
  console.log(label);
  found ? updated++ : created++;
}
console.log(`\nGotowe: ${created} nowych, ${updated} zaktualizowanych, ${same} bez zmian (z ${redirects.length}).`);

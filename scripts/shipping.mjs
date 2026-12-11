#!/usr/bin/env node
/**
 * Strefy i stawki wysyłki w profilu ogólnym sklepu wg scripts/content/shipping.json.
 * Strefy, które obejmują kraje z pliku, są USUWANE i tworzone od nowa — dlatego bez --yes
 * skrypt tylko pokazuje, co zrobi. Uruchamiać w sklepie, w którym wysyłki jeszcze nie ustawiano ręcznie.
 *
 * Wymaga Shopify CLI zalogowanego do sklepu:
 *   shopify store auth --store <sklep>.myshopify.com --scopes read_shipping,write_shipping
 *
 * Użycie:
 *   node scripts/shipping.mjs --store <sklep>.myshopify.com          (podgląd)
 *   node scripts/shipping.mjs --store <sklep>.myshopify.com --yes    (zapis)
 */
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const argv = process.argv.slice(2);
const STORE = argv[argv.indexOf('--store') + 1];
const APPLY = argv.includes('--yes');
if (!argv.includes('--store') || !STORE || STORE.startsWith('--')) {
  console.error('Użycie: node scripts/shipping.mjs --store <sklep>.myshopify.com [--yes]');
  process.exit(1);
}

const here = dirname(fileURLToPath(import.meta.url));
const config = JSON.parse(readFileSync(join(here, 'content', 'shipping.json'), 'utf8'));
const tmp = mkdtempSync(join(tmpdir(), 'tetra-shipping-'));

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
const check = (payload, what) => {
  if (payload.userErrors.length) throw new Error(`${what}: ${JSON.stringify(payload.userErrors)}`);
};

const data = gql(`{
  deliveryProfiles(first: 10) { nodes { id name default profileLocationGroups {
    locationGroup { id }
    locationGroupZones(first: 50) { nodes { zone { id name countries { code { countryCode restOfWorld } } } } }
  } } }
}`);
const profile = data.deliveryProfiles.nodes.find((p) => p.default);
const group = profile.profileLocationGroups[0];
const wanted = new Set(config.zones.flatMap((z) => z.countries));
const toDelete = group.locationGroupZones.nodes
  .map((z) => z.zone)
  .filter((z) => z.countries.some((c) => wanted.has(c.code.countryCode)));

console.log(`Profil: ${profile.name}`);
toDelete.forEach((z) => console.log(`  usunięcie strefy: ${z.name} (${z.countries.map((c) => c.code.countryCode).join(', ')})`));
const money = (amount) => ({ amount, currencyCode: config.currency });
const zonesToCreate = config.zones.map((zone) => ({
  name: zone.name,
  countries: zone.countries.map((code) => ({ code, includeAllProvinces: true })),
  methodDefinitionsToCreate: zone.rates.flatMap((r) => {
    console.log(`  ${zone.name}: ${r.name} — ${r.price} ${config.currency}${r.freeFrom ? `, darmowa od ${r.freeFrom}` : ''}`);
    if (!r.freeFrom) return [{ name: r.name, active: true, rateDefinition: { price: money(r.price) } }];
    const below = (Number(r.freeFrom) - 0.01).toFixed(2);
    return [
      { name: r.name, active: true, rateDefinition: { price: money(r.price) },
        priceConditionsToCreate: [{ operator: 'LESS_THAN_OR_EQUAL_TO', criteria: money(below) }] },
      { name: r.name, active: true, rateDefinition: { price: money('0.00') },
        priceConditionsToCreate: [{ operator: 'GREATER_THAN_OR_EQUAL_TO', criteria: money(r.freeFrom) }] },
    ];
  }),
}));

if (!APPLY) {
  console.log('\nPodgląd — nic nie zapisano. Dodaj --yes, aby zastosować.');
  process.exit(0);
}

const M = `mutation($id: ID!, $profile: DeliveryProfileInput!) {
  deliveryProfileUpdate(id: $id, profile: $profile) { userErrors { field message } }
}`;
if (toDelete.length) {
  check(gql(M, { id: profile.id, profile: { zonesToDelete: toDelete.map((z) => z.id) } }).deliveryProfileUpdate, 'Usuwanie stref');
}
check(
  gql(M, { id: profile.id, profile: { locationGroupsToUpdate: [{ id: group.locationGroup.id, zonesToCreate }] } }).deliveryProfileUpdate,
  'Tworzenie stref'
);
console.log('\nGotowe.');

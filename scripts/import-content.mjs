#!/usr/bin/env node
/**
 * Import treści strony głównej do sklepu Shopify (jednorazowo lub ponownie — skrypt jest idempotentny).
 *
 *  1. Tworzy definicje metaobiektów `portfolio_item` i `studio_project` (jeśli ich nie ma).
 *  2. Wgrywa zdjęcia do Treści → Pliki (pomija pliki, które już są).
 *  3. Tworzy lub aktualizuje wpisy (po handle) na podstawie scripts/content/homepage.json.
 *
 * Wymaga Shopify CLI zalogowanego do sklepu:
 *   shopify store auth --store <sklep>.myshopify.com --scopes read_files,write_files,read_metaobject_definitions,write_metaobject_definitions,read_metaobjects,write_metaobjects
 *
 * Użycie:
 *   node scripts/import-content.mjs --store <sklep>.myshopify.com --images <katalog ze zdjęciami> [--extra plik1,plik2] [--dry-run]
 */
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync, existsSync } from 'node:fs';
import { join, basename, extname, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => {
    if (a.startsWith('--')) acc.push([a.slice(2), all[i + 1] && !all[i + 1].startsWith('--') ? all[i + 1] : true]);
    return acc;
  }, [])
);
const STORE = args.store;
const IMAGES = args.images;
const DRY = Boolean(args['dry-run']);
if (!STORE || !IMAGES) {
  console.error('Użycie: node scripts/import-content.mjs --store <sklep>.myshopify.com --images <katalog> [--extra a.jpg,b.webp] [--dry-run]');
  process.exit(1);
}

const here = dirname(fileURLToPath(import.meta.url));
const content = JSON.parse(readFileSync(join(here, 'content', 'homepage.json'), 'utf8'));
const tmp = mkdtempSync(join(tmpdir(), 'tetra-import-'));

// ── GraphQL przez Shopify CLI (autoryzacja z `shopify store auth`) ──────────
let n = 0;
function gql(query, variables = {}) {
  const q = join(tmp, `q${++n}.graphql`);
  const v = join(tmp, `v${n}.json`);
  writeFileSync(q, query);
  writeFileSync(v, JSON.stringify(variables));
  const isMutation = /^\s*mutation/.test(query);
  if (DRY && isMutation) return null;
  const res = spawnSync(
    'shopify',
    ['store', 'execute', '--store', STORE, '--query-file', q, '--variable-file', v, '--json', ...(isMutation ? ['--allow-mutations'] : [])],
    { encoding: 'utf8', shell: process.platform === 'win32', maxBuffer: 32 * 1024 * 1024 }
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

function userErrors(payload, what) {
  const errs = payload?.userErrors ?? [];
  if (errs.length) throw new Error(`${what}: ${JSON.stringify(errs)}`);
}

// ── 1. Definicje metaobiektów ────────────────────────────────────────────────
const IMAGE_VALIDATION = [{ name: 'file_type_options', value: JSON.stringify(['Image']) }];
const DEFINITIONS = [
  {
    type: 'portfolio_item',
    name: 'Portfolio — praca',
    description: 'Prace wyświetlane w sekcji Portfolio na stronie głównej.',
    displayNameKey: 'title',
    fieldDefinitions: [
      { key: 'title', name: 'Tytuł', type: 'single_line_text_field', required: true },
      { key: 'description', name: 'Opis (rodzaj · materiały)', type: 'single_line_text_field' },
      { key: 'image', name: 'Zdjęcie (najlepiej 4:5, np. 1080 × 1350)', type: 'file_reference', validations: IMAGE_VALIDATION },
      {
        key: 'category', name: 'Kategoria (filtr)', type: 'single_line_text_field',
        validations: [{ name: 'choices', value: JSON.stringify(['Pierścionki', 'Naszyjniki', 'Obiekty']) }],
      },
      { key: 'badge', name: 'Etykieta (np. Award ★, Muzeum)', type: 'single_line_text_field' },
      { key: 'position', name: 'Kolejność (mniejsza liczba = wyżej)', type: 'number_integer' },
    ],
  },
  {
    type: 'studio_project',
    name: 'Studio — projekt',
    description: 'Projekty wyświetlane w sekcji Studio Projektowe na stronie głównej.',
    displayNameKey: 'title',
    fieldDefinitions: [
      { key: 'title', name: 'Tytuł', type: 'single_line_text_field', required: true },
      { key: 'materials', name: 'Rodzaj · materiały', type: 'single_line_text_field' },
      { key: 'note', name: 'Dopisek (np. produkcja limitowana)', type: 'single_line_text_field' },
      { key: 'image', name: 'Zdjęcie (najlepiej 4:5)', type: 'file_reference', validations: IMAGE_VALIDATION },
      { key: 'position', name: 'Kolejność (mniejsza liczba = wyżej)', type: 'number_integer' },
    ],
  },
];

for (const def of DEFINITIONS) {
  const existing = gql(`query($type: String!) { metaobjectDefinitionByType(type: $type) { id } }`, { type: def.type });
  if (existing.metaobjectDefinitionByType) {
    console.log(`✓ definicja ${def.type} już istnieje`);
    continue;
  }
  const data = gql(
    `mutation($definition: MetaobjectDefinitionCreateInput!) {
      metaobjectDefinitionCreate(definition: $definition) { metaobjectDefinition { id type } userErrors { field message code } }
    }`,
    {
      definition: {
        ...def,
        access: { storefront: 'PUBLIC_READ' },
        capabilities: { publishable: { enabled: true }, translatable: { enabled: true } },
      },
    }
  );
  if (data) userErrors(data.metaobjectDefinitionCreate, `definicja ${def.type}`);
  console.log(`+ utworzono definicję ${def.type}`);
}

// ── 2. Zdjęcia → Treści → Pliki ─────────────────────────────────────────────
const MIME = { '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png' };
const fileIds = {};

// Mapa istniejących plików: nazwa pliku z adresu CDN → id
const existingFiles = new Map();
let after = null;
do {
  const page = gql(
    `query($after: String) { files(first: 250, after: $after) {
      nodes { id ... on MediaImage { image { url } } } pageInfo { hasNextPage endCursor } } }`,
    { after }
  );
  for (const f of page.files.nodes) {
    const name = f.image?.url ? decodeURIComponent(new URL(f.image.url).pathname.split('/').pop()) : null;
    if (name) existingFiles.set(name, f.id);
  }
  after = page.files.pageInfo.hasNextPage ? page.files.pageInfo.endCursor : null;
} while (after);

async function ensureFile(path, alt) {
  const filename = basename(path);
  if (existingFiles.has(filename)) return existingFiles.get(filename);
  if (DRY) return `DRY:${filename}`;

  const staged = gql(
    `mutation($input: [StagedUploadInput!]!) {
      stagedUploadsCreate(input: $input) { stagedTargets { url resourceUrl parameters { name value } } userErrors { field message } }
    }`,
    { input: [{ filename, mimeType: MIME[extname(filename).toLowerCase()], resource: 'IMAGE', httpMethod: 'POST' }] }
  );
  userErrors(staged.stagedUploadsCreate, `upload ${filename}`);
  const target = staged.stagedUploadsCreate.stagedTargets[0];
  const form = new FormData();
  target.parameters.forEach((p) => form.append(p.name, p.value));
  form.append('file', new Blob([readFileSync(path)], { type: MIME[extname(filename).toLowerCase()] }), filename);
  const up = await fetch(target.url, { method: 'POST', body: form });
  if (!up.ok) throw new Error(`Upload ${filename}: HTTP ${up.status} ${await up.text()}`);

  const created = gql(
    `mutation($files: [FileCreateInput!]!) { fileCreate(files: $files) { files { id } userErrors { field message } } }`,
    { files: [{ originalSource: target.resourceUrl, contentType: 'IMAGE', alt: alt ?? '' }] }
  );
  userErrors(created.fileCreate, `fileCreate ${filename}`);
  return created.fileCreate.files[0].id;
}

const wanted = [
  ...content.portfolio_item.map((x) => [x.image, x.alt]),
  ...content.studio_project.map((x) => [x.image, x.alt]),
];
const extra = typeof args.extra === 'string' ? args.extra.split(',').filter(Boolean) : [];

for (const [image, alt] of wanted) {
  const path = join(IMAGES, image);
  if (!existsSync(path)) throw new Error(`Brak pliku ${path}`);
  fileIds[image] = await ensureFile(path, alt);
  console.log(`✓ plik ${image}`);
}
for (const path of extra) {
  await ensureFile(path, '');
  console.log(`✓ plik dodatkowy ${basename(path)}`);
}

// ── 3. Wpisy metaobiektów ───────────────────────────────────────────────────
function upsert(type, handle, fields) {
  const data = gql(
    `mutation($handle: MetaobjectHandleInput!, $metaobject: MetaobjectUpsertInput!) {
      metaobjectUpsert(handle: $handle, metaobject: $metaobject) { metaobject { id handle } userErrors { field message code } }
    }`,
    {
      handle: { type, handle },
      metaobject: {
        fields: Object.entries(fields).filter(([, v]) => v !== '' && v != null).map(([key, value]) => ({ key, value: String(value) })),
        capabilities: { publishable: { status: 'ACTIVE' } },
      },
    }
  );
  if (data) userErrors(data.metaobjectUpsert, `${type}/${handle}`);
  console.log(`✓ ${type}/${handle}`);
}

for (const x of content.portfolio_item) {
  upsert('portfolio_item', x.handle, {
    title: x.title, description: x.description, category: x.category, badge: x.badge,
    position: x.position, image: fileIds[x.image],
  });
}
for (const x of content.studio_project) {
  upsert('studio_project', x.handle, {
    title: x.title, materials: x.materials, note: x.note, position: x.position, image: fileIds[x.image],
  });
}

console.log(DRY ? '\nTryb próbny — nic nie zostało zmienione.' : '\nGotowe.');

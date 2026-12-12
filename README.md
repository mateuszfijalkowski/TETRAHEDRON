# TETRAHEDRON — motyw sklepu Shopify

Autorski motyw Shopify (Online Store 2.0) dla pracowni projektowej TETRAHEDRON: biżuteria i obiekty autorskie, portfolio, usługi projektowe. Zastępuje wcześniejszą stronę w Astro (gałąź `main`, tag `astro-v1`). Zbudowany na bazie Shopify Skeleton Theme, bez frameworków CSS ani JS.

> **Status:** sklep działa w trybie zamkniętym (strona z hasłem) i jest testowany przed otwarciem. Produkty w sklepie są testowe.

## Technologie

- **Liquid**: sekcje i bloki OS 2.0, szablony JSON.
- **CSS** bez preprocesora: wspólne style w `assets/critical.css`, style każdej sekcji w jej `{% stylesheet %}`.
- **JavaScript** bez bibliotek: `assets/theme.js`.
- **Shopify Ajax Cart API** i **Section Rendering API**: koszyk działa bez przeładowania strony.
- **InPost Geowidget**: wybór paczkomatu w koszyku. Token ustawia się w panelu motywu i nie trafia do repozytorium.
- **Shopify Markets / Translate & Adapt**: polski (domyślny) i angielski (`/en`).
- Fonty DM Sans i DM Serif Display, hostowane w motywie. Licencje OFL są w `FONTS-LICENSE-*.txt`.

## Funkcje

- **Strona główna:**
  - hero z animowanym podpisem;
  - portfolio i projekty studia z metaobiektów;
  - kafelki, pasek sklepu i sekcja „O mnie”.
- **Kolekcja:**
  - filtry Shopify (Search & Discovery), sortowanie i paginacja;
  - numerowane karty produktów.
- **Karta produktu:**
  - galeria z przewijaniem i podglądem pełnoekranowym;
  - warianty z oznaczeniem wyprzedanych;
  - ilość;
  - „Zobacz także”.
- **Koszyk:**
  - panel boczny i strona `/cart`;
  - krok „Dostawa”: Paczkomat InPost, kurier w Polsce lub kurier w UE;
  - pasek darmowej dostawy.
- **Pozostałe strony:**
  - strony informacyjne ze spisem treści;
  - wyszukiwarka i strona 404;
  - strona z hasłem z zapisem do newslettera.
- **Wersje językowe:** PL/EN. Wszystkie teksty interfejsu są w `locales/`.

## Struktura

```
assets/      CSS, JS, fonty, ikony
blocks/      bloki motywu
config/      settings_schema.json (definicje ustawień), settings_data.json (wartości — nie wypychać, patrz „Wdrażanie”)
layout/      theme.liquid, password.liquid
locales/     pl.default.json, en.json, *.schema.json (teksty panelu)
sections/    sekcje, każda z własnym CSS i schematem
snippets/    karta produktu, pozycja koszyka, meta tagi, ikony…
templates/   szablony JSON
scripts/     skrypty Node do konfiguracji sklepu (nie są częścią motywu, .shopifyignore)
docs/        dokumentacja projektu (nie jest częścią motywu)
tests/e2e/   testy Playwright
```

## Wymagania

- [Shopify CLI](https://shopify.dev/docs/api/shopify-cli) 3.x i dostęp do sklepu (konto pracownika lub współpracownika).
- Node.js 20+, potrzebny tylko do skryptów i testów. Sam motyw nie wymaga Node.

## Uruchamianie lokalne

```bash
git clone <adres repozytorium>
cd <katalog>
shopify theme dev --store <sklep>.myshopify.com    # podgląd na żywo z lokalnych plików (tymczasowy motyw deweloperski)
shopify theme check --fail-level error             # lint Liquid/JSON — musi przejść bez błędów
```

## Wdrażanie

- `config/settings_data.json` jest w `.shopifyignore`. Wartości ustawień (m.in. token InPost, treści sekcji) są przechowywane w sklepie, a pełny push nadpisałby je wersją z repozytorium.
- Zmiany wgrywa się w trzech krokach:
  1. Wgraj pliki na nieopublikowany motyw testowy:
     `shopify theme push --theme <ID testowego> --only <pliki>`
  2. Sprawdź podgląd pod adresem `?preview_theme_id=<ID>`.
  3. Wgraj te same pliki na motyw opublikowany.
- Kod trafia do `shopify-theme` przez pull request z gałęzi `shopify-theme-dev`. Gałąź `main` to archiwalna wersja Astro.

## Konfiguracja w panelu Shopify

| Gdzie | Co |
|---|---|
| Motyw → Ustawienia motywu → Koszyk | próg darmowej dostawy (zł) |
| Motyw → Ustawienia motywu → Dostawa — Paczkomaty InPost | token Geowidget (z panelu InPost) |
| Treść → Metaobiekty | `portfolio_item`, `studio_project` (strona główna) |
| Nawigacja | menu główne, menu stopki, menu stron informacyjnych |
| Ustawienia → Zasady | regulamin, zwroty, wysyłka, prywatność — wymagane przed otwarciem sklepu |

## Skrypty (`scripts/`)

Skrypty używają sesji Shopify CLI (`shopify store auth …`). W repozytorium nie ma kluczy ani tokenów. Sposób użycia opisuje nagłówek każdego pliku.

| Skrypt | Do czego | Próba bez zmian |
|---|---|---|
| `import-content.mjs` | metaobiekty portfolio i projektów studia oraz zdjęcia z `scripts/content/` | `--dry-run` |
| `translations.mjs` | tłumaczenia EN treści sklepu ze słownika `scripts/content/translations-en.json` | `--dry-run` |
| `redirects.mjs` | przekierowania adresów starej strony (przed przepięciem domeny) | `--dry-run` |
| `shipping.mjs` | strefy i stawki wysyłki z `scripts/content/shipping.json`. **Usuwa i tworzy strefy od nowa.** | domyślnie (zmienia dopiero z `--yes`) |

## Testy

```bash
npm install                      # @playwright/test — tylko do testów
npx playwright install chromium
STORE_URL=https://<sklep>.myshopify.com STORE_PASSWORD=<hasło witryny> npm run test:e2e
# opcjonalnie PREVIEW_THEME_ID=<ID> — testy na nieopublikowanym motywie testowym
```

- Testy przechodzą przez 10 scenariuszy:
  1. strona główna;
  2. katalog;
  3. produkt;
  4. warianty;
  5. dodanie do koszyka;
  6. zmiana ilości;
  7. usunięcie;
  8. przejście do kasy;
  9. obsługa błędów;
  10. menu mobilne.
- Osobno sprawdzają brak poziomego przewijania na szerokościach od 320 do 1920 px.
- Testy nie wpisują żadnych danych i nie składają zamówień. Test kasy kończy się po załadowaniu strony Shopify Checkout.
- Hasło sklepu podaje się wyłącznie w zmiennej środowiskowej.

## Licencja

© Mateusz Fijałkowski. Wszelkie prawa zastrzeżone.

Kod jest publiczny jako portfolio: można go przeglądać, ale nie wolno go kopiować ani wykorzystywać bez zgody autora. Projekt graficzny, zdjęcia, teksty i logo TETRAHEDRON należą do Sławomira Fijałkowskiego.

Wyjątki:
- części pochodzące z Shopify Skeleton Theme podlegają warunkom z pliku [`LICENSE.md`](LICENSE.md);
- fonty DM Sans i DM Serif Display mają licencje OFL (`FONTS-LICENSE-*.txt`).

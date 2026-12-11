# Wygląd kasy Shopify — karta ustawień

Kasy Shopify nie da się zastąpić własną (regulamin Shopify, stany magazynowe, płatności),
ale można ją dopasować wyglądem do sklepu. Na planach innych niż Plus robi się to
**w edytorze kasy** — interfejs API brandingu kasy działa tylko na Plus i w sklepach deweloperskich
(sprawdzone 2026-12-11).

**Gdzie:** panel Shopify → Ustawienia → Kasa → **Dostosuj** → ikona pędzla (Ustawienia marki).
Wykonać w sklepie docelowym, po wybraniu planu. Przed zapisaniem sprawdzić podgląd na telefonie.

## Logo
| Ustawienie | Wartość |
|---|---|
| Logo | `docs/kasa-logo.png` (logotyp TETRAHEDRON, #141414, przezroczyste tło; źródło `docs/kasa-logo.svg`) — wgrać do Treści → Pliki, potem wybrać w edytorze |
| Szerokość logo | 220 px |
| Położenie | Do lewej |
| Ikona karty przeglądarki | na planie Basic kasa nie ma tego ustawienia (edytor go nie pokazuje, API wyglądu kasy tylko na Plus) — kasa jest bez ikony; favicon motywu: `tetrahedron-favicon.png` w Treści → Pliki |

## Kolory
| Ustawienie | Wartość | Skąd w motywie |
|---|---|---|
| Tło głównej części | `#F8F7F5` | `--bg` |
| Tło podsumowania zamówienia | `#FFFFFF` (biały z palety) | osobne ustawienie: lewy panel → sekcja „Podsumowanie zamówienia” → Tło |
| Akcenty (linki, zaznaczenia) | `#141414` | `--ink` |
| Przyciski | `#141414`, tekst `#F8F7F5` | `.button` |
| Błędy | `#C0392B` | `--error` |

## Typografia
| Ustawienie | Wartość |
|---|---|
| Nagłówki | **DM Serif Display** (z biblioteki czcionek Shopify) |
| Tekst | **DM Sans** |
| Rozmiar tekstu | Domyślny |

Jeśli którejś czcionki nie ma w bibliotece edytora, wybrać najbliższą szeryfową (nagłówki)
i bezszeryfową geometryczną (tekst), np. Playfair Display / Inter.

## Kształty
Edytor poza planem Plus nie ma ustawienia narożników — pola i przyciski kasy zostają lekko
zaokrąglone (sprawdzone 2026-12-11 w sklepie deweloperskim).

## Zastosowane w sklepie deweloperskim (2026-12-11)
Logo `docs/kasa-logo.png` (PNG 1200 px — edytor wybiera obraz z Plików sklepu), szerokość 220 px,
do lewej; paleta: #141414, #F8F7F5, biały; tło części głównej i nagłówka #F8F7F5; akcent
i przyciski #141414; nagłówki DM Serif Display, tekst DM Sans — obie czcionki są w bibliotece edytora.

## Zastosowane w sklepie docelowym (2026-12-11)
Te same ustawienia co w sklepie deweloperskim (logo wgrane do Plików jako `kasa-logo`). Różnica:
w „Akcjach zamówienia” przełączniki „Zwróć” i „Anuluj” są wyłączone — włączyć po ustaleniu
zasad zwrotów z klientem.

## Po zmianie języka domyślnego na polski
Teksty kasy (przyciski, komunikaty) Shopify tłumaczy sam. Sprawdzić: Ustawienia → Języki →
polski jako domyślny, angielski opublikowany (przełącznik na stronie).

## Strona podziękowania i status zamówienia
Na planie Basic można tam dodać własne bloki (np. podziękowanie od pracowni, link do Instagrama)
przez aplikacje z rozszerzeniami kasy. Zostawione na etap modernizacji.

## Język sklepu i kasy
Ustawienia → Języki → „Dodaj język” → Polski (instaluje darmową aplikację Shopify Translate & Adapt) →
„Opublikuj” → menu „…” przy Polskim → „Ustaw jako domyślny dla domeny”. Wtedy sklep i kasa są po polsku
pod adresem głównym, a angielski działa pod `/en`. W sklepie deweloperskim zrobione 2026-12-11
(sprawdzone: `/` ma `lang="pl"`, `/en` ma `lang="en"`).

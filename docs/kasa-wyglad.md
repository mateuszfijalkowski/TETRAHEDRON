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
| Logo | `docs/kasa-logo.svg` (logotyp TETRAHEDRON, kolor #141414) — jeśli edytor nie przyjmie SVG, wyeksportować do PNG 1200 px szerokości z przezroczystym tłem |
| Rozmiar logo | Mały / średni (logotyp jest szeroki i niski) |
| Położenie | Do lewej |
| Ikona karty przeglądarki | ten sam favicon co w motywie |

## Kolory
| Ustawienie | Wartość | Skąd w motywie |
|---|---|---|
| Tło głównej części | `#F8F7F5` | `--bg` |
| Tło podsumowania zamówienia | `#EFEDE9` | odcień tła, jak karty produktów |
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
| Ustawienie | Wartość |
|---|---|
| Zaokrąglenie narożników | Brak / najmniejsze (motyw ma ostre narożniki) |
| Styl pól formularza | Z obramowaniem, bez cienia |

## Po zmianie języka domyślnego na polski
Teksty kasy (przyciski, komunikaty) Shopify tłumaczy sam. Sprawdzić: Ustawienia → Języki →
polski jako domyślny, angielski opublikowany (przełącznik na stronie).

## Strona podziękowania i status zamówienia
Na planie Basic można tam dodać własne bloki (np. podziękowanie od pracowni, link do Instagrama)
przez aplikacje z rozszerzeniami kasy. Zostawione na etap modernizacji.

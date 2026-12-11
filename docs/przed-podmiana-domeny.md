# Lista kroków przed podmianą domeny tetrahedron.pl

Obecna strona (stary serwer) działa bez zmian do dnia podmiany. Nowa strona i sklep powstają
równolegle; przełączenie domeny robi obsługa hostingu. Przed tym dniem, w sklepie docelowym:

- [ ] Motyw z gałęzi `shopify-theme` wgrany i opublikowany.
- [ ] Treści strony głównej: `node scripts/import-content.mjs --store <sklep> --images <katalog>`.
- [ ] Przekierowania starych adresów: `node scripts/redirects.mjs --store <sklep>`
      (portfolio, studio, kontakt, publikacje → strona główna; publikacji nie przenosimy — decyzja klienta).
- [ ] Język domyślny: polski; angielski opublikowany.
- [ ] Wygląd kasy wg `docs/kasa-wyglad.md`.
- [ ] Regulamin, zwroty (14 dni), prywatność, dostawa, kontakt — szkice w `docs/prawne/`, uzupełnione
      danymi firmy i sprawdzone; wklejone w Ustawienia → Zasady.
- [ ] Płatności: Shopify Payments (karty, BLIK, Przelewy24, Apple/Google Pay) [+ PayPal].
- [ ] Wysyłka: `node scripts/shipping.mjs --store <sklep>` (podgląd), potem z `--yes`; kwoty z klientem.
      Odbiór osobisty włączany tylko na czas targów.
- [ ] Paczkomaty: token Geowidget z konta InPost klienta (dla domeny tetrahedron.pl) wpisany w
      ustawieniach motywu → Dostawa — Paczkomaty InPost.
- [ ] Targi: aplikacja Shopify POS na telefonie klienta + rodzaj płatności „Terminal Revolut”.
- [ ] Produkty testowe (tag `test`) usunięte, prawdziwe produkty i zdjęcia od klienta dodane.
- [ ] Domena tetrahedron.pl podłączona w Shopify (Ustawienia → Domeny) — rekordy DNS przekazane
      obsłudze hostingu; skrzynki e-mail domeny bez zmian (MX zostają).
- [ ] Porządki: Shopify (stary/zbędny sklep), Cloudflare (projekt Astro), GitHub (gałęzie robocze).

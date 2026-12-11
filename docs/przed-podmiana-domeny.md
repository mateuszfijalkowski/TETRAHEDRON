# Lista kroków przed podmianą domeny tetrahedron.pl

Obecna strona (stary serwer) działa bez zmian do dnia podmiany. Nowa strona i sklep powstają
równolegle; przełączenie domeny robi obsługa hostingu. Przed tym dniem, w sklepie docelowym:

- [ ] Motyw z gałęzi `shopify-theme` wgrany i opublikowany.
- [ ] Treści strony głównej: `node scripts/import-content.mjs --store <sklep> --images <katalog>`.
- [ ] Przekierowania starych adresów: `node scripts/redirects.mjs --store <sklep>`
      (portfolio, studio, kontakt, publikacje → strona główna; publikacji nie przenosimy — decyzja klienta).
- [ ] Język domyślny: polski; angielski opublikowany.
- [ ] Wygląd kasy wg `docs/kasa-wyglad.md`.
- [ ] Regulamin, zwroty (14 dni), prywatność, dostawa — z danymi firmy (nazwa, NIP, adres).
- [ ] Płatności: Polska i zagranica. Dostawy: InPost Paczkomaty, kurier, wysyłka zagraniczna;
      odbiór osobisty tylko na czas targów.
- [ ] Produkty testowe (tag `test`) usunięte, prawdziwe produkty i zdjęcia od klienta dodane.
- [ ] Domena tetrahedron.pl podłączona w Shopify (Ustawienia → Domeny) — rekordy DNS przekazane
      obsłudze hostingu; skrzynki e-mail domeny bez zmian (MX zostają).
- [ ] Porządki: Shopify (stary/zbędny sklep), Cloudflare (projekt Astro), GitHub (gałęzie robocze).

# Lista kroków przed podmianą domeny tetrahedron.pl

Obecna strona (stary serwer) działa bez zmian do dnia podmiany. Nowa strona i sklep powstają
równolegle; przełączenie domeny robi obsługa hostingu. Przed tym dniem, w sklepie docelowym:

**Sklep docelowy:** TETRAHEDRON SHOP — `tetrahedron-shop.myshopify.com`, plan Basic opłacany przez klienta,
w trybie hasła do dnia podmiany. W poleceniach CLI (`shopify store auth`, `--store` skryptów) podawać
**stałą domenę `jpdrzs-a0.myshopify.com`** — inaczej logowanie kończy się błędem „OAuth callback store
does not match”. Sklep `tetrahedron-dev` był darmowym sklepem deweloperskim (nie da się go przekazać
ani uruchomić publicznie) — cała zawartość została z niego przeniesiona 2026-12-11.

Stan na 2026-12-11: [x] = zrobione w sklepie docelowym.

- [ ] Motyw z gałęzi `shopify-theme` wgrany i opublikowany. *(wgrany jako „TETRAHEDRON”, nieopublikowany;
      strona hasła już korzysta z niego. Publikacja po akceptacji klienta.)*
- [x] Treści strony głównej: `node scripts/import-content.mjs --store <sklep> --images <katalog>`.
- [x] Przekierowania starych adresów: `node scripts/redirects.mjs --store <sklep>`
      (portfolio, studio, kontakt, publikacje → strona główna; publikacji nie przenosimy — decyzja klienta).
- [x] Język domyślny: polski; angielski opublikowany.
- [x] Treści po angielsku: `node scripts/translations.mjs --store <sklep> [--dry-run]` — zapisuje
      tłumaczenia ze słownika `scripts/content/translations-en.json` (produkty, portfolio, strona główna,
      strony, dostawy). Na końcu wypisuje polskie teksty bez tłumaczenia — dopisać je do słownika
      i uruchomić ponownie. Klient może też tłumaczyć sam: aplikacja Shopify Translate & Adapt.
      Napisy motywu (przyciski, etykiety) są w `locales/`. Nazwy dostaw w kasie EN: „InPost parcel locker”,
      „Courier”, „Courier — European Union” — przepływ „SPRAWDŹ DOSTAWĘ” zamienia je na polskie.
- [x] Wygląd kasy wg `docs/kasa-wyglad.md`. *(Akcje zamówienia „Zwróć” i „Anuluj” wyłączone —
      do decyzji razem z regulaminem zwrotów.)*
- [ ] Regulamin, zwroty (14 dni), prywatność, dostawa, kontakt — uzupełnione danymi firmy, sprawdzone
      i wklejone w Ustawienia → Zasady (treści prawne są prowadzone poza repozytorium).
- [ ] Płatności: Shopify Payments (karty, BLIK, Przelewy24, Apple/Google Pay) [+ PayPal].
- [x] Wysyłka: `node scripts/shipping.mjs --store <sklep>` (podgląd), potem z `--yes`; kwoty z klientem.
      *(stawki jak w sklepie testowym; poprzednie strefy klienta zastąpione)*
      Odbiór osobisty włączany tylko na czas targów.
- [x] Paczkomaty: token Geowidget z konta InPost klienta wpisany w ustawieniach motywu → Dostawa —
      Paczkomaty InPost. *(Nowy token wydany dla tetrahedron.pl, www, tetrahedron-shop.myshopify.com,
      jpdrzs-a0.myshopify.com i tetrahedron-dev.myshopify.com — mapa działa przed i po podmianie.)*
- [x] Wybór dostawy przed kasą: krok „Dostawa” na stronie koszyka (paczkomat / kurier / kurier UE);
      kasa dostępna dopiero po wyborze, a przy paczkomacie — po wskazaniu punktu. Punkt widać w kasie
      pod produktem i w zamówieniu („Dodatkowe szczegóły”). Nazwy stawek w Ustawienia → Wysyłka i dostawa
      muszą zostać: „Paczkomat InPost”, „Kurier”, „Kurier — Unia Europejska”.
- [x] Shopify Flow: alarm „SPRAWDŹ DOSTAWĘ”, gdy dostawa z koszyka nie zgadza się z dostawą z kasy
      (np. szybkie płatności Apple Pay / Google Pay, w których klient wybiera dostawę w okienku portfela).
      *(Przepływ „SPRAWDŹ DOSTAWĘ (koszyk vs kasa)”, włączony 11.12.2026: Utworzono zamówienie → Uruchom kod
      → jeśli problem: tag „SPRAWDŹ DOSTAWĘ” + e-mail na office@tetrahedron.pl z powodem. Alarm, gdy w kasie
      jest Paczkomat InPost bez punktu albo atrybut „Dostawa” ≠ nazwa dostawy z kasy. Odbiór osobisty — bez alarmu.
      Kod czyta atrybuty „Dostawa” i „Paczkomat InPost” — nie zmieniać ich nazw w motywie bez zmiany przepływu.
      Od 11.12.2026 kod zamienia angielskie nazwy dostaw z kasy EN na polskie przed porównaniem.)*
- [ ] Targi: aplikacja Shopify POS na telefonie klienta + rodzaj płatności „Terminal Revolut”.
- [ ] Produkty testowe (tag `test`) usunięte, prawdziwe produkty i zdjęcia od klienta dodane.
- [ ] Domena tetrahedron.pl podłączona w Shopify (Ustawienia → Domeny) — rekordy DNS przekazane
      obsłudze hostingu; skrzynki e-mail domeny bez zmian (MX zostają).
- [x] Search & Discovery: filtr „Rodzaj” (typ produktu), kolejność Pierścionki → Naszyjniki → Obiekty.
- [ ] Porządki: Shopify (stary/zbędny sklep), Cloudflare (projekt Astro), GitHub (gałęzie robocze).

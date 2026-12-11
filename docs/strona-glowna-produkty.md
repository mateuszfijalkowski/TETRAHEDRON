# Produkty w sekcji sklepu na stronie głównej

Sekcja „Sklep” na stronie głównej (`sections/shop-strip.liquid`, gablota: duże zdjęcie + lista z miniaturami)
pokazuje produkty, które klient sam oznacza w panelu Shopify. Nie trzeba do tego edytora motywu.

## Jak to działa (dla klienta)

Produkty → wybrany produkt → na dole strony pole **„Pokaż na stronie głównej”** → *Tak* → Zapisz.
Produkt pojawi się w sekcji sklepu na stronie głównej (najnowsze na początku, domyślnie do 6 sztuk).
Odznaczenie usuwa go z sekcji. Wszystkie produkty i tak są widoczne w sklepie.

## Konfiguracja w sklepie (poza repozytorium)

Pole i kolekcja istnieją w panelu sklepu, nie w kodzie motywu. Przy nowym sklepie trzeba je odtworzyć:

1. **Definicja metapola produktu**
   - Nazwa: `Pokaż na stronie głównej`
   - Namespace i klucz: `custom.na_stronie_glownej`
   - Typ: Prawda lub fałsz (`boolean`)
   - Przypięte; włączona opcja „Kolekcje automatyczne” (smart collection condition)
2. **Kolekcja automatyczna „Strona główna”**
   - Handle: `strona-glowna` (motyw szuka kolekcji po tym handle)
   - Warunek: metapole *Pokaż na stronie głównej* jest równe *Prawda*
   - Sortowanie: od najnowszych
   - Opublikowana w kanale Sklep online

## Kolejność źródeł w motywie

1. Kolekcja wybrana ręcznie w ustawieniach sekcji (opcjonalnie, nadpisuje resztę).
2. Kolekcja `strona-glowna`, jeśli ma produkty.
3. Najnowsze produkty sklepu (`collections.all`) — sekcja nigdy nie jest pusta.

Liczbę produktów (3–8) ustawia się w ustawieniach sekcji.

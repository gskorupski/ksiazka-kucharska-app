# Etap 2 – wygląd „Zeszyt babci” (projekt)

> Status: **zaakceptowany 7 grudnia 2026** (razem z odhaczaniem składników, stałym numerem w rozdziale i drukiem w stylu zeszytu). Plan: `docs/superpowers/plans/2026-12-07-etap-2-wyglad.md`.

## Cel

Aplikacja ma wyglądać jak **rodzinny zeszyt z przepisami** – ciepło i sentymentalnie, bo to prezent dla rodziców –
a przy tym pozostać **prosta i czytelna dla całej rodziny**, także starszych osób, na telefonie.

Wybrany wariant: **C „Zeszyt babci”** (makieta z 7 grudnia 2026).

## Zasady wizualne

| Element | Ustalenie |
|---|---|
| Tło | Kremowy papier `#FCFAF4` w delikatne linie (błękit `#93B6EC`, ok. 28% krycia, co 32 px) z pionowym marginesem w kolorze szafranu |
| Kolory | Bez zmian: lawenda `#7A72DC` → błękit `#93B6EC` → piasek `#D9CBB0` → szafran `#F3C677`; tekst i przyciski: granat `#3E4A8F`; dopiski ręczne: brąz `#8A6A2C` |
| Tytuły | **Libre Bodoni** (szeryfowa, z kursywą do drugiej części nazwy: „Barszcz czerwony *babci Celinki*”) |
| Tekst i interfejs | **Public Sans** – składniki, kroki, przyciski, formularze |
| Dopiski ręczne | **Caveat** – tylko krótkie akcenty: „od babci Celinki”, „~ zawsze na Wigilię ~”, podpis pod zdjęciem |
| Ikony | **Lucide** (licencja ISC) zamiast emoji |
| Rozdziały | Kolorowe zakładki u góry listy (każda kategoria ma kolor z gradientu); etykieta **ZUPY · 03** w gradiencie przy przepisie |

### Czytelność ponad klimat

- Pismo ręczne (Caveat) **nigdy** w składnikach, krokach ani przyciskach.
- Tekst główny min. 16 px, kontrast min. 4,5:1, elementy do stukania min. 44×44 px.
- Linie papieru tylko w tle – pod polami formularza i tekstem przepisu tło jest gładkie.
- Lekkie przekrzywienie „karteczek” i polaroidu tylko na liście i przy zdjęciu, nigdy w tekście.

## Ekrany

1. **Logowanie** – okładka zeszytu: „*przepisy Skorupskich*” (Caveat) i „Rodzinna książka *kucharska*” (Bodoni).
2. **Lista** – przepisy jak wklejone karteczki z kolorową taśmą: nazwa (Bodoni), „od kogo” (Caveat), status.
   Zakładki kategorii u góry, wyszukiwarka, przycisk „Dodaj przepis” z ikoną aparatu.
3. **Przepis** – etykieta ZUPY · 03, tytuł, dopisek z historią, zdjęcie potrawy jako polaroid (podpis: „od kogo”),
   Składniki z **odhaczaniem** przy gotowaniu (propozycja z wariantu B), Przygotowanie, zdjęcie oryginalnej kartki.
4. **Kreator dodawania** – te same 4 kroki co dziś, w nowym stylu; podgląd przepisu na końcu w wyglądzie zeszytu.
5. **Menu** – arkusz, folder na Dysku, odśwież, wyloguj (bez zmian funkcji).

## Numer przepisu w rozdziale (ZUPY · 03)

Numer musi być **stały** – po wydrukowaniu kartki nie może się zmienić.
- Nowe pole w arkuszu `position` (dopisane jako ostatnia kolumna, istniejące dane bez zmian).
- Nadawany automatycznie przy zapisie: kolejny wolny numer w danej kategorii.
- Zmiana kategorii nadaje nowy numer w nowej kategorii.

## Kartka przepisu jako wspólny element

Widok przepisu powstaje jako osobny komponent (`RecipeSheet`) z dwiema odmianami: **ekran** (telefon) i
**druk** (A5, etap 3). Dzięki temu etap 3 doda tylko układ strony do druku, a nie nowy wygląd.

## Konsekwencja dla druku (etap 3)

Segregator będzie w tym samym stylu „zeszytu”: kremowy papier z liniami, tytuły Bodoni, dopiski Caveat,
zakładka rozdziału w gradiencie przy krawędzi, polaroid na odwrocie kartki. To **zastępuje** wcześniejszy układ
„jak książka wzorcowa” w `docs/PLAN.md` – po akceptacji zaktualizuję plan.

## Poza zakresem etapu 2

Druk i PDF (etap 3), tryb gotowania z wygaszaniem ekranu (etap 4), zmiany w zapisie danych poza polem `position`.

## Jak sprawdzimy, że gotowe

- Zrzuty ekranów (telefon) zgodne z makietą C; przegląd z listą kontrolną UI UX Pro Max (dostępność, dotyk, kontrast,
  „ogranicz animacje”, marginesy iPhone'a).
- Test całej ścieżki w trybie demo jak w etapie 1; build przechodzi.

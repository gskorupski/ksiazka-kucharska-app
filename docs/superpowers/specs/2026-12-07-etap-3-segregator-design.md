# Etap 3 – segregator A5 do druku w domu (projekt)

> Status: **zaakceptowany 7 grudnia 2026**. Plan: `docs/superpowers/plans/2026-12-07-etap-3-segregator.md`.

## Cel

Wydrukować rodzinne przepisy jako **segregator A5 w stylu „Zeszytu babci”** – prezent dla rodziców – i móc później
**dodrukowywać tylko nowe** przepisy, wpinając je w odpowiednie rozdziały. Druk odbywa się **w domu, na drukarce A4**.

## Format i druk

- **Kartka A5 (148 × 210 mm)**, jeden przepis = jedna kartka: **przód** = przepis, **tył** = zdjęcie / pieczątka, historia, notatki.
- **Arkusz A4 poziomo (297 × 210 mm) = 2 kartki A5** obok siebie, przerywana **linia cięcia** na środku.
- **Druk dwustronny, obracanie po krótszej krawędzi**: strona 1 arkusza = przody `[karta A | karta B]`,
  strona 2 = tyły w lustrzanej kolejności `[tył B | tył A]`, żeby po przecięciu każda kartka miała swój tył.
- **Drukarka bez druku dwustronnego**: przyciski „Drukuj przody” i „Drukuj tyły” + instrukcja (najpierw próba na 1 arkuszu).
- **Dziurki do segregatora**: szerszy margines (18 mm) po lewej stronie przodu i po prawej stronie tyłu; pozostałe marginesy 10 mm.
- **Zakładka rozdziału**: pionowy pasek w gradiencie palety przy zewnętrznej krawędzi kartki (widoczny przy kartkowaniu).
- **Nieparzysta liczba kartek**: wolną połówkę arkusza wypełnia pusta kartka na nowy przepis.
- Plik do druku: **„Drukuj / zapisz jako PDF” w przeglądarce** (bez dodatkowych bibliotek; Paged.js niepotrzebny,
  bo numeracja jest w rozdziałach, a nie na stronach).

## Elementy segregatora

1. **Okładka** – „*przepisy Skorupskich*” (Caveat), „Rodzinna książka *kucharska*” (Bodoni), rok, pas w gradiencie.
   **Odwrocie**: dedykacja (tekst wpisany na ekranie „Segregator”, zapamiętany na urządzeniu) albo puste linie do wpisania ręcznie.
2. **Spis treści** – rozdziały, w każdym „03 · Barszcz czerwony — Babcia Celinka”; bez numerów stron, więc można go
   drukować na nowo przy każdym dodruku. Ile kartek – tyle, ile potrzeba.
3. **Przekładka rozdziału** – duża nazwa rozdziału i „pieczątka” w kolorze kategorii; tył pusty (papier w linie).
4. **Kartka przepisu – przód** – jak na ekranie (`RecipeSheet`, wariant druku): etykieta ZUPY · 03, tytuł, podpis,
   porcje/czas, składniki, przygotowanie.
5. **Kartka przepisu – tył**:
   - **jest zdjęcie potrawy** → polaroid z podpisem + historia + „Nasze notatki” w pozostałym miejscu;
   - **brak zdjęcia** → „pieczątka” (okrągły znak z nazwą rozdziału i numerem w kolorach palety) + nazwa + podpis +
     historia + „Nasze notatki”.
   - „Nasze notatki”: pola „Gotowaliśmy: …”, „Kto: …” i linie na dopiski.
   - Zdjęcie oryginalnej kartki **nie** trafia do druku.
6. **Pusta kartka na nowy przepis** – przód z liniami na nazwę, składniki i przygotowanie; tył „Nasze notatki”.

## Za długi przepis

1. Najpierw zmniejszamy czcionkę przodu stopniowo, **nie poniżej 9 pt** dla tekstu.
2. Jeśli dalej się nie mieści – **„Przygotowanie” przechodzi na tył** (nagłówek „Przygotowanie (ciąg dalszy)”);
   tył wtedy bez zdjęcia i pieczątki, z historią i notatkami, jeśli zostanie miejsce.
3. Przed drukiem ekran pokazuje **ostrzeżenie**, których przepisów to dotyczy (i że warto skrócić tekst).

## Ekran „Segregator”

- Wejście z menu (`#/segregator`).
- **Co drukować**: „Wszystko” (okładka, spis, przekładki, przepisy, puste kartki) / „Tylko nowe” (niewydrukowane przepisy
  + nowy spis treści) / „Wybrane” (lista z zaznaczaniem).
- Domyślnie tylko przepisy o statusie **„Gotowy do książki”**; przełącznik „także szkice”.
- Liczba pustych kartek (0–20), dedykacja na odwrocie okładki.
- **Podgląd arkuszy A4** (przody i tyły, linia cięcia), licznik arkuszy, ostrzeżenia o za długich przepisach.
- Przyciski: **Drukuj / zapisz PDF**, **Drukuj przody**, **Drukuj tyły**, **Oznacz jako wydrukowane**.

## Dane

- Nowa kolumna `printedAt` (data wydruku, ISO), **dopisana na końcu** – jak `position` w etapie 2.
- „Oznacz jako wydrukowane” ustawia `printedAt` dla wydrukowanych przepisów (jedna operacja na arkuszu Google).
- „Tylko nowe” = przepisy bez `printedAt` (albo zmienione po wydruku: `updatedAt > printedAt`).

## Poza zakresem

Druk w drukarni (plik A5 bez rozkładu na A4), automatyczne wysyłanie PDF, zdjęcie oryginału w druku, tryb gotowania (etap 4).

## Jak sprawdzimy, że gotowe

- Testy jednostkowe: wybór przepisów do druku, rozkład kartek na arkusze A4 (przody/tyły, lustrzana kolejność,
  nieparzysta liczba), spis treści, decyzja o dopasowaniu za długiego przepisu.
- Test e2e (Playwright, tryb demo): ekran „Segregator”, podgląd, wygenerowany PDF A4 poziomo z oczekiwaną liczbą stron,
  brak wychodzenia treści poza kartkę A5, „Oznacz jako wydrukowane” → „Tylko nowe” pusty.
- Wydruk próbny 1 arkusza w domu (ręcznie, przez właściciela).

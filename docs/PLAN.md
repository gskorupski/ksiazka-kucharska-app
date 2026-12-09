# Rodzinna książka kucharska – plan

> Status: **plan zaakceptowany, etap 4 („Wygoda”) gotowy, czeka na scalenie**. Zmiany w kodzie robimy dopiero po akceptacji kolejnych etapów,
> a do `main` trafiają przez pull request.

## Decyzje

| Temat | Decyzja |
|---|---|
| Forma wydruku | **Segregator A5** – jedna kartka = jeden przepis (przód: przepis, tył: zdjęcie + historia); wydruk w stylu zeszytu (wygląd C) |
| Rozdziały | Według **kategorii**; numeracja w obrębie rozdziału (np. ZUPY · 03) |
| Kolory | **Wygląd C „Zeszyt babci”**: lawenda `#7A72DC`, błękit `#93B6EC`, piasek `#D9CBB0`, szafran `#F3C677`, granat `#3E4A8F` (tekst i przyciski), brąz dopisków `#8A6A2C`, papier `#FCFAF4`. Tytuły Libre Bodoni, tekst Public Sans, dopiski Caveat (nigdy w składnikach i krokach). |
| Odczyt ze zdjęcia | **Google Cloud Vision** (`DOCUMENT_TEXT_DETECTION`, język polski) wywoływane tokenem zalogowanej osoby; plan B: klucz API ograniczony do domeny i do Vision |
| Bezpieczniki kosztów | Limit 100 odczytów dziennie, alert budżetu ok. 10 zł/mies. |
| Druk w domu (etap 3) | **A4 poziomo, 2 kartki A5 na arkuszu**, druk dwustronny po krótszej krawędzi (przody `[A \| B]`, tyły `[tył B \| tył A]`); bez serwera i bez Paged.js – CSS `@media print` |
| Tył kartki | Polaroid ze zdjęciem potrawy albo pieczątka rozdziału (gdy brak zdjęcia) + historia + miejsce na notatki; zdjęcie oryginalnej kartki nie trafia do druku |
| Tło w druku | Białe (oszczędność tuszu), kolory zakładek i nagłówków jak w etapie 2 |
| `printedAt` | Nowa kolumna na końcu arkusza; „Tylko nowe” = brak `printedAt` lub `updatedAt > printedAt`; „Oznacz jako wydrukowane” zapisuje jedną operacją |
| Kolejność | 1. Zbieranie (z OCR) → 2. Wygląd → 3. Segregator (druk) → 4. Wygoda |
| Wdrażanie zmian | Pull request do `main`, zatwierdzany przez właściciela |


## Cel

Strona www dostosowana do telefonu, na której rodzina **przepisuje** papierowe przepisy (babcia Celinka,
babcia Gienia, mama, tata…), aplikacja **ubiera je** w ładne strony w stylu książki kucharskiej,
a całość można **wydrukować** i **dopisywać** kolejne przepisy.

## Zasady

1. **Najpierw telefon** – duże przyciski, jedna rzecz na ekranie, aparat pod ręką. Na komputerze działa tak samo.
2. **Prosto dla każdego** – logowanie kontem Google, nic do instalowania (opcjonalnie „Dodaj do ekranu głównego”).
3. **Ładnie od początku** – przepis od razu wygląda jak strona z książki, a nie jak formularz.
4. **Dane są nasze** – wszystko w folderze „Rodzinne przepisy Skorupskich” na Dysku Google:
   zwykły arkusz Google + zwykłe zdjęcia. Bez własnego serwera.

## Ekrany

### 1. Lista przepisów (ekran główny)
- Kafelki: zdjęcie potrawy, nazwa, „od kogo”.
- Wyszukiwarka (nazwa, składnik), filtry: **od kogo**, **kategoria**, **status**.
- Duży przycisk **„+ Dodaj przepis”**.

### 2. Dodawanie przepisu – kreator w 4 krokach
| Krok | Co robimy |
|---|---|
| 1. Zdjęcie oryginału | Fotografujemy kartkę / zeszyt – zostaje jako pamiątka. |
| 2. Przepisanie | U góry zdjęcie kartki (z powiększaniem), pod nim pola: nazwa, składniki, przygotowanie. Przycisk **„Odczytaj ze zdjęcia”** wstępnie wypełnia pola. |
| 3. Szczegóły | Od kogo, kategoria, porcje, czas, **historia przepisu** („zawsze na Wigilię u babci…”). |
| 4. Zdjęcie potrawy | Opcjonalne – można dodać później, jak ktoś ugotuje. |

Na końcu od razu **podgląd strony książki**.

### 3. Statusy (żeby podzielić się pracą)
- **Do przepisania** – jest tylko zdjęcie kartki (ktoś może szybko obfotografować cały zeszyt).
- **Szkic** – przepisane, do sprawdzenia.
- **Gotowy do książki** – trafia do druku.

Przy przepisie widać, kto dodał i kto ostatnio zmieniał.

### 4. Widok przepisu
- Wygląda jak strona książki (wersja na telefon).
- **Tryb gotowania**: duża czcionka, ekran nie gaśnie, odhaczanie składników.

### 5. Książka
- Ustawienia: tytuł, podtytuł, kolejność rozdziałów, liczba pustych stron na nowe przepisy.
- Podgląd całej książki strona po stronie.
- **„Drukuj / zapisz PDF”** oraz **„Drukuj tylko nowe”** (strony dodane od ostatniego druku, z ciągłą numeracją).

## Wygląd książki

Styl **„Zeszyt babci”** (wygląd C): ciepły papier w linie, jak zeszyt z przepisami.

- **Papier:** kolor `#FCFAF4`, linie w błękicie (ok. 28% krycia) co 32 px, pionowy margines w kolorze szafranu.
  Pod polami formularzy i tekstem przepisu tło jest gładkie, żeby tekst był czytelny.
- **Czcionki:** tytuły Libre Bodoni (pogrubione pierwsze słowo, reszta kursywą), tekst i interfejs Public Sans,
  dopiski (podpis „— Babcia Gienia”, napis „przepisy Skorupskich”) Caveat. Caveat nie występuje w składnikach,
  krokach ani przyciskach.
- **Rozdziały:** etykieta „ZUPY · 03” nad tytułem (kategoria + numer w rozdziale), kolorowe zakładki kategorii
  na liście; kolory zakładek to lawenda, błękit, piasek i szafran oraz odcienie pośrednie.
- **Kartka przepisu:** tytuł, dopisek, porcje i czas, zdjęcie potrawy jako polaroid z podpisem, składniki
  (na ekranie z odhaczaniem), przygotowanie, historia, zdjęcia oryginału.
- **Lista:** „karteczki” z taśmą w kolorze kategorii; lekkie przekrzywienie tylko w ozdobnikach, nigdy w tekście.
- **Zasady:** tekst główny co najmniej 16 px, kontrast co najmniej 4,5:1, elementy do stukania co najmniej 44×44 px,
  ikony wyłącznie Lucide (bez emoji), `prefers-reduced-motion` wyłącza animacje.
- **Druk (etap 3):** format A5, ten sam styl zeszytu; strona tytułowa, spis treści, strony otwierające rozdziały
  i puste strony w linie. Style w osobnych plikach (`src/styles/`), łatwych do podmiany.

## Klocki (technologia)

| Klocek | Do czego | Licencja |
|---|---|---|
| **React + Vite** | Aplikacja www | MIT |
| **GitHub Pages + GitHub Actions** | Hosting i automatyczne wdrażanie po każdej zmianie w `main` | – |
| **Google Identity Services, Sheets API, Drive API** | Logowanie, arkusz-baza, zdjęcia w folderze na Dysku | – |
| **Paged.js** | Składanie książki do druku: strony A5, lewe/prawe strony, numeracja, pionowy napis rozdziału, spis treści z numerami stron | MIT |
| **schema.org/Recipe** | Nazwy pól przepisu wg standardu – łatwa migracja w przyszłości (np. do Mealie) | – |
| **vite-plugin-pwa** | Strona „instalowalna” na telefonie jak aplikacja, z ikoną | MIT |
| **Lucide** | Ikony w całym interfejsie | ISC |
| **@fontsource: Libre Bodoni, Public Sans, Caveat** | Czcionki dołączone do aplikacji (tytuły, tekst, dopiski) | OFL |
| **Vitest** | Testy logiki | MIT |
| **Playwright** | Test e2e i zrzuty ekranu | Apache 2.0 |
| **Czcionki Google** | Wąska do tytułów (np. Oswald / Bebas Neue), lekka do tekstu (np. Source Sans 3 / Lato) | OFL |
| **Tesseract.js** *(opcja)* | Odczyt tekstu ze zdjęcia w przeglądarce, za darmo, bez wysyłania zdjęć | Apache 2.0 |
| **OCR Google Drive** *(opcja)* | Odczyt tekstu ze zdjęcia przez Dysk, za darmo | – |
| **AI, np. Claude** *(na później)* | Dobry odczyt pisma odręcznego + automatyczny podział na składniki i kroki; wymaga klucza API i małego pośrednika | płatne, grosze/przepis |

Narzędzia do pracy nad projektem (skille Claude'a): **frontend-design** (wygląd), **Design** (krytyka projektu,
teksty w interfejsie, dostępność).

Inspiracje (nie jako baza – wymagają własnego serwera): Mealie, Tandoor Recipes, Nextcloud Cookbook.

## Dane

Folder na Dysku: `Rodzinne przepisy Skorupskich/`
- `Książka kucharska – baza` – arkusz, jeden przepis = jeden wiersz,
- `Zdjęcia potraw/`, `Oryginały/` – zdjęcia.

Pola przepisu (nazwy wg schema.org/Recipe w nawiasach):
nazwa (`name`), od kogo (`author`), kategoria (`recipeCategory`), porcje (`recipeYield`),
czas (`totalTime`), składniki (`recipeIngredient`), przygotowanie (`recipeInstructions`),
historia (`description`), tagi (`keywords`), zdjęcie potrawy (`image`), zdjęcie oryginału,
status, dodał, zmienił, data zmiany.

Zapis pojedynczych wierszy (a nie całego arkusza), żeby kilka osób mogło pracować jednocześnie.

## Druk i dopisywanie nowych przepisów

- **Segregator / książka na kółkach (rekomendacja)** – nowe strony drukujemy i dokładamy, numeracja leci dalej.
- **Oprawiona książka z pustymi stronami** – nowe przepisy dopisuje się ręcznie, po latach „tom 2”.

## Decyzje etapu 4 („Wygoda”)

- **Tryb gotowania:** osobna trasa `#/gotuj/:id`, jeden krok na ekran (tekst ≥ 22 px, A−/A+ w `localStorage` `kk.cookFont`), przesuwanie palcem, Wake Lock tam, gdzie jest (bez niego informacja, nie błąd).
- **Minutniki:** czas rozpoznawany w tekście kroku (zakres → krótszy czas), oparte na znacznikach czasu, działają przy otwartej aplikacji; bez powiadomień push i bez serwera.
- **Porcje:** przeliczanie tylko w widoku (dane w arkuszu bez zmian); odmieniane popularne miary, pozostałe słowa bez zmian; przepis bez porcji – mnożnik × 1/2/3.
- **Kopia zapasowa:** menu → CSV (`;`, BOM, kolumny jak w arkuszu) + JSON; zdjęcia zostają na Dysku.

## Etapy

1. **Zbieranie** – lista z filtrami, kreator dodawania (zdjęcie oryginału → odczyt Cloud Vision i przypisanie linii
   → szczegóły → zdjęcie potrawy), zdjęcia na Dysku, statusy, praca kilku osób naraz, PWA, tryb demo.
2. **Wygląd** – kolory, czcionki, kartka przepisu i ekrany (ew. z projektem koleżanki).
3. **Segregator** – *gotowy, czeka na scalenie*: kartki A5 przód/tył (2 na arkuszu A4), okładka, spis treści, przekładki, puste kartki, druk / PDF, „Tylko nowe” (`printedAt`). Instrukcja: README, zrzuty: `docs/zrzuty/etap-3/`.
4. **Wygoda** – *gotowy, czeka na scalenie*: tryb gotowania (`#/gotuj/:id`), minutniki, porcje z odmianą miar, kopia CSV/JSON. Zrzuty: `docs/zrzuty/etap-4/`. Dalej (opcjonalnie): AI do porządkowania przepisów.

Każdy etap: plan → akceptacja → realizacja → przegląd.

## Otwarte pytania

1. Kto dodaje przepisy: tylko rodzeństwo, czy też rodzice? (Do czasu odpowiedzi kreator jest projektowany jak najprościej.)

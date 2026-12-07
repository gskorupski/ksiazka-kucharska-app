# Rodzinna książka kucharska – plan

> Status: **plan zaakceptowany, etap 1 w realizacji**. Zmiany w kodzie robimy dopiero po akceptacji kolejnych etapów,
> a do `main` trafiają przez pull request.

## Decyzje

| Temat | Decyzja |
|---|---|
| Forma wydruku | **Segregator A5** – jedna kartka = jeden przepis (przód: przepis, tył: zdjęcie + historia) |
| Rozdziały | Według **kategorii**; numeracja w obrębie rozdziału (np. ZUPY · 03) |
| Kolory | Kierunek: **lawenda → błękit → piasek → szafran** (łagodny gradient), tekst w ciemnej lawendzie. Dopracujemy później. |
| Odczyt ze zdjęcia | **Google Cloud Vision** (`DOCUMENT_TEXT_DETECTION`, język polski) wywoływane tokenem zalogowanej osoby; plan B: klucz API ograniczony do domeny i do Vision |
| Bezpieczniki kosztów | Limit 100 odczytów dziennie, alert budżetu ok. 10 zł/mies. |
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

Wzór: czysta, nowoczesna rozkładówka z dużą ilością światła.

- **Format A5, rozkładówka:**
  - lewa strona – zdjęcie potrawy na całą stronę (gdy go brak: zdjęcie oryginalnej kartki albo historia przepisu),
  - prawa strona – składniki małymi wersalikami u góry, obok porcje / czas / od kogo;
    duży kolorowy tytuł z pogrubionym pierwszym słowem; przygotowanie lekką czcionką;
    numer strony z kreską i pionowa nazwa rozdziału przy krawędzi.
- **Do tego:** strona tytułowa, spis treści z numerami stron, strony otwierające rozdziały,
  na końcu puste strony z liniami w tym samym stylu.
- Bierzemy układ i klimat, nie kopiujemy grafik ani oznaczeń cudzej książki. Kolor akcentu i czcionki – nasze
  (lub z projektu koleżanki). Style druku w jednym pliku, łatwym do podmiany.

## Klocki (technologia)

| Klocek | Do czego | Licencja |
|---|---|---|
| **React + Vite** | Aplikacja www | MIT |
| **GitHub Pages + GitHub Actions** | Hosting i automatyczne wdrażanie po każdej zmianie w `main` | – |
| **Google Identity Services, Sheets API, Drive API** | Logowanie, arkusz-baza, zdjęcia w folderze na Dysku | – |
| **Paged.js** | Składanie książki do druku: strony A5, lewe/prawe strony, numeracja, pionowy napis rozdziału, spis treści z numerami stron | MIT |
| **schema.org/Recipe** | Nazwy pól przepisu wg standardu – łatwa migracja w przyszłości (np. do Mealie) | – |
| **vite-plugin-pwa** | Strona „instalowalna” na telefonie jak aplikacja, z ikoną | MIT |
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

## Etapy

1. **Zbieranie** – lista z filtrami, kreator dodawania (zdjęcie oryginału → odczyt Cloud Vision i przypisanie linii
   → szczegóły → zdjęcie potrawy), zdjęcia na Dysku, statusy, praca kilku osób naraz, PWA, tryb demo.
2. **Wygląd** – kolory, czcionki, kartka przepisu i ekrany (ew. z projektem koleżanki).
3. **Segregator** – Paged.js: kartki A5 przód/tył, przekładki, spis treści, druk / PDF, „drukuj tylko nowe”.
4. **Wygoda** – tryb gotowania, ewentualnie AI do porządkowania przepisów.

Każdy etap: plan → akceptacja → realizacja → przegląd.

## Otwarte pytania

1. Kto dodaje przepisy: tylko rodzeństwo, czy też rodzice? (Do czasu odpowiedzi kreator jest projektowany jak najprościej.)

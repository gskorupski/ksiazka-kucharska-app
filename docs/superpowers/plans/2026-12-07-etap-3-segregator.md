# Etap 3 – segregator A5 do druku w domu – plan realizacji

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ekran „Segregator”, który składa okładkę, spis treści, przekładki, kartki przepisów (przód/tył) i puste kartki w arkusze A4 (2 × A5) gotowe do druku dwustronnego w domu, z opcją „tylko nowe”.

**Architecture:** Czysta logika (wybór przepisów, lista kartek, rozkład na arkusze, spis treści, decyzja o dopasowaniu) w `src/lib/print.js` z testami Vitest. Komponenty kartek w `src/components/print/`. Druk przez `window.print()` i CSS `@page { size: A4 landscape }` – ten sam DOM służy jako podgląd na ekranie (pomniejszony). Dopasowanie za długiego przepisu mierzone w przeglądarce (`scrollHeight`) i rozstrzygane czystą funkcją.

**Tech Stack:** React 19, Vite, Vitest, Playwright (e2e, `page.pdf`), istniejące tokeny/style etapu 2.

**Spec:** `docs/superpowers/specs/2026-12-07-etap-3-segregator-design.md`

## Global Constraints

- Kartka A5 **148 × 210 mm**; arkusz **A4 poziomo 297 × 210 mm** = 2 kartki obok siebie; linia cięcia przerywana na środku.
- Marginesy kartki: **18 mm** po stronie dziurek (przód: lewa, tył: prawa), **10 mm** pozostałe; zakładka rozdziału: pasek **5 mm** przy zewnętrznej krawędzi (przód: prawa, tył: lewa), gradient lawenda → błękit → piasek → szafran.
- Druk dwustronny po **krótszej krawędzi**: strona przodów `[A | B]`, strona tyłów `[tył B | tył A]`.
- Czcionki druku: tytuły Libre Bodoni, tekst Public Sans **10,5 pt** (min **9 pt** przy dopasowaniu), dopiski Caveat; kolory jak w etapie 2; `print-color-adjust: exact`.
- Zdjęcie oryginalnej kartki **nie** trafia do druku.
- Domyślnie drukujemy przepisy o statusie `gotowy`; „Tylko nowe” = brak `printedAt` lub `updatedAt > printedAt`.
- Nowa kolumna `printedAt` dopisana **na końcu** `COLUMNS`.
- Interfejs po polsku; przyciski ≥ 44 px i ≥ 16 px; kontrast tekstu ≥ 4,5:1 (na ekranie i w druku).
- Bez nowych zależności w czasie działania aplikacji (Playwright tylko do testów).

## Review Focus

1. **Nieparzysta liczba kartek** – ostatni arkusz ma pustą kartkę na nowy przepis, a tyły nadal pasują do przodów. → test w Task 1 (`imposeSheets`).
2. **Przepis bez zdjęcia, bez historii, bez porcji/czasu** – tył (pieczątka + notatki) i przód wyglądają porządnie, bez pustych nagłówków. → Task 3 (render + e2e w Task 6).
3. **Bardzo długi przepis** (np. 25 składników, 12 kroków) – najpierw mniejsza czcionka (≥ 9 pt), potem przeniesienie przygotowania na tył; ostrzeżenie na ekranie. → test `fitDecision` w Task 1, e2e w Task 6 (brak `scrollHeight > clientHeight` na żadnej kartce).
4. **Zdjęcia z Dysku nie zdążą się wczytać przed drukiem** – przycisk druku czeka na wczytanie wszystkich zdjęć (lub błąd → kartka bez zdjęcia, z pieczątką). → Task 5.
5. **„Oznacz jako wydrukowane” dla wielu przepisów w trybie Google** – jedna operacja na arkuszu, a nie N zapisów pełnych wierszy; nie nadpisuje równoległych zmian innych pól. → Task 2 (backend) + test w Task 1 (`selectForPrint` po oznaczeniu).

---

### Task 1: Logika druku (`src/lib/print.js`) + testy

**Files:**
- Create: `src/lib/print.js`, `src/lib/print.test.js`
- Modify: `src/lib/recipe.js` (kolumna `printedAt` na końcu `COLUMNS`)

**Interfaces:**
- Produces: `isNewForPrint(recipe): boolean` – `!printedAt || updatedAt > printedAt`.
- Produces: `selectForPrint(recipes, { mode: 'all'|'new'|'selected', selectedIds?: string[], includeDrafts?: boolean }): Recipe[]` – filtr statusu (`gotowy`, plus `szkic` gdy `includeDrafts`), potem tryb; wynik posortowany: rozdziały w kolejności `CATEGORIES` (inne na końcu, „bez kategorii” ostatnie), w rozdziale `sortForChapter`.
- Produces: `buildToc(recipes): { chapter: string, entries: { number: string, name: string, author: string }[] }[]` – `number` dwucyfrowy albo `''`.
- Produces: `buildCards(recipes, { cover: boolean, toc: boolean, dividers: boolean, blanks: number }): Card[]` gdzie `Card = { kind: 'cover'|'toc'|'divider'|'recipe'|'blank', key: string, recipe?: Recipe, chapter?: string, tocPage?: number }` – kolejność: okładka, spis (jedna karta `toc`; podział na strony robi komponent – patrz Task 4), dla każdego rozdziału przekładka (gdy `dividers`) i jego przepisy, na końcu `blanks` pustych kartek.
- Produces: `imposeSheets(cards): { front: [Card, Card], back: [Card, Card] }[]` – pary kolejnych kart; `front = [a, b]`, `back = [b, a]`; brak `b` → `{ kind: 'blank', key: 'fill' }`.
- Produces: `fitDecision({ overflowAtScales: boolean[] , scales: number[] }): { scale: number, moveStepsToBack: boolean }` – pierwsza skala bez przepełnienia; gdy wszystkie przepełnione → najmniejsza skala i `moveStepsToBack: true`. Skale: `PRINT_SCALES = [1, 0.95, 0.9, 0.86]` (0.86 × 10,5 pt ≈ 9 pt).

- [ ] **Step 1: Write the failing tests** – m.in.: `selectForPrint` domyślnie pomija `szkic`/`do-przepisania`; `mode:'new'` pomija przepis z `printedAt` ≥ `updatedAt`, a uwzględnia zmieniony po wydruku; kolejność rozdziałów wg `CATEGORIES` i numerów; `buildToc` daje `'03'` i `''`; `buildCards` z `blanks: 2` kończy się dwiema kartami `blank`; `imposeSheets` dla 3 kart → 2 arkusze, drugi `front: [c, fill]`, `back: [fill, c]`; `fitDecision` dla `[true,true,false,false]` → `{scale: 0.9, moveStepsToBack: false}`, dla samych `true` → `{scale: 0.86, moveStepsToBack: true}`.
- [ ] **Step 2: Run** `npx vitest run src/lib/print.test.js` – Expected: FAIL.
- [ ] **Step 3: Implement** `print.js`; dopisz `'printedAt'` na końcu `COLUMNS`.
- [ ] **Step 4: Run** `npm test && npm run build` – Expected: PASS.
- [ ] **Step 5: Commit** `Logika druku segregatora (wybór, spis, arkusze, dopasowanie) + testy`.

### Task 2: Backend – oznaczanie wydruku

**Files:**
- Modify: `src/backend/google.js`, `src/backend/demo.js`

**Interfaces:**
- Produces: `markPrinted(ids: string[], printedAt: string): Promise<void>` w obu backendach. Google: jedno odczytanie kolumny A, potem jedno `values:batchUpdate` ustawiające **tylko** komórkę `printedAt` (ostatnia kolumna) w wierszach tych `id`; nieznalezione id pomija. Demo: ustawia `printedAt` w localStorage.

- [ ] **Step 1:** Implementuj `markPrinted` w obu backendach (litera kolumny liczona z `COLUMNS`, jak `LAST_COL`).
- [ ] **Step 2:** Run `npm test && npm run build` – Expected: PASS (logika czysta testowana w Task 1; tryb Google sprawdzany ręcznie przez właściciela – opisać w raporcie).
- [ ] **Step 3: Commit** `Oznaczanie wydrukowanych przepisów (printedAt)`.

### Task 3: Kartki przepisu do druku – przód i tył

**Files:**
- Create: `src/components/print/RecipeCardFront.jsx`, `src/components/print/RecipeCardBack.jsx`, `src/components/print/Seal.jsx`, `src/components/print/NotesBlock.jsx`, `src/styles/print.css`
- Modify: `src/components/RecipeSheet.jsx` (tylko jeśli wariant `print` wymaga drobnych zmian; nie zmieniać wariantu `screen`), `src/main.jsx` (import `print.css`)

**Interfaces:**
- Consumes: `formatChapterLabel`, `splitTitle`, `displayName`, `lines`, `categoryColor`, `Photo`, `RecipeSheet variant="print"`.
- Produces: `<RecipeCardFront recipe scale={number} stepsOnBack={boolean} />` – kartka `.card-a5.front` (148 × 210 mm, marginesy i zakładka wg Global Constraints), treść przodu w kontenerze `.card-content` (do pomiaru przepełnienia); `scale` ustawia zmienną CSS `--print-scale`.
- Produces: `<RecipeCardBack recipe stepsOnBack={boolean} />` – zdjęcie potrawy jako polaroid **albo** `<Seal chapter number color />`; nazwa, podpis, historia (tylko gdy jest), `<NotesBlock />` wypełniający resztę; przy `stepsOnBack` – „Przygotowanie (ciąg dalszy)” zamiast zdjęcia/pieczątki.
- Produces: `<Seal category position />` – okrągły znak z nazwą rozdziału (wersaliki) i numerem dwucyfrowym; bez numeru – sama nazwa.
- Produces: `<NotesBlock />` – „Nasze notatki”, pola „Gotowaliśmy:” i „Kto:”, linie przerywane do końca kartki.

- [ ] **Step 1:** Zbuduj komponenty i `print.css` (jednostki mm/pt, `print-color-adjust: exact`, bez linii papieru pod tekstem przepisu, linie papieru dozwolone w tle notatek).
- [ ] **Step 2:** Tymczasowa strona podglądu (skrypt Playwright poza repo) renderuje przód/tył dla: przepisu ze zdjęciem (demo: dodaj w `demo.js` przepis z wygenerowanym zdjęciem tylko jeśli to proste; inaczej sprawdź wariant pieczątki), bez zdjęcia/historii/porcji (Review Focus 2) i długiego (Review Focus 3). Zrzuty do katalogu roboczego.
- [ ] **Step 3:** Run `npm test && npm run build` – Expected: PASS.
- [ ] **Step 4: Commit** `Kartka przepisu do druku: przód, tył z polaroidem lub pieczątką, notatki`.

### Task 4: Okładka, spis treści, przekładki, pusta kartka

**Files:**
- Create: `src/components/print/CoverCard.jsx`, `TocCards.jsx`, `DividerCard.jsx`, `BlankCard.jsx`
- Modify: `src/styles/print.css`

**Interfaces:**
- Consumes: `buildToc`, `Seal`, `NotesBlock`, `categoryColor`.
- Produces: `<CoverCard side="front"|"back" dedication={string} year={number} />`; `<DividerCard chapter side />` (tył = papier w linie); `<BlankCard side />` (przód: linie na nazwę/składniki/przygotowanie, tył: `NotesBlock`).
- Produces: `paginateToc(toc, perPage = 24): TocPage[]` w `src/lib/print.js` (+ test: 30 wpisów → 2 strony, nagłówek rozdziału nie zostaje sam na dole strony); `<TocCards pages />` renderuje każdą stronę jako przód kartki (tył pusty w linie).
- Interface change for Task 1's `buildCards`: karta `toc` zamieniana jest na `tocPage` × N – `buildCards` przyjmuje opcję `tocPages: number` (domyślnie 1).

- [ ] **Step 1: Write failing test** dla `paginateToc` (podział i brak osieroconego nagłówka); Run → FAIL.
- [ ] **Step 2: Implement** `paginateToc` i rozszerzenie `buildCards`; Run `npx vitest run src/lib/print.test.js` → PASS.
- [ ] **Step 3:** Zbuduj komponenty kart; podgląd zrzutem (jak w Task 3).
- [ ] **Step 4:** Run `npm test && npm run build` – PASS.
- [ ] **Step 5: Commit** `Okładka, spis treści, przekładki i pusta kartka do druku`.

### Task 5: Ekran „Segregator” (podgląd, druk, oznaczanie)

**Files:**
- Create: `src/components/BinderScreen.jsx`, `src/components/print/SheetA4.jsx`, `src/hooks/useFitCards.js`
- Modify: `src/App.jsx` (trasa `#/segregator`, pozycja w menu z ikoną Lucide `Printer` – dodać do `Icon.jsx`), `src/styles/print.css`, `src/styles/list.css` lub nowy `src/styles/binder.css`

**Interfaces:**
- Consumes: `selectForPrint`, `buildToc`, `paginateToc`, `buildCards`, `imposeSheets`, `fitDecision`, `PRINT_SCALES`, komponenty z Task 3–4, `backend.markPrinted`.
- Produces: ekran z opcjami (tryb wszystko/nowe/wybrane, „także szkice”, okładka/spis/przekładki – przełączniki, liczba pustych kartek 0–20, dedykacja w `localStorage` pod kluczem `kk.dedication`), ostrzeżeniami o przepisach z `moveStepsToBack`, licznikiem arkuszy, podglądem arkuszy (pomniejszone `SheetA4`), przyciskami „Drukuj / zapisz PDF”, „Drukuj przody”, „Drukuj tyły” (ustawiają klasę na `<body>` ukrywającą strony tyłów/przodów w `@media print`), „Oznacz jako wydrukowane” (potwierdzenie, potem `markPrinted` i odświeżenie listy).
- Produces: `useFitCards(cards)` – mierzy `.card-content` każdej kartki przepisu dla kolejnych `PRINT_SCALES` i zwraca mapę `id → fitDecision`.
- Druk czeka, aż wszystkie `<img>` w obszarze druku się wczytają (albo zgłoszą błąd), maks. 15 s; potem `window.print()`.

- [ ] **Step 1:** Zbuduj ekran, trasę i menu; `@media print` drukuje tylko obszar arkuszy, bez interfejsu; `@page { size: A4 landscape; margin: 0 }`.
- [ ] **Step 2:** Sprawdź Playwrightem (demo): wejście z menu, podgląd, `page.emulateMedia({ media: 'print' })` + `page.pdf({ format: 'A4', landscape: true, printBackground: true })` → liczba stron = 2 × liczba arkuszy.
- [ ] **Step 3:** Run `npm test && npm run build` – PASS.
- [ ] **Step 4: Commit** `Ekran „Segregator”: podgląd arkuszy, druk, przody/tyły, oznaczanie wydruku`.

### Task 6: Test e2e druku, przegląd UX i dokumentacja

**Files:**
- Create: `scripts/e2e-druk.cjs`
- Modify: `src/backend/demo.js` (przykładowy bardzo długi przepis ze statusem `gotowy` – Review Focus 3; przepis bez zdjęcia, historii i porcji – Review Focus 2), `README.md` (jak drukować w domu: druk dwustronny po krótszej krawędzi, próba na 1 arkuszu, przody/tyły), `docs/PLAN.md` (etap 3 – stan), `docs/zrzuty/etap-3/*.png`

**Interfaces:**
- Produces: `scripts/e2e-druk.cjs <dir>` – demo: Segregator → tryb „Wszystko” z 2 pustymi kartkami → asercje: liczba arkuszy zgodna z `imposeSheets`, żadna `.card-content` nie przepełniona (`scrollHeight <= clientHeight + 1`), długi przepis ma ostrzeżenie, PDF A4 poziomo ma 2 × arkusze stron; „Oznacz jako wydrukowane” → tryb „Tylko nowe” pokazuje 0 przepisów; brak błędów konsoli; wypisuje `OK`.

- [ ] **Step 1:** Napisz `scripts/e2e-druk.cjs`; uruchom na `npx vite preview` – Expected: `OK`; `node scripts/e2e-demo.cjs <dir>` nadal `OK`.
- [ ] **Step 2:** Przegląd z listą kontrolną UI UX Pro Max (ekran Segregator: przyciski, kontrast, stany pusty/ładowanie); popraw w zakresie zadania.
- [ ] **Step 3:** Zrzuty do `docs/zrzuty/etap-3/` (ekran Segregator na telefonie, podgląd arkusza przodów i tyłów, wygenerowany PDF – 2 pierwsze strony jako PNG); README i PLAN.
- [ ] **Step 4: Run** `npm test && npm run build && node scripts/e2e-druk.cjs /tmp/e2e3` – PASS / OK.
- [ ] **Step 5: Commit** `Test e2e druku, instrukcja drukowania w domu, zrzuty etapu 3`.

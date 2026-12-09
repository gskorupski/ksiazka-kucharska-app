# Etap 4 – wygoda – plan realizacji

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tryb gotowania (kroki, ekran nie gaśnie, składniki, wielkość czcionki), minutniki rozpoznawane z kroków, przeliczanie porcji z odmianą miar i kopia zapasowa CSV/JSON.

**Architecture:** Czysta logika w `src/lib/` (timers.js, scale.js, backup.js) z testami Vitest; UI jako nowe komponenty (`CookingMode`, `TimerBar`, `ServingsControl`) i drobne zmiany w `RecipeSheet`, `RecipeView`, `App`. Bez nowych zależności i bez serwera.

**Tech Stack:** React 19, Vite, Vitest, Playwright (e2e), Screen Wake Lock API, Web Audio API, Vibration API.

**Spec:** `docs/superpowers/specs/2026-12-09-etap-4-wygoda-design.md`

## Global Constraints

- Interfejs po polsku; wygląd „Zeszyt babci” (tokeny etapu 2); przyciski ≥ 44 px i ≥ 16 px; kontrast ≥ 4,5:1; ikony Lucide.
- Tryb gotowania: tekst kroku domyślnie ≥ 22 px; poziomy czcionki zapamiętane w `localStorage` pod `kk.cookFont`.
- Przeliczanie i minutniki **nie zmieniają danych** w arkuszu ani wydruku.
- Brak nowych zależności uruchomieniowych; brak serwera.
- Zakres („2–3 minuty”) → krótszy czas; zakres ilości („2–3 jajka”) → oba końce przeliczone.
- CSV: separator `;`, cudzysłowy wg RFC 4180, UTF-8 z BOM, kolumny = `COLUMNS`.
- `prefers-reduced-motion` respektowane (bez animacji przesuwania kroków).

## Review Focus

1. **Przeglądarka bez Wake Lock (np. starszy iPhone)** – tryb gotowania działa, pokazuje informację, brak błędów w konsoli. → Task 4 (feature-detect) + e2e Task 6 (wake lock usunięty z `navigator`).
2. **Kroki bez czasu / czas w środku zdania / kilka czasów w jednym kroku** – minutnik tylko dla rozpoznanych, przy kilku – kilka przycisków. → testy Task 1.
3. **Składnik z ilością słowną lub bez ilości, liczby w nazwie (np. „mąka typu 450”)** – przeliczana tylko pierwsza ilość na początku linii; „typ 450” nietknięty. → testy Task 2.
4. **Przepis bez porcji** – kontrolka mnożnika × 1/× 2/× 3 zamiast porcji. → Task 3 + e2e.
5. **Polskie znaki i średniki w danych w CSV** – poprawne cudzysłowy i BOM. → testy Task 5.

---

### Task 1: Rozpoznawanie czasu (`src/lib/timers.js`)

**Files:** Create `src/lib/timers.js`, `src/lib/timers.test.js`

**Interfaces:**
- Produces: `findDurations(text: string): { label: string, seconds: number }[]` – w kolejności wystąpienia, bez duplikatów tej samej wartości; `label` np. `'40 min'`, `'1,5 h'`, `'30 s'`, `'1 h 15 min'` (format z `formatDuration`).
- Produces: `formatDuration(seconds: number): string` – `'40 min'`, `'1 h'`, `'1 h 30 min'`, `'45 s'`.
- Produces: `formatClock(seconds: number): string` – `'39:59'`, `'1:05:00'`.

- [ ] **Step 1: Write failing tests**: „gotuj ok. 40 minut” → 2400; „1,5 h” → 5400; „2–3 minuty” i „2-3 min” → 120; „pół godziny” → 1800; „półtorej godziny” → 5400; „kwadrans” → 900; „30 sekund” → 30; „piecz 1 godzinę, potem 10 min” → [3600, 600]; „temperatura 180°C” → []; „Dodaj 2 jajka” → []; „minutę” → [] (brak liczby); formatDuration/formatClock przykłady powyżej.
- [ ] **Step 2: Run** `npx vitest run src/lib/timers.test.js` → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test && npm run build` → PASS.
- [ ] **Step 5: Commit** `Rozpoznawanie czasu w krokach przepisu (minutniki) + testy`.

### Task 2: Przeliczanie ilości (`src/lib/scale.js`)

**Files:** Create `src/lib/scale.js`, `src/lib/scale.test.js`

**Interfaces:**
- Produces: `parseServings(recipeYield: string): number | null` – pierwsza liczba całkowita > 0 z tekstu („4”, „4 porcje”, „na 6 osób”), inaczej `null`.
- Produces: `scaleIngredient(line: string, factor: number): string` – przelicza **pierwszą ilość na początku linii** (po ewentualnym punktorze), z odmianą miary bezpośrednio po ilości; `factor === 1` → linia bez zmian.
- Produces: `formatAmount(value: number, unit: string): string` – zaokrąglenia ze spec (g/ml do 10, < 100 do 5; dag do 1; reszta do ¼ z ułamkami ¼ ½ ¾).
- Produces: `MEASURES` – tablica odmian `{ forms: [jeden, kilka(2–4), wiele(5+)], fraction: dopełniacz lp. }`, np. szklanka/szklanki/szklanek/szklanki.

- [ ] **Step 1: Write failing tests**: `('1 kg buraków', 2)` → `'2 kg buraków'`; `('500 g mąki', 1.5)` → `'750 g mąki'`; `('1/2 szklanki mleka', 2)` → `'1 szklanka mleka'`; `('½ szklanki', 3)` → `'1½ szklanki'`; `('2 łyżki cukru', 3)` → `'6 łyżek cukru'`; `('pół kostki masła', 2)` → `'1 kostka masła'`; `('2–3 jajka', 2)` → `'4–6 jajek'`; `('1 jajko', 2)` → `'2 jajka'`; `('sól do smaku', 2)` → bez zmian; `('szczypta pieprzu', 3)` → bez zmian; `('mąka typu 450', 2)` → bez zmian; `('- 1,5 l wody', 2)` → `'- 3 l wody'`; `('3 ząbki czosnku', 0.5)` → `'1½ ząbka czosnku'`; parseServings przykłady.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4:** `npm test && npm run build` → PASS.
- [ ] **Step 5: Commit** `Przeliczanie ilości składników z odmianą miar + testy`.

### Task 3: Kontrolka porcji na kartce przepisu

**Files:** Create `src/components/ServingsControl.jsx`; Modify `src/components/RecipeSheet.jsx` (tylko wariant `screen`), `src/styles/sheet.css`

**Interfaces:**
- Consumes: `parseServings`, `scaleIngredient`.
- Produces: `<ServingsControl base={number|null} value={number} onChange={(n) => void} />` – z porcjami: „Porcje: N [−] [+]” (1–50); bez porcji: przełącznik „× 1 / × 2 / × 3” (value = mnożnik). `RecipeSheet` (screen) trzyma stan i wyświetla składniki przez `scaleIngredient(line, factor)`; wariant `print` bez zmian.

- [ ] Steps: implement; `npm test && npm run build`; zrzut (demo, iPhone 13) przepisu z porcjami 4→8 i bez porcji ×2 do katalogu roboczego; commit `Przeliczanie porcji na kartce przepisu`.

### Task 4: Tryb gotowania (bez minutników)

**Files:** Create `src/components/CookingMode.jsx`, `src/hooks/useWakeLock.js`, `src/styles/cooking.css`; Modify `src/App.jsx` (trasa `#/gotuj/:id`), `src/components/RecipeView.jsx` (przycisk „Gotuj”, ikona Lucide `ChefHat` – dodać do `Icon.jsx`), `src/main.jsx`

**Interfaces:**
- Consumes: `lines`, `displayName`, `toggleChecked`, `ServingsControl`, `scaleIngredient`, `parseServings`.
- Produces: `useWakeLock(active: boolean): { supported: boolean, locked: boolean }` – żąda `navigator.wakeLock.request('screen')`, ponawia po `visibilitychange` → visible, zwalnia przy wyjściu.
- Produces: `<CookingMode recipe onExit />` – nagłówek (nazwa, „Krok i z n”, A−/A+, Zakończ), duży tekst kroku, Wstecz/Dalej (≥ 56 px), przesunięcie palcem (≥ 50 px poziomo), ostatni krok → ekran „Smacznego!” z „Wróć do przepisu”; przycisk „Składniki” otwiera panel z porcjami i odhaczaniem; przepis bez kroków → od razu lista składników i komunikat. Miejsce na pasek minutników (`<div data-slot="timers">`) dla Task 5.

- [ ] Steps: implement; `npm test && npm run build`; zrzuty (iPhone 13): krok, panel składników, „Smacznego!”; sprawdź brak błędów konsoli bez `navigator.wakeLock`; commit `Tryb gotowania: kroki, składniki, ekran nie gaśnie, wielkość czcionki`.

### Task 5: Minutniki w trybie gotowania

**Files:** Create `src/hooks/useTimers.js`, `src/components/TimerBar.jsx`, `src/lib/alarm.js`; Modify `src/components/CookingMode.jsx`, `src/styles/cooking.css`

**Interfaces:**
- Consumes: `findDurations`, `formatDuration`, `formatClock`.
- Produces: `useTimers(now = () => Date.now()): { timers, start(label, seconds), pause(id), resume(id), remove(id) }` – stan oparty na znacznikach czasu (odporny na uśpienie karty), tik co 1 s; `timers[i] = { id, label, total, remaining, running, done }`.
- Produces: `playAlarm()` w `alarm.js` – krótki sygnał Web Audio (3 piknięcia) + `navigator.vibrate([300,150,300])` gdy dostępne; bez wyjątków przy braku API.
- Produces: w CookingMode przy kroku przyciski „▶ {label}” dla każdego `findDurations(step)`; `<TimerBar>` u góry z odliczaniem, pauzą i usuwaniem; po końcu – `playAlarm()` i komunikat „Minął czas: {label}” (`role="alert"`) do zamknięcia.

- [ ] Steps: implement; `npm test && npm run build`; sprawdź w Playwright z `page.clock` (przyspieszony czas), że minutnik się kończy i pokazuje komunikat; commit `Minutniki w trybie gotowania`.

### Task 6: Kopia zapasowa + e2e + dokumentacja

**Files:** Create `src/lib/backup.js`, `src/lib/backup.test.js`, `scripts/e2e-wygoda.cjs`; Modify `src/App.jsx` (pozycja menu „Pobierz kopię przepisów”, ikona `Download`), `src/backend/demo.js` (jeśli potrzebny przepis bez porcji z czasem w krokach), `README.md`, `docs/PLAN.md`, `docs/zrzuty/etap-4/*.png`

**Interfaces:**
- Produces: `toCsv(recipes): string` (BOM + nagłówek `COLUMNS`, `;`, RFC 4180, `\r\n`), `toJson(recipes): string` (`{ exportedAt, columns, recipes }`, wcięcia 2), `backupFileName(date, ext)` → `kopia-przepisow-2026-12-09.csv`; w App: pobranie obu plików (Blob + `<a download>`).
- Produces: `scripts/e2e-wygoda.cjs <dir>` – scenariusz ze spec („Jak sprawdzimy”), w tym wariant bez `navigator.wakeLock`; wypisuje `OK`.

- [ ] Steps: testy backup (RED→GREEN, w tym średnik, cudzysłów, nowa linia, polskie znaki); implement; e2e; `npm test && npm run build && node scripts/e2e-wygoda.cjs <dir>` + `e2e-demo` + `e2e-druk` → OK; README (tryb gotowania, minutniki, porcje, kopia), PLAN (etap 4), zrzuty; commit `Kopia zapasowa, test e2e etapu 4, dokumentacja`.

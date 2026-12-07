# Etap 2 – wygląd „Zeszyt babci” – plan realizacji

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Nadać aplikacji wygląd „zeszytu babci” (wariant C) z zachowaniem czytelności, dodać stały numer przepisu w rozdziale i odhaczanie składników.

**Architecture:** Wygląd oparty na tokenach CSS (`src/styles/tokens.css`) i komponentach React; widok przepisu wydzielony do `RecipeSheet` (odmiana `screen`, w etapie 3 dojdzie `print`). Logika (numeracja, kolory kategorii) w czystych funkcjach w `src/lib/` z testami Vitest. Czcionki pakowane lokalnie (@fontsource), ikony Lucide.

**Tech Stack:** React 19, Vite, vite-plugin-pwa, Vitest 5, lucide-react, @fontsource/libre-bodoni, @fontsource/public-sans, @fontsource/caveat.

**Spec:** `docs/superpowers/specs/2026-12-07-etap-2-wyglad-design.md`

## Global Constraints

- Kolory: lawenda `#7A72DC`, błękit `#93B6EC`, piasek `#D9CBB0`, szafran `#F3C677`, granat `#3E4A8F` (tekst/przyciski), brąz dopisków `#8A6A2C`, papier `#FCFAF4`.
- Linie papieru: błękit ok. 28% krycia co 32 px; margines pionowy w kolorze szafranu; pod polami formularzy i tekstem przepisu tło gładkie.
- Czcionki: tytuły Libre Bodoni, tekst/interfejs Public Sans, dopiski Caveat – **Caveat nigdy w składnikach, krokach ani przyciskach**.
- Ikony wyłącznie Lucide – w interfejsie nie zostaje żadne emoji.
- Tekst główny ≥ 16 px, kontrast ≥ 4,5:1, elementy do stukania ≥ 44×44 px, `prefers-reduced-motion` wyłącza animacje.
- Przekrzywienia (karteczki, polaroid) tylko w ozdobnikach, nigdy w bloku tekstu.
- Arkusz: nowa kolumna `position` dopisana **na końcu** `COLUMNS`; istniejące wiersze bez zmian.
- Wszystkie teksty interfejsu po polsku. Zmiany trafiają do `main` przez pull request.

## Review Focus

1. **Przepisy z etapu 1 bez numeru** – wiersze bez `position` mają się wyświetlać bez numeru (sama kategoria), a dostać numer dopiero przy najbliższym zapisie. → test w Task 1.
2. **Przepis bez kategorii** – brak numeru i etykiety rozdziału, żadnego „undefined · NaN”. → test w Task 1 (`formatChapterLabel`).
3. **Zmiana kategorii** – nowy numer w nowej kategorii; powrót do starej nie odzyskuje starego numeru. → test w Task 1.
4. **Bardzo długie nazwy i składniki** (np. 80 znaków, składnik 120 znaków) – karteczki i kartka przepisu zawijają tekst bez wychodzenia poza ekran 375 px. → sprawdzenie w Task 6 (e2e z długim przepisem).
5. **Dwie osoby dodają przepis do tej samej kategorii jednocześnie** – mogą dostać ten sam numer. Akceptujemy w etapie 2, ale widok listy musi to znieść (stabilne sortowanie po `position`, potem `createdAt`). → test w Task 1 (`sortForChapter`).

---

### Task 1: Numer przepisu w rozdziale + Vitest

**Files:**
- Modify: `package.json` (devDependency `vitest`, skrypt `"test": "vitest run"`)
- Modify: `src/lib/recipe.js` (kolumna `position`, nowe funkcje)
- Modify: `src/App.jsx` (`save` nadaje numer)
- Create: `src/lib/recipe.test.js`
- Modify: `.github/workflows/ci.yml` (krok `npm test` przed `npm run build`)

**Interfaces:**
- Produces: `nextPosition(recipes: Recipe[], category: string, selfId?: string): string` – kolejny numer (`max+1`, jako tekst, bez zer wiodących) w kategorii, z pominięciem przepisu `selfId`; dla pustej kategorii zwraca `''`.
- Produces: `assignPosition(recipe: Recipe, previous: Recipe | undefined, all: Recipe[]): string` – zachowuje `previous.position`, jeśli kategoria się nie zmieniła i numer istnieje; w przeciwnym razie `nextPosition(...)`.
- Produces: `formatChapterLabel(recipe: Recipe): string` – `"ZUPY · 03"`, `"ZUPY"` (brak numeru) albo `''` (brak kategorii).
- Produces: `sortForChapter(recipes: Recipe[]): Recipe[]` – po `Number(position)` rosnąco, puste na końcu, remisy po `createdAt`.

- [ ] **Step 1: Write the failing tests** w `src/lib/recipe.test.js`:
  - `nextPosition([{id:'a',recipeCategory:'Zupy',position:'1'},{id:'b',recipeCategory:'Zupy',position:'3'}], 'Zupy')` → `'4'`; dla `'Ciasta i desery'` → `'1'`; dla `''` → `''`; z `selfId:'b'` → `'2'`.
  - `assignPosition({recipeCategory:'Zupy'}, {recipeCategory:'Zupy', position:'3'}, all)` → `'3'`; zmiana na `'Pieczywo'` → kolejny numer w Pieczywie; `previous` z kategorią i pustym `position` (wiersz z etapu 1) → `nextPosition`.
  - `formatChapterLabel({recipeCategory:'Zupy', position:'3'})` → `'ZUPY · 03'`; `{recipeCategory:'Zupy', position:''}` → `'ZUPY'`; `{recipeCategory:'', position:'2'}` → `''`.
  - `sortForChapter` dla `[{position:'2'},{position:''},{position:'1',createdAt:'2026-12-02'},{position:'1',createdAt:'2026-12-01'}]` → kolejność: `1(12-01)`, `1(12-02)`, `2`, `''`.
- [ ] **Step 2: Run** `npx vitest run src/lib/recipe.test.js` – Expected: FAIL (brak eksportów).
- [ ] **Step 3: Implement** funkcje w `src/lib/recipe.js`; dopisz `'position'` na końcu `COLUMNS`.
- [ ] **Step 4: Run** `npm test` – Expected: PASS (także istniejące moduły się importują).
- [ ] **Step 5:** W `App.jsx` w `save` ustaw `position: assignPosition(recipe, recipes.find(r => r.id === recipe.id), recipes)`; w `google.js` nic nie zmieniaj (`LAST_COL` liczy się z `COLUMNS`). Run `npm run build` – Expected: sukces.
- [ ] **Step 6: Commit** `Numer przepisu w rozdziale (ZUPY · 03) + testy Vitest`.

### Task 2: Fundament wyglądu – tokeny, czcionki, ikony, kolory rozdziałów

**Files:**
- Create: `src/styles/tokens.css` (zmienne kolorów, czcionek, papieru, odstępów, `--tap: 44px`)
- Create: `src/styles/base.css` (reset, typografia, przyciski, pola, focus, `prefers-reduced-motion`, safe-area)
- Modify: `src/main.jsx` (import @fontsource: `libre-bodoni/400.css`, `400-italic.css`, `600.css`; `public-sans/400.css`, `600.css`; `caveat/500.css`, `700.css`; potem `tokens.css`, `base.css`)
- Create: `src/lib/theme.js`, `src/lib/theme.test.js`
- Create: `src/components/Icon.jsx` (re-eksport używanych ikon Lucide z domyślnym `size={22}` i `aria-hidden`)
- Modify: `src/styles.css` → zostaje tylko to, czego nie przeniesiono (usuwany w Task 6)

**Interfaces:**
- Produces: `categoryColor(category: string): string` – stały kolor zakładki dla każdej z 8 `CATEGORIES` (cykl: lawenda, błękit, piasek, szafran, potem odcienie pośrednie `#A79AE6`, `#B7C8E8`, `#E6C98F`, `#C9B893`); nieznana/pusta kategoria → `#C9B893`.
- Produces: klasy CSS `.paper` (tło w linie + margines), `.paper-plain`, `.hand` (Caveat), `.title` (Bodoni), `.chip-tab`.
- Produces: `Icon` – `import { Search, Plus, Camera, ChevronLeft, Menu, Clock, Users, Heart, Pencil, Trash2, Check, Sparkles, X, RefreshCw, LogOut, FileSpreadsheet, Folder } from 'lucide-react'`.

- [ ] **Step 1: Write the failing test** `theme.test.js`: każda z `CATEGORIES` ma kolor w formacie `#RRGGBB`, kolory 8 kategorii są różne, `categoryColor('')` → `'#C9B893'`.
- [ ] **Step 2: Run** `npx vitest run src/lib/theme.test.js` – Expected: FAIL.
- [ ] **Step 3: Implement** `theme.js`; zainstaluj `lucide-react` i trzy pakiety @fontsource; dodaj `tokens.css` i `base.css`.
- [ ] **Step 4: Run** `npm test && npm run build` – Expected: PASS i build bez ostrzeżeń o brakujących fontach.
- [ ] **Step 5: Commit** `Fundament wyglądu: tokeny, czcionki lokalne, ikony Lucide`.

### Task 3: Logowanie, pasek górny i lista „karteczek”

**Files:**
- Modify: `src/App.jsx` (ekran logowania jako okładka zeszytu; pasek górny z ikoną `Menu`)
- Modify: `src/components/RecipeList.jsx`
- Create: `src/styles/list.css`

**Interfaces:**
- Consumes: `categoryColor`, `formatChapterLabel`, `sortForChapter`, `Icon`.
- Produces: lista z zakładkami kategorii (`role="tablist"`, przyciski ≥ 44 px, kolor z `categoryColor`), wyszukiwarką, filtrem „od kogo” i statusu w rozwijanym panelu „Filtry”, karteczkami (nazwa Bodoni, „od …” Caveat, status, taśma w kolorze kategorii, numer rozdziału), przyciskiem „Dodaj przepis” z ikoną `Camera`.

- [ ] **Step 1:** Zbuduj ekran logowania: kicker „przepisy Skorupskich” (`.hand`), tytuł „Rodzinna książka *kucharska*” (`.title`), przycisk „Zaloguj przez Google”, link do demo; tło `.paper`.
- [ ] **Step 2:** Przebuduj `RecipeList` wg makiety C; w widoku „Wszystkie” grupuj po kategorii (nagłówek rozdziału), w kategorii sortuj `sortForChapter`; zachowaj licznik i baner „czeka na przepisanie”.
- [ ] **Step 3:** Run `npm run build`, uruchom `npx vite preview` i `node scripts/e2e-demo.cjs` (z Task 6 – na tym etapie tylko ręczny podgląd zrzutem `iPhone 13`) – Expected: lista wygląda jak makieta C, brak emoji, brak błędów w konsoli.
- [ ] **Step 4: Commit** `Lista przepisów i logowanie w stylu zeszytu`.

### Task 4: `RecipeSheet` – kartka przepisu z odhaczaniem składników

**Files:**
- Create: `src/components/RecipeSheet.jsx`, `src/styles/sheet.css`
- Modify: `src/components/RecipeView.jsx` (używa `RecipeSheet variant="screen"`; przyciski Edytuj/Usuń z ikonami)
- Create: `src/lib/checklist.js`, `src/lib/checklist.test.js`

**Interfaces:**
- Consumes: `formatChapterLabel`, `categoryColor`, `lines`, `ids`, `Photo`.
- Produces: `<RecipeSheet recipe={Recipe} variant="screen" | "print" checkable={boolean} />` – etykieta rozdziału (gradient), tytuł Bodoni (pierwsze słowa normalnie, końcówka od słowa „babci/mamy/taty/od” kursywą – reguła w `splitTitle`), dopisek z historią (`.hand`, max 2 linie, pełny tekst w sekcji Historia), polaroid ze zdjęciem potrawy i podpisem „od …”, składniki, kroki, zdjęcia oryginału. `variant="print"` na razie renderuje to samo bez przycisków (etap 3 doda układ A5).
- Produces: `splitTitle(name: string): [string, string]` – dzieli przed pierwszym z wyrazów `babci|babcii|mamy|taty|cioci|wujka|dziadka|od`; brak → `[name, '']`.
- Produces: `toggleChecked(checked: Set<number>, index: number): Set<number>` (nowy Set).

- [ ] **Step 1: Write the failing tests** `checklist.test.js`: `splitTitle('Barszcz czerwony babci Celinki')` → `['Barszcz czerwony', 'babci Celinki']`; `splitTitle('Sernik')` → `['Sernik','']`; `toggleChecked(new Set([1]), 1)` → pusty, `toggleChecked(new Set(), 2)` → `{2}`, wejściowy Set nie zmieniony.
- [ ] **Step 2: Run** `npx vitest run src/lib/checklist.test.js` – Expected: FAIL.
- [ ] **Step 3: Implement** `checklist.js` i `RecipeSheet`; składniki jako przyciski `role="checkbox"` z `aria-checked`, etykietą = tekst składnika, polem ≥ 44 px; stan odhaczeń lokalny (znika po wyjściu z przepisu).
- [ ] **Step 4: Run** `npm test && npm run build` – Expected: PASS.
- [ ] **Step 5: Commit** `Kartka przepisu (RecipeSheet) z odhaczaniem składników`.

### Task 5: Kreator dodawania w stylu zeszytu + podgląd kartki

**Files:**
- Modify: `src/components/RecipeWizard.jsx`, `PhotoPicker.jsx`, `LineAssigner.jsx`, `Photo.jsx`
- Create: `src/styles/wizard.css`

**Interfaces:**
- Consumes: `RecipeSheet`, `Icon`, `categoryColor`.
- Produces: te same 4 kroki i ta sama logika zapisu co dziś; nowy wygląd (stepper w kolorach gradientu, pola na gładkim tle, ikony `Camera`, `Sparkles`, `X`); w kroku 4 pod zdjęciem potrawy sekcja „Tak będzie wyglądać” z `<RecipeSheet variant="screen" checkable={false} />` na danych z formularza; kategorie jako zakładki w kolorach `categoryColor`.

- [ ] **Step 1:** Przenieś style kreatora do `wizard.css`, podmień emoji na ikony, dodaj podgląd kartki w kroku 4.
- [ ] **Step 2:** Run `npm test && npm run build` – Expected: PASS.
- [ ] **Step 3:** Ręczny przebieg w demo (dodanie przepisu ze zdjęciem i odczytem) – Expected: bez błędów konsoli, podgląd pokazuje wpisane dane.
- [ ] **Step 4: Commit** `Kreator dodawania w stylu zeszytu z podglądem kartki`.

### Task 6: Przegląd UX, test e2e i porządki

**Files:**
- Create: `scripts/e2e-demo.cjs` (Playwright, `iPhone 13`, tryb `?demo`; nie uruchamiany w CI)
- Delete: `src/styles.css` (po przeniesieniu wszystkiego)
- Modify: `docs/PLAN.md` (sekcja „Wygląd książki” → styl zeszytu; tabela decyzji: wygląd C, druk w stylu zeszytu)
- Modify: `README.md` (`npm test`, `node scripts/e2e-demo.cjs`)
- Modify: `src/backend/demo.js` (przykładowe dane: jeden przepis z bardzo długą nazwą i składnikiem – Review Focus 4; przykładowe `position`)

**Interfaces:**
- Consumes: wszystko powyżej.
- Produces: skrypt e2e wypisujący `OK` albo listę błędów i zapisujący zrzuty `e2e-*.png` do katalogu z argumentu.

- [ ] **Step 1:** Napisz `scripts/e2e-demo.cjs`: lista → nowy przepis ze zdjęciem → „Odczytaj tekst” → „Wstaw do pól” → szczegóły (kategoria Zupy) → zapis → kartka pokazuje `ZUPY · ` + numer → odhaczenie składnika (`aria-checked="true"`) → lista; sprawdza brak błędów konsoli i brak poziomego przewijania przy szerokości 375 px (`document.documentElement.scrollWidth <= 375`), także na przepisie z długą nazwą.
- [ ] **Step 2: Run** `npx vite preview --port 4173 & node scripts/e2e-demo.cjs /tmp/e2e` – Expected: `OK`.
- [ ] **Step 3:** Przegląd z listą kontrolną UI UX Pro Max (`.claude/skills/ui-ux-pro-max/references/pro-rules.md`): brak emoji, focus widoczny, kontrast etykiet na gradiencie ≥ 4,5:1 (granat na jasnym końcu, biały tylko na lawendzie), `prefers-reduced-motion`, safe-area na dole. Popraw znalezione problemy.
- [ ] **Step 4:** Usuń `src/styles.css`, zaktualizuj `docs/PLAN.md` i README. Run `npm test && npm run build && node scripts/e2e-demo.cjs /tmp/e2e` – Expected: PASS / OK.
- [ ] **Step 5: Commit** `Przegląd UX, test e2e, aktualizacja planu` i otwórz pull request do `main` ze zrzutami ekranów w opisie.

# Rodzinna książka kucharska

Strona www (dostosowana do telefonu) do zbierania rodzinnych przepisów: fotografujemy kartki z zeszytów,
**Google Cloud Vision** odczytuje tekst, poprawiamy go i zapisujemy. Docelowo przepisy drukujemy jako
**segregator A5** i dopisujemy kolejne. Plan i decyzje: [`docs/PLAN.md`](docs/PLAN.md).

- Aplikacja: https://gskorupski.github.io/ksiazka-kucharska-app/
- Wersja demo (bez logowania, dane tylko w tej przeglądarce): https://gskorupski.github.io/ksiazka-kucharska-app/?demo

## Jak to działa

- Logujesz się kontem Google. Dane leżą w folderze
  [„Rodzinne przepisy Skorupskich”](https://drive.google.com/drive/folders/1Y6uXxNSCWfxfHDgVfBthRuu_t8Ms7ZjR) na Dysku:
  - arkusz **„Książka kucharska – baza”** (zakładka `Przepisy`, jeden przepis = jeden wiersz),
  - podfoldery **`Oryginały`** (zdjęcia kartek) i **`Zdjęcia potraw`**.
  Aplikacja sama tworzy je przy pierwszym logowaniu.
- Dodawanie przepisu w 4 krokach: zdjęcie oryginału → przepisanie (odczyt tekstu i przypisanie linii do nazwy,
  składników i kroków) → szczegóły (od kogo, kategoria, porcje, czas, historia) → zdjęcie potrawy.
- Statusy **Do przepisania / Szkic / Gotowy do książki** pozwalają podzielić pracę: ktoś fotografuje zeszyt,
  ktoś inny przepisuje.
- Kilka osób może pracować jednocześnie: każda zmiana dotyczy jednego wiersza arkusza, a jeśli ktoś w międzyczasie
  zmienił ten sam przepis, aplikacja nie nadpisze jego pracy.
- Nie ma serwera: wszystko działa w przeglądarce, dane idą prosto na Dysk i do Cloud Vision.
- Stronę można dodać do ekranu głównego telefonu (działa jak aplikacja).
- Po wdrożeniu nowej wersji otwarta aplikacja pokazuje pasek „Jest nowa wersja” z przyciskiem **Odśwież**
  (na ekranie logowania odświeża się sama).

## Drukowanie segregatora w domu

Ekran **Druk** (menu → Druk) ma dwa układy strony:

- **2 kartki A5 na stronie (A4 poziomo)** – do przecięcia i wpięcia w segregator A5; opis poniżej.
- **1 kartka na stronie (A4 pionowo)** – każda strona osobno, bez cięcia. W oknie druku wybierz **A4 pionowo**
  i druk dwustronny z obracaniem **po dłuższej krawędzi** albo jednostronny (przód i tył kartki wyjdą na osobnych stronach).

Kroki dla kartek A5:

1. Wybierz, co drukować: **Wszystko**, **Tylko nowe** albo **Wybrane**; dodaj okładkę, spis treści, przekładki
   i puste kartki na nowe przepisy.
2. Kliknij **Drukuj / zapisz PDF**. W oknie druku wybierz papier **A4 poziomo**, brak marginesów (lub „domyślne”),
   kolory i tła włączone oraz **druk dwustronny, obracanie po krótszej krawędzi**. Zalecana przeglądarka: **Chrome**,
   skala **100%** (bez „dopasuj do strony”), żeby kartki miały dokładnie 148 × 210 mm.
3. **Najpierw wydrukuj 1 arkusz na próbę** (zakres stron 1–2) i sprawdź, czy tył pasuje do przodu.
4. Przetnij arkusze wzdłuż przerywanej linii. Dziurkacz przykładaj po stronie **szerszego marginesu**
   (18 mm: lewa strona przodu, prawa strona tyłu).
   Kolorowa zakładka przy krawędzi kartki może być częściowo obcięta przez drukarkę (margines, którego drukarka
   nie zadrukowuje) – to normalne.

Drukarka bez druku dwustronnego: **Drukuj przody** → odwróć stos (obracając po krótszej krawędzi) → **Drukuj tyły**.

Na iPhonie (Safari) okno druku bywa kapryśne – czasem trzeba dotknąć przycisku drugi raz; wygodniej wydrukować
z komputera lub zapisać PDF.

Po wydruku kliknij **Oznacz jako wydrukowane**. Gdy później dodasz przepisy, wybierz **Tylko nowe** – wydrukujesz
tylko nowe i zmienione kartki (spis treści jest zawsze z całego segregatora, więc wydrukuj go ponownie).

## Gotowanie z telefonu

Na ekranie przepisu przycisk **Gotuj** otwiera tryb gotowania: jeden krok na ekranie, duży tekst.

- **Kroki:** przyciski Dalej / Wstecz, przesunięcie palcem w bok albo strzałki na klawiaturze. **A− / A+** zmieniają
  wielkość tekstu (aplikacja pamięta wybór).
- **Składniki i porcje:** przycisk „Składniki” otwiera listę z odhaczaniem. Liczbę porcji można zmienić także
  na ekranie przepisu – ilości przeliczają się na bieżąco, a zapisany przepis się nie zmienia. Odmieniane są
  popularne miary (szklanka, łyżka, łyżeczka…), inne słowa zostają bez zmian. Przepis bez porcji ma mnożnik × 1 / × 2 / × 3.
- **Minutniki:** jeśli krok zawiera czas („gotować 15 minut”), pojawia się przycisk z minutnikiem (kilka czasów =
  kilka przycisków). Minutniki działają przy otwartej aplikacji; po upływie czasu pojawia się komunikat i dźwięk.
- **Ekran nie gaśnie** w czasie gotowania na nowszych telefonach; na starszych aplikacja pokazuje o tym informację.

## Kopia zapasowa

Menu → **Pobierz kopię przepisów** zapisuje dwa pliki: `kopia-przepisow-RRRR-MM-DD.csv` (do Excela i Arkuszy Google,
separator `;`, polskie znaki) oraz `.json` (pełne dane). Zdjęcia zostają na Dysku Google. PDF całego segregatora
przygotujesz w ekranie **Druk**. Przeglądarka może zapytać o zgodę na pobranie 2 plików naraz – trzeba
ją wyrazić, inaczej zapisze się tylko pierwszy plik.

## Konfiguracja Google Cloud (jednorazowo)

1. Wejdź na https://console.cloud.google.com/ i utwórz projekt, np. `ksiazka-kucharska`.
2. **Interfejsy API i usługi → Biblioteka** – włącz: **Google Drive API**, **Google Sheets API**, **Cloud Vision API**.
3. **Płatności** – Cloud Vision wymaga podpiętego konta rozliczeniowego (karta), nawet w darmowym limicie
   (pierwsze 1000 zdjęć miesięcznie bez opłat; sprawdź aktualny cennik Cloud Vision).
   - **Płatności → Budżety i alerty**: utwórz budżet np. 10 zł/mies. z alertem e-mail.
   - **Interfejsy API i usługi → Cloud Vision API → Limity**: ustaw limit żądań na dzień, np. **100**.
4. **Ekran zgody OAuth** (Google Auth Platform):
   - typ użytkownika **Zewnętrzny**, nazwa aplikacji i Twój e-mail,
   - **Dostęp do danych → Dodaj zakresy**: `.../auth/drive` oraz `.../auth/cloud-vision`,
   - **Odbiorcy → Użytkownicy testowi**: dodaj konta Google wszystkich osób z rodziny, które będą dodawać przepisy,
   - zostaw tryb **Testowanie**. Przy logowaniu Google pokaże ostrzeżenie o niezweryfikowanej aplikacji:
     **Zaawansowane → Przejdź do…** – to normalne dla prywatnej aplikacji.
5. **Klienci → Utwórz klienta** (Identyfikator klienta OAuth):
   - typ **Aplikacja internetowa**,
   - **Autoryzowane źródła JavaScript**: `https://gskorupski.github.io` oraz `http://localhost:5173`.
6. Skopiuj **identyfikator klienta** (kończy się na `.apps.googleusercontent.com`). Nie jest tajny – i tak trafia
   do kodu strony. „Client secret” nie jest potrzebny.

### Plan B dla Cloud Vision (tylko jeśli odczyt zwraca błąd uprawnień)

Domyślnie Vision jest wywoływane tokenem zalogowanej osoby. Jeśli Google odmówi (np. błąd o projekcie
rozliczeniowym), utwórz **klucz API** (Dane logowania → Utwórz → Klucz API) z ograniczeniami:
**Witryny HTTP** = `https://gskorupski.github.io/*`, **Ograniczenia API** = tylko Cloud Vision API,
i dodaj go jako zmienną repo `VITE_VISION_API_KEY`. Klucz będzie widoczny w kodzie strony, dlatego
limit dzienny z punktu 3 jest wtedy obowiązkowy.

## Udostępnienie rodzinie

1. Na Dysku udostępnij folder „Rodzinne przepisy Skorupskich” każdej osobie z prawem **Edytujący**.
2. Dodaj ich konta jako **użytkowników testowych** (punkt 4 powyżej).
3. Wyślij link do aplikacji. Na telefonie: menu przeglądarki → **Dodaj do ekranu głównego**.

## Konfiguracja GitHuba (jednorazowo)

1. **Settings → General → Danger Zone → Change visibility → Public** (GitHub Pages za darmo wymaga publicznego repo).
   Przepisy i zdjęcia nie są w repo – leżą na Dysku, więc publiczny jest tylko kod.
2. **Settings → Pages → Source: GitHub Actions**.
3. **Settings → Secrets and variables → Actions → Variables → New repository variable**:
   - `VITE_GOOGLE_CLIENT_ID` = identyfikator klienta z punktu 6,
   - opcjonalnie `VITE_DRIVE_FOLDER_ID` (inny folder) i `VITE_VISION_API_KEY` (plan B).

Każdy merge do `main` publikuje aplikację na GitHub Pages (`.github/workflows/deploy.yml`).
Pull requesty są sprawdzane buildem (`ci.yml`).

## Praca lokalna (opcjonalnie)

```bash
cp .env.example .env.local   # wpisz VITE_GOOGLE_CLIENT_ID
npm install
npm run dev                  # http://localhost:5173/ksiazka-kucharska-app/  (demo: dopisz ?demo)
```

## Testy

```bash
npm test                                   # testy jednostkowe (Vitest)
npm run build && npx vite preview --port 4173 &
node scripts/e2e-demo.cjs /tmp/e2e         # test e2e w trybie demo (Playwright, iPhone 13); wypisuje OK
node scripts/e2e-druk.cjs /tmp/e2e3        # test e2e druku (ekran Druk, PDF A4); wypisuje OK
node scripts/e2e-wygoda.cjs /tmp/e2e4      # test e2e etapu 4 (porcje, gotowanie, minutniki, kopia); wypisuje OK
```

Test e2e zapisuje zrzuty ekranu `e2e-*.png` do podanego katalogu. Wymaga zainstalowanego Playwrighta
(`npm i -D playwright` lub globalnie) i nie działa w CI.

## Struktura

```
src/
  backend/      auth.js (logowanie Google), google.js (arkusz, Dysk, Vision), demo.js (tryb demo)
  components/   lista, widok przepisu, kreator dodawania, przypisywanie linii z OCR, zdjęcia
  styles/       tokeny, podstawy, lista, kartka przepisu, kreator (styl „Zeszyt babci”)
  lib/          model przepisu (pola wg schema.org/Recipe), podział tekstu z OCR, zmniejszanie zdjęć
scripts/        testy e2e (demo, druk, wygoda)
docs/PLAN.md    plan, decyzje, etapy
```

## Technologia

React + Vite, vite-plugin-pwa, Google Identity Services, Google Sheets API v4, Google Drive API v3,
Google Cloud Vision (`DOCUMENT_TEXT_DETECTION`). Hosting: GitHub Pages + GitHub Actions.

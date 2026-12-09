# Etap 4 – wygoda: tryb gotowania, minutniki, porcje, kopia (projekt)

> Status: **zaakceptowany 9 grudnia 2026** („Robimy etap 4”). Plan: `docs/superpowers/plans/2026-12-09-etap-4-wygoda.md`.

## Cel

Ułatwić **gotowanie z telefonu** (rodzice w kuchni) i dać **spokój o dane** – bez serwera i bez kosztów.

## A. Tryb gotowania

- Na kartce przepisu duży przycisk **„Gotuj”** → ekran `#/gotuj/<id>` na cały ekran telefonu, duża czcionka.
- **Ekran nie gaśnie** (Screen Wake Lock API; ponowne włączenie po powrocie do karty). Gdy przeglądarka tego nie wspiera – tryb działa, z dyskretną informacją „ekran może się wygaszać”.
- **Kroki jeden po drugim**: „Krok 2 z 5”, duże przyciski **Wstecz / Dalej**, przesunięcie palcem w lewo/prawo; ostatni krok → „Smacznego!” i powrót do przepisu.
- **Składniki**: przycisk otwierający panel z listą do odhaczania (stan zachowany w trakcie gotowania).
- **A− / A+**: wielkość czcionki (kilka poziomów), zapamiętana na telefonie.
- Przycisk **„Zakończ”** wraca do przepisu.

## B. Minutniki

- Aplikacja rozpoznaje czas w kroku: liczby z jednostką (minuta/min, godzina/godz/h, sekunda/sek), ułamki dziesiętne z przecinkiem („1,5 h”), zakresy („2–3 minuty” → **krótszy**), słowa „pół godziny”, „półtorej godziny”, „kwadrans”.
- Przy rozpoznanym czasie przycisk **„▶ 40 min”**; kilka minutników naraz; pasek odliczania u góry trybu gotowania (pauza / usuń).
- Koniec: **dźwięk i wibracja** (gdzie dostępne) + wyraźny komunikat „Minął czas: …”.
- Działa, gdy aplikacja jest otwarta (ekran i tak nie gaśnie w trybie gotowania).

## C. Przeliczanie porcji

- Na kartce przepisu (ekran) i w trybie gotowania: **„Porcje: 4 [−] [+]”**; bez podanych porcji: **„× 1 / × 2 / × 3”**.
- Przeliczana jest **pierwsza ilość** w linii składnika: liczby, ułamki („1/2”, „½”, „1 1/2”), przecinek dziesiętny, zakresy („2–3”), słowa „pół”, „ćwierć”, „półtorej”.
- Zaokrąglenie po kuchennemu: gramy i mililitry do 10 (poniżej 100 – do 5), dag do 1, pozostałe do ¼ (zapis ułamkami: ¼, ½, ¾, 1½).
- **Odmiana popularnych miar** (szklanka/szklanki/szklanek, łyżka, łyżeczka, kostka, puszka, opakowanie, ząbek, plaster, garść, słoik, jajko): po przeliczeniu właściwa forma. Inne słowa bez zmian.
- Linie bez ilości („sól do smaku”, „szczypta pieprzu”) bez zmian.
- Przeliczenie tylko na ekranie – **arkusz i wydruk bez zmian**.

## E. Kopia zapasowa

- W menu **„Pobierz kopię przepisów”** → dwa pliki z datą w nazwie:
  - **CSV** (separator `;`, UTF-8 z BOM – poprawnie otwiera się w polskim Excelu i w Arkuszach Google), kolumny jak w arkuszu;
  - **JSON** z pełnymi danymi.
- Zdjęcia zostają na Dysku (kopia zawiera ich identyfikatory). Cały segregator jako PDF – przyciskiem w „Segregatorze”.

## Poza zakresem

AI do porządkowania przepisów, przywracanie z kopii, powiadomienia minutników przy zamkniętej aplikacji, przeliczanie w wydruku.

## Jak sprawdzimy, że gotowe

- Testy jednostkowe: rozpoznawanie czasu, przeliczanie i odmiana miar, CSV/JSON.
- Test e2e (demo, iPhone): przepis → „Gotuj” → kroki Dalej/Wstecz i przesunięcie → panel składników z odhaczaniem → minutnik (przyspieszony zegar) kończy się komunikatem → A+/A− → „Zakończ”; porcje 4→8 zmieniają ilości; pobranie kopii zwraca dwa pliki o poprawnej treści; e2e-demo i e2e-druk dalej OK.
- Ręcznie (właściciel): czy ekran nie gaśnie na jego telefonie.

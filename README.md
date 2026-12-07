# 🍲 Książka kucharska

Aplikacja do przepisów. Działa na **GitHub Pages**, a przepisy zapisuje w **arkuszu Google na Twoim Dysku Google**.

Adres aplikacji: https://gskorupski.github.io/ksiazka-kucharska-app/

## Jak to działa

- Logujesz się kontem Google. Aplikacja szuka arkusza **„Książka kucharska – baza”** w folderze
  [„Rodzinne przepisy Skorupskich” na Dysku](https://drive.google.com/drive/folders/1Y6uXxNSCWfxfHDgVfBthRuu_t8Ms7ZjR),
  a jeśli go tam nie ma, tworzy go (z zakładką `Przepisy`).
- Każdy przepis to jeden wiersz arkusza. Możesz go też przeglądać i poprawiać bezpośrednio w Google Sheets.
- Folder można zmienić zmienną `VITE_DRIVE_FOLDER_ID` (zmienna repo w GitHub Actions albo `.env.local`).
- Żeby zapisywać w istniejącym folderze, aplikacja prosi o zakres `drive` (dostęp do Dysku). Korzysta z niego
  tylko do tego jednego folderu i arkusza, a token żyje wyłącznie w otwartej karcie przeglądarki (ok. 1 godziny).
- Nie ma żadnego serwera: wszystko działa w przeglądarce, a dane trafiają prosto z przeglądarki na Twój Dysk.

## Konfiguracja Google (jednorazowo)

1. Wejdź na https://console.cloud.google.com/ i utwórz projekt, np. `ksiazka-kucharska`.
2. **Interfejsy API i usługi → Biblioteka**: włącz **Google Sheets API** i **Google Drive API**.
3. **Ekran zgody OAuth** (Google Auth Platform):
   - typ użytkownika: **Zewnętrzny**,
   - wpisz nazwę aplikacji i swój e-mail,
   - w **Odbiorcy / Użytkownicy testowi** dodaj konta Google, które mają korzystać z aplikacji,
   - zostaw aplikację w trybie **Testowanie**. Zakres `drive` jest „ograniczony”, więc przy logowaniu Google pokaże
     ostrzeżenie o niezweryfikowanej aplikacji: kliknij **Zaawansowane → Przejdź do …**. To normalne dla prywatnej aplikacji.
4. **Dane logowania → Utwórz dane logowania → Identyfikator klienta OAuth**:
   - typ: **Aplikacja internetowa**,
   - **Autoryzowane źródła JavaScript**: `https://gskorupski.github.io` oraz `http://localhost:5173` (do pracy lokalnej).
5. Skopiuj **identyfikator klienta** (kończy się na `.apps.googleusercontent.com`).

Identyfikator klienta nie jest tajny, bo i tak trafia do kodu strony w przeglądarce. Nie potrzebujesz żadnego „client secret”.

## Konfiguracja GitHuba (jednorazowo)

1. **Settings → Secrets and variables → Actions → zakładka Variables → New repository variable**:
   nazwa `VITE_GOOGLE_CLIENT_ID`, wartość: identyfikator klienta z kroku 5.
   (Opcjonalnie `VITE_DRIVE_FOLDER_ID`, jeśli arkusz ma leżeć w innym folderze.)
2. **Settings → Pages → Source**: **GitHub Actions**.

Każdy push do `main` buduje aplikację i publikuje ją na GitHub Pages (workflow `.github/workflows/deploy.yml`).
Pull requesty są sprawdzane buildem (workflow `ci.yml`).

## Praca lokalna (opcjonalnie)

```bash
cp .env.example .env.local   # wpisz VITE_GOOGLE_CLIENT_ID
npm install
npm run dev
```

## Technologia

React 19 + Vite, Google Identity Services, Google Sheets API v4, Google Drive API v3.

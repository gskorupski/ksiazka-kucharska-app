// Test e2e trybu demo (Playwright, iPhone 13). Nie jest uruchamiany w CI.
// Użycie: npx vite preview --port 4173 &  node scripts/e2e-demo.cjs <katalog-zrzutów> [adres-demo]
const { chromium, devices } = require('playwright')
const fs = require('fs')
const path = require('path')

const shots = path.resolve(process.argv[2] || 'e2e-shots')
const url = process.argv[3] || 'http://localhost:4173/ksiazka-kucharska-app/?demo'
fs.mkdirSync(shots, { recursive: true })

const failures = []
const check = (cond, msg) => { if (!cond) failures.push(msg) }

async function noHorizontalScroll(page, label) {
  const { w, vw } = await page.evaluate(() => ({ w: document.documentElement.scrollWidth, vw: window.innerWidth }))
  check(w <= vw, `${label}: poziome przewijanie (scrollWidth=${w} > szerokość okna ${vw})`)
}

;(async () => {
  const browser = await chromium.launch()
  try {
    // Mały obrazek na zdjęcie: renderujemy stronę i robimy zrzut.
    const photoPath = path.join(shots, 'e2e-input-photo.png')
    const maker = await browser.newPage({ viewport: { width: 640, height: 480 } })
    await maker.setContent('<body style="margin:0;background:#fffdf5;font:48px serif;padding:40px">Barszcz czerwony<br>1 kg buraków</body>')
    await maker.screenshot({ path: photoPath })
    await maker.close()

    const context = await browser.newContext({ ...devices['iPhone 13'] })
    const page = await context.newPage()
    const consoleErrors = []
    page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()) })
    page.on('pageerror', (e) => consoleErrors.push(String(e)))
    page.on('dialog', (d) => d.accept())

    await page.goto(url)
    await page.evaluate(() => localStorage.clear())
    await page.goto(url)

    // Lista
    await page.getByRole('button', { name: /Dodaj przepis/ }).waitFor()
    await page.screenshot({ path: path.join(shots, 'e2e-1-lista.png') })
    check(await page.locator('.card').count() >= 4, 'lista: oczekiwano przynajmniej 4 karteczek z przykładowych danych')
    await noHorizontalScroll(page, 'lista')

    // Pusty wynik wyszukiwania
    await page.getByRole('searchbox').fill('zzzzzz')
    check(await page.getByText('Nic nie znaleziono').isVisible(), 'lista: brak komunikatu „Nic nie znaleziono”')
    await page.getByRole('button', { name: 'Wyczyść filtry' }).click()
    check(await page.locator('.card').count() >= 4, 'lista: „Wyczyść filtry” nie przywróciło listy')

    // Przepis z bardzo długą nazwą i składnikiem (375 px)
    await page.setViewportSize({ width: 375, height: 800 })
    await page.locator('.card', { hasText: 'Tradycyjna wigilijna' }).click()
    await page.locator('.sheet-title').waitFor()
    await noHorizontalScroll(page, 'przepis z długą nazwą')
    await page.screenshot({ path: path.join(shots, 'e2e-long.png') })
    await page.getByRole('button', { name: /Lista/ }).click()

    // Nowy przepis
    await page.getByRole('button', { name: /Dodaj przepis/ }).click()
    await page.locator('input[type=file]').first().setInputFiles(photoPath)
    await page.locator('.thumb').waitFor()
    await page.locator('.wizard-foot').getByRole('button', { name: 'Dalej' }).click()
    await page.locator('.big-action', { hasText: 'Odczytaj tekst ze zdjęcia' }).click()
    await page.locator('.assigner').waitFor()
    await page.screenshot({ path: path.join(shots, 'e2e-2-przypisywanie.png') })
    await page.locator('.assigner .row-actions').getByRole('button', { name: 'Wstaw do pól' }).click()
    check((await page.getByLabel('Nazwa przepisu').inputValue()).includes('Barszcz'), 'kreator: nazwa nie została wstawiona')

    await page.locator('.wizard-foot').getByRole('button', { name: 'Dalej' }).click()
    await page.getByRole('button', { name: 'Zupy', exact: true }).click()
    await page.getByRole('button', { name: 'Babcia Celinka', exact: true }).click()
    await page.screenshot({ path: path.join(shots, 'e2e-3-szczegoly.png') })
    await page.locator('.wizard-foot').getByRole('button', { name: 'Dalej' }).click()
    await page.locator('.preview-sheet').waitFor()
    await page.screenshot({ path: path.join(shots, 'e2e-4-podglad.png'), fullPage: true })
    await page.locator('.wizard-foot').getByRole('button', { name: 'Zapisz' }).click()

    // Kartka z numerem rozdziału
    await page.waitForURL(/#\/przepis\//)
    await page.locator('.recipe .sheet-eyebrow').waitFor()
    const eyebrow = (await page.locator('.recipe .sheet-eyebrow').innerText()).trim()
    check(/^ZUPY · \d{2}$/.test(eyebrow), `kartka: etykieta rozdziału „${eyebrow}” (oczekiwano „ZUPY · NN”)`)
    await noHorizontalScroll(page, 'kartka nowego przepisu')

    // Odhaczanie składnika
    const first = page.locator('[role=checkbox]').first()
    await first.click()
    check((await first.getAttribute('aria-checked')) === 'true', 'kartka: składnik nie został odhaczony')
    await page.screenshot({ path: path.join(shots, 'e2e-5-kartka.png') })

    // Powrót na listę
    await page.getByRole('button', { name: /Lista/ }).click()
    await page.locator('.card', { hasText: 'Barszcz' }).waitFor()
    check(await page.locator('.card-label', { hasText: /^ZUPY · \d{2}$/ }).count() >= 1, 'lista: brak etykiety z numerem')
    await noHorizontalScroll(page, 'lista po zapisie')

    check(consoleErrors.length === 0, `błędy konsoli: ${consoleErrors.join(' | ')}`)
    await context.close()
  } catch (e) {
    failures.push(`wyjątek: ${e.message.split('\n')[0]}`)
  } finally {
    await browser.close()
  }
  if (failures.length) {
    console.log('BŁĘDY:\n- ' + failures.join('\n- '))
    process.exit(1)
  }
  console.log('OK')
})()

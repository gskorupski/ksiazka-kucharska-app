// Zrzuty ekranu etapu 2 do opisu pull requesta (iPhone 13).
// Użycie: npx vite preview --port 4173 &  node scripts/zrzuty-etap-2.cjs [katalog]
const { chromium, devices } = require('playwright')
const fs = require('fs')
const path = require('path')

const out = path.resolve(process.argv[2] || 'docs/zrzuty/etap-2')
const base = process.argv[3] || 'http://localhost:4173/ksiazka-kucharska-app/'
fs.mkdirSync(out, { recursive: true })
const shot = (page, name, opts = {}) => page.screenshot({ path: path.join(out, name), ...opts })

;(async () => {
  const browser = await chromium.launch()
  try {
    const photoPath = path.join(require('os').tmpdir(), 'zrzuty-input-photo.png')
    const maker = await browser.newPage({ viewport: { width: 640, height: 480 } })
    await maker.setContent('<body style="margin:0;background:#fffdf5;font:48px serif;padding:40px">Barszcz czerwony<br>1 kg buraków</body>')
    await maker.screenshot({ path: photoPath })
    await maker.close()

    const context = await browser.newContext({ ...devices['iPhone 13'] })
    const page = await context.newPage()
    await page.goto(base)
    await page.evaluate(() => localStorage.clear())
    await page.goto(base)
    await page.getByRole('link', { name: /wersję demo/ }).waitFor()
    await page.evaluate(() => document.fonts.ready)
    await shot(page, '01-logowanie.png')

    await page.goto(base + '?demo')
    await page.getByRole('button', { name: /Dodaj przepis/ }).waitFor()
    await page.evaluate(() => document.fonts.ready)
    await shot(page, '02-lista.png')

    await page.locator('.card').first().click()
    await page.locator('.sheet-title').waitFor()
    await shot(page, '03-przepis.png')
    await page.getByRole('button', { name: /Lista/ }).click()

    await page.getByRole('button', { name: /Dodaj przepis/ }).click()
    await page.locator('input[type=file]').first().setInputFiles(photoPath)
    await page.locator('.thumb').waitFor()
    await page.locator('.wizard-foot').getByRole('button', { name: 'Dalej' }).click()
    await page.locator('.big-action', { hasText: 'Odczytaj tekst ze zdjęcia' }).click()
    await page.locator('.assigner').waitFor()
    await shot(page, '04-kreator-odczyt.png')
    await page.locator('.assigner .row-actions').getByRole('button', { name: 'Wstaw do pól' }).click()
    await page.locator('.wizard-foot').getByRole('button', { name: 'Dalej' }).click()
    await page.getByRole('button', { name: 'Zupy', exact: true }).click()
    await page.locator('.wizard-foot').getByRole('button', { name: 'Dalej' }).click()
    await page.locator('.preview-sheet').waitFor()
    await page.locator('.preview-h').scrollIntoViewIfNeeded()
    await shot(page, '05-kreator-podglad.png')

    await page.goto(base + '?demo')
    await page.setViewportSize({ width: 375, height: 800 })
    await page.locator('.card', { hasText: 'Tradycyjna wigilijna' }).click()
    await page.locator('.sheet-title').waitFor()
    await shot(page, '06-dlugi-przepis-375.png')
    await context.close()
  } finally {
    await browser.close()
  }
  console.log('OK')
})()

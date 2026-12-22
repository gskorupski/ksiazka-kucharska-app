// Test e2e druku segregatora (Playwright, tryb demo). Nie jest uruchamiany w CI.
// Użycie: npx vite preview --port 4173 &  node scripts/e2e-druk.cjs <katalog-zrzutów> [adres-demo]
// Zrzuty (01–06) trafiają do <katalog-zrzutów> (do docs/zrzuty/etap-3/).
const { chromium, devices } = require('playwright')
const fs = require('fs')
const path = require('path')

const shots = path.resolve(process.argv[2] || 'e2e-druk-shots')
const url = process.argv[3] || 'http://localhost:4173/ksiazka-kucharska-app/?demo'
fs.mkdirSync(shots, { recursive: true })

const failures = []
const check = (cond, msg) => { if (!cond) failures.push(msg) }
const shot = (name) => path.join(shots, name)

async function openDruk(page) {
  await page.locator('summary[aria-label="Menu"]').click()
  await page.getByRole('link', { name: 'Druk', exact: true }).click()
  await page.getByRole('heading', { name: 'Druk', exact: true }).waitFor()
}

;(async () => {
  const browser = await chromium.launch()
  try {
    // Zdjęcie potrawy: prawdziwy PNG (kolorowy gradient z napisem).
    const photoPath = shot('e2e-input-dish.png')
    const maker = await browser.newPage({ viewport: { width: 800, height: 600 } })
    await maker.setContent('<body style="margin:0;width:800px;height:600px;background:linear-gradient(135deg,#b3261e,#e8a33d);font:64px serif;color:#fff;display:flex;align-items:center;justify-content:center">Barszcz</body>')
    await maker.screenshot({ path: photoPath })
    await maker.close()

    const context = await browser.newContext({ viewport: { width: 1000, height: 900 } })
    const page = await context.newPage()
    const consoleErrors = []
    page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()) })
    page.on('pageerror', (e) => consoleErrors.push(String(e)))
    page.on('dialog', (d) => d.accept())

    await page.goto(url)
    await page.evaluate(() => localStorage.clear())
    await page.goto(url)
    await page.getByRole('button', { name: /Dodaj przepis/ }).waitFor()

    // Skrajnie długi przepis (25 składników × ~80 znaków, 12 kroków × ~170 znaków) – tylko w tej sesji testu.
    // Ma dostać ostrzeżenie „za długi”, a żadna kartka nie może być przepełniona bez ostrzeżenia.
    const EXTREME = 'Ekstremalnie długi pasztet'
    const extremeIngr = Array.from({ length: 25 }, (_, i) =>
      `${i + 1} dag składnika numer ${i + 1}, starannie odmierzonego i przesianego dzień wcześniej`.padEnd(80, '.').slice(0, 80))
    const extremeSteps = Array.from({ length: 12 }, (_, i) =>
      `Krok ${i + 1}: bardzo dokładnie wymieszać wszystkie przygotowane składniki, odstawić na kilkanaście minut w chłodne miejsce i powoli dodawać kolejne porcje, aż masa będzie gładka.`.padEnd(170, '.').slice(0, 170))
    await page.getByRole('button', { name: /Dodaj przepis/ }).click()
    await page.locator('.wizard-foot').getByRole('button', { name: 'Dalej' }).click()
    await page.getByLabel('Nazwa przepisu').fill(EXTREME)
    await page.getByLabel(/Składniki/).fill(extremeIngr.join('\n'))
    await page.getByLabel(/Przygotowanie/).fill(extremeSteps.join('\n'))
    await page.locator('.wizard-foot').getByRole('button', { name: 'Dalej' }).click()
    await page.getByRole('button', { name: 'Zupy', exact: true }).click()
    await page.getByRole('button', { name: 'Babcia Celinka', exact: true }).click()
    await page.getByRole('button', { name: 'Gotowy do książki' }).click()
    await page.locator('.wizard-foot').getByRole('button', { name: 'Dalej' }).click()
    await page.locator('.wizard-foot').getByRole('button', { name: 'Zapisz' }).click()
    await page.waitForURL(/#\/przepis\//)
    await page.goto(url)
    await page.getByRole('button', { name: /Dodaj przepis/ }).waitFor()

    // Przepis ze zdjęciem potrawy (tył z polaroidem) – w tej samej sesji strony (zdjęcia demo żyją w pamięci).
    await page.getByRole('button', { name: /Dodaj przepis/ }).click()
    await page.locator('.wizard-foot').getByRole('button', { name: 'Dalej' }).click()
    await page.getByLabel('Nazwa przepisu').fill('Barszcz ze zdjęciem')
    await page.getByLabel(/Składniki/).fill('1 kg buraków\n2 l bulionu\nsól')
    await page.getByLabel(/Przygotowanie/).fill('Buraki zetrzeć.\nZalać bulionem i gotować 40 minut.')
    await page.locator('.wizard-foot').getByRole('button', { name: 'Dalej' }).click()
    await page.getByRole('button', { name: 'Zupy', exact: true }).click()
    await page.getByRole('button', { name: 'Babcia Celinka', exact: true }).click()
    await page.getByRole('button', { name: 'Gotowy do książki' }).click()
    await page.locator('.wizard-foot').getByRole('button', { name: 'Dalej' }).click()
    await page.locator('input[type=file]').first().setInputFiles(photoPath)
    await page.locator('.thumb').waitFor()
    await page.locator('.wizard-foot').getByRole('button', { name: 'Zapisz' }).click()
    await page.waitForURL(/#\/przepis\//)

    await openDruk(page)
    check((await page.locator('input[name=mode]:checked').evaluate((e) => e.parentElement.textContent)).includes('Wszystko'), 'segregator: domyślny tryb to nie „Wszystko”')
    const blanks = page.getByLabel(/Puste kartki/)
    check((await blanks.inputValue()) === '2', 'segregator: domyślnie 2 puste kartki')
    // Pole liczby można wyczyścić podczas edycji; po wyjściu z pola wraca 0–20.
    await blanks.fill('')
    check((await blanks.inputValue()) === '', 'puste kartki: nie da się wyczyścić pola')
    await blanks.fill('99')
    await blanks.blur()
    check((await blanks.inputValue()) === '20', 'puste kartki: brak ograniczenia do 20 po wyjściu z pola')
    await blanks.fill('')
    await blanks.blur()
    check((await blanks.inputValue()) === '0', 'puste kartki: puste pole nie wraca do 0 po wyjściu')
    await blanks.fill('2')
    await blanks.blur()

    // Czekamy na dopasowanie kartek (przyciski druku odblokowane) i na zdjęcia.
    await page.getByRole('button', { name: 'Drukuj przody' }).waitFor()
    await page.waitForFunction(() => {
      const b = [...document.querySelectorAll('.binder-actions button')].find((x) => /Drukuj przody/.test(x.textContent))
      return b && !b.disabled
    }, null, { timeout: 15000 })
    await page.waitForFunction(() => [...document.querySelectorAll('.print-area img')].every((i) => i.complete))

    // Liczba arkuszy = ceil(kartki / 2).
    const frontCards = await page.locator('.print-area .page-wrap.front .sheet-half').count()
    const expectedSheets = Math.ceil(frontCards / 2)
    const groups = await page.locator('.print-area .sheet-group').count()
    const summary = (await page.locator('.binder-summary').innerText()).replace(/\s+/g, ' ')
    const m = summary.match(/(\d+) arkusz\S* A4 \((\d+) /)
    check(m && Number(m[1]) === expectedSheets, `arkusze: napis „${summary}”, oczekiwano ${expectedSheets}`)
    check(groups === expectedSheets, `arkusze: ${groups} grup w DOM, oczekiwano ${expectedSheets}`)
    check(frontCards === 2 * expectedSheets, `arkusze: ${frontCards} kartek przodu (powinno być parzyście, uzupełnione pustą)`)

    // Ostrzeżenia: długi seed ma przenieść przygotowanie na tył.
    const warnText = (await page.locator('.binder-warn').innerText().catch(() => '')) || ''
    check(/Wielki tort weselny.*przeniesione na tył/.test(warnText), `ostrzeżenie: brak „przeniesione na tył” dla Wielkiego tortu (${warnText.replace(/\s+/g, ' ')})`)
    const tooLongNames = [...warnText.matchAll(/„([^”]+)” – przepis za długi/g)].map((x) => x[1])
    check(tooLongNames.includes(EXTREME), `ostrzeżenie: brak „za długi” dla „${EXTREME}” (${warnText.replace(/\s+/g, ' ')})`)

    // Przepis bez zdjęcia, historii, porcji, czasu i autora: bez pustych etykiet/nagłówków, na tyle pieczątka.
    const minimal = await page.evaluate(() => {
      const halves = (side) => [...document.querySelectorAll(`.print-area .page-wrap.${side} .sheet-half[data-recipe="demo-minimal"]`)]
      const [front] = halves('front')
      const [back] = halves('back')
      if (!front || !back) return { missing: true }
      const problems = []
      for (const [name, el] of [['przód', front], ['tył', back]]) {
        const text = el.innerText
        for (const word of ['Porcje', 'Czas', 'Historia', 'Autor']) if (text.includes(word)) problems.push(`${name}: „${word}”`)
        for (const h of el.querySelectorAll('h1, h2, h3, .card-h, .card-eyebrow, .card-sign, .card-meta, .card-meta li, figcaption')) {
          if (!h.textContent.trim()) problems.push(`${name}: pusty ${h.className || h.tagName}`)
        }
        for (const sec of el.querySelectorAll('.card-section')) {
          if (sec.classList.contains('notes-block')) continue
          if (!sec.querySelector('li, p')) problems.push(`${name}: sekcja „${sec.querySelector('.card-h')?.textContent}” bez treści`)
        }
      }
      return { problems, seal: Boolean(back.querySelector('.seal')), polaroid: Boolean(back.querySelector('.card-polaroid')) }
    })
    check(!minimal.missing, 'demo-minimal: brak kartki w podglądzie')
    check(!minimal.problems?.length, `demo-minimal: puste etykiety/nagłówki: ${(minimal.problems || []).join(' | ')}`)
    check(minimal.seal && !minimal.polaroid, 'demo-minimal: tył bez pieczątki')

    // Tył przepisu ze zdjęciem: polaroid z wczytanym obrazem.
    const photoBack = page.locator('.print-area .page-wrap.back .card-a5.back', { has: page.locator('.card-polaroid') }).first()
    check((await photoBack.count()) === 1, 'polaroid: brak tyłu ze zdjęciem')
    const nat = await photoBack.locator('img.card-polaroid-img').evaluate((i) => i.naturalWidth).catch(() => 0)
    check(nat > 0, 'polaroid: obraz nie wczytany (naturalWidth = 0)')
    await photoBack.screenshot({ path: shot('05-tyl-z-polaroidem.png') })

    // Pusta kartka (przód)
    await page.locator('.print-area .card-a5', { has: page.locator('.blank-label') }).first().screenshot({ path: shot('06-pusta-kartka.png') })

    // Podgląd jednego arkusza (przody i tyły) na ekranie desktop
    const photoGroup = page.locator('.print-area .sheet-group', { has: page.locator('.card-polaroid') }).first()
    await page.addStyleTag({ content: '.topbar { position: static !important; }' }) // lepki pasek nie zasłania zrzutu
    await photoGroup.scrollIntoViewIfNeeded()
    await photoGroup.screenshot({ path: shot('02-podglad-arkusza.png') })
    const photoGroupIdx = await page.evaluate(() => [...document.querySelectorAll('.print-area .sheet-group')].findIndex((g) => g.querySelector('.card-polaroid')))

    // PDF A4 poziomo: 2 strony na arkusz
    await page.emulateMedia({ media: 'print' })

    // W druku (zoom 1): żadna kartka nie jest przepełniona, poza przepisami z ostrzeżeniem „za długi”.
    const overflowing = await page.evaluate(() =>
      [...document.querySelectorAll('.print-area .sheet-half')]
        .filter((h) => [...h.querySelectorAll('.card-content')].some((c) => c.scrollHeight > c.clientHeight + 1))
        .map((h) => {
          const id = h.dataset.recipe
          const front = id && document.querySelector(`.print-area .page-wrap.front .sheet-half[data-recipe="${CSS.escape(id)}"] .card-title`)
          return front?.textContent?.trim() || h.querySelector('.card-title')?.textContent?.trim() || `(bez tytułu, ${h.closest('.page-wrap').className})`
        }))
    const unexplained = overflowing.filter((t) => !tooLongNames.some((n) => t.includes(n)))
    check(unexplained.length === 0, `przepełnione kartki bez ostrzeżenia (druk): ${unexplained.join(' | ')}`)
    const pdf = await page.pdf({ format: 'A4', landscape: true, printBackground: true })
    const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length
    check(pages === 2 * expectedSheets, `PDF: ${pages} stron, oczekiwano ${2 * expectedSheets}`)
    fs.writeFileSync(shot('druk.pdf'), pdf)

    // Układ pionowy: jedna kartka na stronie A4, po 2 strony (przód, tył) na kartkę; wybór zapamiętany.
    await page.emulateMedia({ media: 'screen' })
    await page.getByLabel(/1 kartka na stronie/).check()
    const singleCards = await page.locator('.print-area .page-wrap.front .sheet-half').count()
    await page.screenshot({ path: shot('07-uklad-pionowy.png') })
    await page.emulateMedia({ media: 'print' })
    const single = await page.pdf({ preferCSSPageSize: true, printBackground: true })
    const singlePages = (single.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length
    check(singlePages === 2 * singleCards, `PDF pionowy: ${singlePages} stron, oczekiwano ${2 * singleCards}`)
    const boxes = [...single.toString('latin1').matchAll(/\/MediaBox\s*\[\s*0 0 ([\d.]+) ([\d.]+)/g)]
    check(boxes.length > 0 && boxes.every((b) => Number(b[1]) < Number(b[2])), 'PDF pionowy: strona nie jest pionowa')
    check((await page.evaluate(() => localStorage.getItem('kk.printLayout'))) === 'single', 'układ: wybór nie został zapamiętany')
    fs.writeFileSync(shot('druk-pionowo.pdf'), single)
    await page.emulateMedia({ media: 'screen' })
    await page.getByLabel(/2 kartki A5 na stronie/).check()
    await page.emulateMedia({ media: 'print' })

    // „Zrzuty” stron PDF: arkusz 297×210 mm w druku (96 dpi: 1123×794)
    await page.setViewportSize({ width: 1123, height: 794 })
    const sheetsEl = page.locator('.print-area .sheet-group').nth(photoGroupIdx).locator('.sheet-a4')
    await sheetsEl.nth(0).screenshot({ path: shot('03-pdf-strona-1.png') })
    await sheetsEl.nth(1).screenshot({ path: shot('04-pdf-strona-2.png') })
    await page.emulateMedia({ media: 'screen' })
    await page.setViewportSize({ width: 1000, height: 900 })

    // Drukuj przody: klasa na body i sprzątanie po afterprint
    await page.evaluate(() => { window.__printed = 0; window.print = () => { window.__printed++ } })
    await page.getByRole('button', { name: 'Drukuj przody' }).click()
    await page.waitForFunction(() => window.__printed === 1)
    check(await page.evaluate(() => document.body.classList.contains('print-fronts')), 'druk przodów: brak klasy print-fronts')
    await page.evaluate(() => window.dispatchEvent(new Event('afterprint')))
    check(await page.evaluate(() => !document.body.classList.contains('print-fronts')), 'druk przodów: klasa print-fronts nie została sprzątnięta po afterprint')
    await page.getByRole('button', { name: 'Drukuj tyły' }).click()
    await page.waitForFunction(() => window.__printed === 2)
    check(await page.evaluate(() => document.body.classList.contains('print-backs')), 'druk tyłów: brak klasy print-backs')
    await page.evaluate(() => window.dispatchEvent(new Event('afterprint')))

    // Oznacz jako wydrukowane -> „Tylko nowe” puste, przyciski druku wyłączone
    await page.getByRole('button', { name: 'Oznacz jako wydrukowane' }).click()
    await page.getByText(/Oznaczono \d+ przepis/).waitFor()
    await page.getByLabel('Tylko nowe').check()
    await page.waitForFunction(() => /^0 przepis/.test(document.querySelector('.binder-summary').textContent.trim()))
    check(/^0 przepis/.test((await page.locator('.binder-summary').innerText()).trim()), 'tylko nowe: nie 0 przepisów')
    for (const name of ['Drukuj / zapisz PDF', 'Drukuj przody', 'Drukuj tyły']) {
      check(await page.getByRole('button', { name }).isDisabled(), `tylko nowe: przycisk „${name}” nie jest wyłączony`)
    }
    check(await page.locator('.binder-empty').isVisible(), 'tylko nowe: brak komunikatu o pustym stanie')

    check(consoleErrors.length === 0, `błędy konsoli: ${consoleErrors.join(' | ')}`)
    await context.close()

    // Zrzut ekranu Segregatora na telefonie (iPhone 13, początek ekranu)
    const phone = await browser.newContext({ ...devices['iPhone 13'] })
    const pp = await phone.newPage()
    await pp.goto(url)
    await pp.evaluate(() => localStorage.clear())
    await pp.goto(url)
    await pp.getByRole('button', { name: /Dodaj przepis/ }).waitFor()
    await openDruk(pp)
    await pp.waitForFunction(() => {
      const b = [...document.querySelectorAll('.binder-actions button')].find((x) => /Drukuj przody/.test(x.textContent))
      return b && !b.disabled
    }, null, { timeout: 15000 })
    await pp.screenshot({ path: shot('01-segregator-telefon.png') })
    const hs = await pp.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
    check(hs, 'telefon: poziome przewijanie ekranu Segregatora')
    await phone.close()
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

// Test e2e etapu 4 (porcje, tryb gotowania, minutniki, kopia) – Playwright, iPhone 13, tryb demo.
// Użycie: npx vite preview --port 4173 &  node scripts/e2e-wygoda.cjs <katalog-zrzutów> [adres-demo]
const { chromium, devices } = require('playwright')
const fs = require('fs')
const path = require('path')

const shots = path.resolve(process.argv[2] || 'e2e-shots')
const url = process.argv[3] || 'http://localhost:4173/ksiazka-kucharska-app/?demo'
fs.mkdirSync(shots, { recursive: true })

const failures = []
const check = (cond, msg) => { if (!cond) failures.push(msg) }
const shot = (page, name) => page.screenshot({ path: path.join(shots, name) })

function watch(page, errors) {
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  page.on('pageerror', (e) => errors.push(String(e)))
}

async function swipe(page, from, to) {
  await page.evaluate(([a, b]) => {
    const el = document.querySelector('.cook-body')
    const fire = (type, x) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: x, clientY: 300, pointerId: 1, pointerType: 'touch' }))
    fire('pointerdown', a)
    fire('pointerup', b)
  }, [from, to])
}

const stepText = (page) => page.locator('.cook-step').innerText()
const counter = (page) => page.locator('.cook-count').innerText()

;(async () => {
  const browser = await chromium.launch()
  try {
    // ---- Kontekst 1: pełny scenariusz ----
    const context = await browser.newContext({ ...devices['iPhone 13'], acceptDownloads: true })
    const page = await context.newPage()
    const errors = []
    watch(page, errors)
    page.on('dialog', (d) => d.accept())
    // Licznik sygnałów alarmu: playAlarm() zawsze woła navigator.vibrate.
    await page.addInitScript(() => {
      window.__alarms = 0
      navigator.vibrate = () => { window.__alarms++; return true }
    })
    await page.clock.install()
    await page.goto(url)
    await page.evaluate(() => localStorage.clear())
    await page.goto(url)

    await page.getByText('Pierogi ruskie').first().click()
    await page.getByText('500 g mąki').first().waitFor()
    for (let i = 0; i < 6; i++) await page.getByRole('button', { name: 'Więcej porcji' }).click()
    check(await page.getByText('1000 g mąki').first().isVisible(), 'porcje 6→12: brak „1000 g mąki”')
    await page.getByRole('button', { name: 'przywróć' }).click()
    check(await page.getByText('500 g mąki').first().isVisible(), 'przywróć: brak „500 g mąki”')
    for (let i = 0; i < 6; i++) await page.getByRole('button', { name: 'Więcej porcji' }).click()
    await shot(page, '01-porcje.png')
    await page.getByRole('button', { name: 'przywróć' }).click()

    // Tryb gotowania
    await page.getByRole('button', { name: /Gotuj/ }).click()
    await page.locator('.cook').waitFor()
    check((await counter(page)) === 'Krok 1 z 5', `licznik na starcie: ${await counter(page)}`)
    const first = await stepText(page)
    await page.getByRole('button', { name: /Dalej/ }).click()
    check((await counter(page)) === 'Krok 2 z 5', 'Dalej nie przechodzi do kroku 2')
    await swipe(page, 100, 250) // w prawo = wstecz
    check((await counter(page)) === 'Krok 1 z 5', 'przesunięcie w prawo nie cofa')
    check((await stepText(page)) === first, 'zły tekst po cofnięciu')
    await page.keyboard.press('ArrowRight')
    check((await counter(page)) === 'Krok 2 z 5', 'ArrowRight nie działa')
    await swipe(page, 250, 100) // w lewo = dalej
    check((await counter(page)) === 'Krok 3 z 5', 'przesunięcie w lewo nie przechodzi dalej')

    // Czcionka
    const fontPx = () => page.locator('.cook-step').evaluate((e) => parseFloat(getComputedStyle(e).fontSize))
    const f0 = await fontPx()
    check(f0 >= 22, `czcionka kroku < 22 px (${f0})`)
    await page.getByRole('button', { name: 'Większa czcionka' }).click()
    const f1 = await fontPx()
    check(f1 > f0, `A+ nie powiększa (${f0} → ${f1})`)
    await page.reload()
    await page.locator('.cook').waitFor()
    check((await fontPx()) === f1, 'rozmiar czcionki nie przetrwał odświeżenia')
    check((await page.evaluate(() => localStorage.getItem('kk.cookFont'))) !== null, 'brak kk.cookFont')

    // Panel składników
    const ingBtn = page.getByRole('button', { name: /Składniki/ })
    await ingBtn.click()
    const dialog = page.getByRole('dialog')
    await dialog.waitFor()
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab')
      const inside = await page.evaluate(() => !!document.activeElement.closest('[role="dialog"]'))
      check(inside, `Tab uciekł z panelu (naciśnięcie ${i + 1})`)
    }
    await dialog.getByRole('checkbox').first().click()
    await shot(page, '03-skladniki.png')
    await page.keyboard.press('Escape')
    check(await dialog.count() === 0, 'Escape nie zamknął panelu')
    check(await page.evaluate(() => document.activeElement.textContent.includes('Składniki')), 'fokus nie wrócił na „Składniki”')
    await ingBtn.click()
    check((await dialog.getByRole('checkbox').first().getAttribute('aria-checked')) === 'true', 'odhaczenie nie przetrwało zamknięcia panelu')
    await page.keyboard.press('Escape')

    // Krok 5 + minutnik
    for (let i = 0; i < 4; i++) await page.getByRole('button', { name: /Dalej/ }).click() // po reload krok 1
    check((await counter(page)) === 'Krok 5 z 5', `oczekiwano kroku 5: ${await counter(page)}`)
    await page.waitForTimeout(600) // koniec animacji przesunięcia kroku
    await shot(page, '02-gotowanie-krok.png')
    const timerBtn = page.getByRole('button', { name: /2 min/ })
    await timerBtn.click()
    await page.clock.runFor(1000)
    await shot(page, '04-minutnik.png')
    await page.clock.runFor(121000)
    const alertBox = page.getByRole('alert')
    await alertBox.waitFor()
    check((await alertBox.innerText()).includes('Minął czas'), 'brak komunikatu „Minął czas”')
    await shot(page, '05-minal-czas.png')
    const alarms = () => page.evaluate(() => window.__alarms)
    const a0 = await alarms()
    check(a0 >= 1, `brak sygnału alarmu (${a0})`)
    await page.clock.runFor(9100)
    const a1 = await alarms()
    check(a1 >= a0 + 3, `alarm nie powtarza się co 3 s przy otwartym komunikacie (${a0} → ${a1})`)
    await alertBox.getByRole('button', { name: 'OK' }).click()
    check(await page.getByRole('alert').count() === 0, 'alert nie zniknął po OK')
    const a2 = await alarms()
    await page.clock.runFor(10000)
    check((await alarms()) === a2, `alarm gra po OK (${a2} → ${await alarms()})`)

    // Usunięcie minutnika znosi też alert
    await timerBtn.click()
    await page.clock.runFor(121000)
    await page.getByRole('alert').waitFor()
    // Alarm milknie po 2 minutach, nawet bez OK
    await page.clock.runFor(125000)
    const a3 = await alarms()
    await page.clock.runFor(9100)
    check((await alarms()) === a3, 'alarm gra dłużej niż 2 minuty')
    await page.getByRole('button', { name: 'Usuń minutnik' }).click()
    check(await page.getByRole('alert').count() === 0, 'alert został po usunięciu minutnika')

    // Koniec minutnika przy otwartym panelu składników: panel się zamyka, „OK” klikalne
    // (także po ponownym otwarciu panelu – komunikat jest nad nim).
    await timerBtn.click()
    await ingBtn.click()
    await dialog.waitFor()
    await page.clock.runFor(121000)
    await page.getByRole('alert').waitFor()
    check(await dialog.count() === 0, 'panel składników nie zamknął się po końcu minutnika')
    await ingBtn.click()
    await dialog.waitFor()
    await shot(page, '07-alert-nad-panelem.png')
    const covered = await page.locator('.timer-alert button').evaluate((b) => {
      const r = b.getBoundingClientRect()
      return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) !== b
    })
    check(!covered, '„OK” komunikatu przykryte panelem składników')
    await page.locator('.timer-alert button').click({ timeout: 3000 })
    check(await page.getByRole('alert').count() === 0, 'OK nad panelem nie zamknął komunikatu')
    await page.keyboard.press('Escape')
    check(await dialog.count() === 0, 'Escape nie zamknął panelu (po alercie)')

    // Zakończ z działającym minutnikiem → potwierdzenie
    await timerBtn.click()
    let confirmText = ''
    page.removeAllListeners('dialog')
    page.on('dialog', (d) => { confirmText = d.message(); d.accept() })
    await page.getByRole('button', { name: /Zakończ/ }).click()
    check(confirmText.includes('Minutniki są włączone'), `brak potwierdzenia przy Zakończ (${confirmText})`)
    await page.waitForFunction(() => location.hash.startsWith('#/przepis/'))

    // „Wstecz” po „Zakończ” nie otwiera ponownie trybu gotowania
    const back = async () => { await page.evaluate(() => history.back()); await page.waitForTimeout(400) }
    const inCooking = async () => (await page.locator('.cook').count()) === 1 && (await page.evaluate(() => location.hash)).startsWith('#/gotuj/')
    await back()
    check(!(await inCooking()), '„wstecz” po „Zakończ” otworzyło tryb gotowania')
    await page.getByText('Pierogi ruskie').first().click()
    await page.waitForFunction(() => location.hash.startsWith('#/przepis/'))

    // Wstrzymany minutnik też wymaga potwierdzenia (Zakończ i systemowe „wstecz”)
    const toStep5 = async () => {
      await page.getByRole('button', { name: /Gotuj/ }).click()
      await page.locator('.cook').waitFor()
      for (let i = 0; i < 4; i++) await page.getByRole('button', { name: /Dalej/ }).click()
    }
    let answer = false
    const asked = []
    page.removeAllListeners('dialog')
    page.on('dialog', (d) => { asked.push(d.message()); answer ? d.accept() : d.dismiss() })
    await toStep5()
    await timerBtn.click()
    await page.clock.runFor(5000)
    await page.getByRole('button', { name: 'Wstrzymaj' }).click()
    const clockText = () => page.locator('.timer-clock').first().innerText()
    const pausedAt = await clockText()
    await page.getByRole('button', { name: /Zakończ/ }).click()
    check(asked.length === 1 && asked[0].includes('Minutniki są włączone'), `Zakończ przy wstrzymanym minutniku bez pytania (${asked})`)
    check(await inCooking(), 'Zakończ: odmowa nie zostawiła trybu gotowania')
    await back()
    check(asked.length === 2 && asked[1].includes('Minutniki są włączone'), `„wstecz” z minutnikiem bez pytania (${asked})`)
    check(await inCooking(), '„wstecz”: odmowa nie zostawiła trybu gotowania')
    check((await clockText()) === pausedAt, `„wstecz”: minutnik się zmienił (${pausedAt} → ${await clockText()})`)
    check((await counter(page)) === 'Krok 5 z 5', `„wstecz”: krok się zmienił (${await counter(page)})`)
    check(await page.getByRole('button', { name: 'Wznów' }).count() === 1, '„wstecz”: minutnik nie jest już wstrzymany')
    answer = true
    await back()
    check(asked.length === 3, `„wstecz” (zgoda): brak pytania (${asked.length})`)
    check(!(await inCooking()), '„wstecz” po zgodzie nie opuściło trybu gotowania')
    check((await page.evaluate(() => location.hash)).startsWith('#/przepis/'), '„wstecz” po zgodzie: nie wrócono do przepisu')

    // Odmowa „wstecz”, potem Zakończ: wraca do przepisu, a kolejne „wstecz” nie otwiera gotowania
    answer = false
    await toStep5()
    await timerBtn.click()
    await back()
    check(await inCooking(), '„wstecz” (2): odmowa nie zostawiła trybu gotowania')
    check(await page.locator('.timer-chip').count() === 1, '„wstecz” (2): minutnik zniknął')
    answer = true
    await page.getByRole('button', { name: /Zakończ/ }).click()
    await page.waitForFunction(() => location.hash.startsWith('#/przepis/'))
    await back()
    check(asked.length === 5, `oczekiwano 5 pytań, było ${asked.length}`)
    check(!(await inCooking()), '„wstecz” po odmowie i Zakończ otworzyło tryb gotowania')
    const askedBefore = asked.length
    await page.getByText('Pierogi ruskie').first().click()
    await page.waitForFunction(() => location.hash.startsWith('#/przepis/'))

    // Ekran „Smacznego!”
    await page.getByRole('button', { name: /Gotuj/ }).click()
    await page.locator('.cook').waitFor()
    for (let i = 0; i < 5; i++) await page.getByRole('button', { name: /Dalej|Gotowe/ }).last().click()
    check(await page.getByText('Smacznego!').isVisible(), 'brak ekranu „Smacznego!”')
    await shot(page, '06-smacznego.png')
    await page.getByRole('button', { name: 'Wróć do przepisu' }).click()
    await page.waitForFunction(() => location.hash.startsWith('#/przepis/'))
    await back()
    check(!(await inCooking()), '„wstecz” po „Wróć do przepisu” otworzyło tryb gotowania')
    check(asked.length === askedBefore, `niepotrzebne pytanie bez minutników (${asked.length - askedBefore})`)

    // Kopia zapasowa (dwa pobrania)
    await page.getByRole('button', { name: 'Menu' }).or(page.locator('summary[aria-label="Menu"]')).first().click()
    const downloads = []
    page.on('download', (d) => downloads.push(d))
    await page.getByRole('button', { name: /Pobierz kopię przepisów/ }).click()
    check(!(await page.locator('details.menu').evaluate((d) => d.open)), 'menu nie zamknęło się po „Pobierz kopię”')
    await page.waitForTimeout(1500)
    check(downloads.length === 2, `oczekiwano 2 pobrań, jest ${downloads.length}`)
    let csv = ''
    let json = null
    for (const d of downloads) {
      const p = await d.path()
      const text = fs.readFileSync(p, 'utf8')
      if (d.suggestedFilename().endsWith('.csv')) csv = text
      else json = JSON.parse(text)
    }
    check(csv.startsWith('﻿id;name;'), 'CSV nie zaczyna się od BOM + id;name;')
    check(!!json && Array.isArray(json.recipes) && json.recipes.length > 0, 'JSON bez przepisów')
    const csvRows = csv.split('\r\n').filter(Boolean).length
    check(json && csvRows === json.recipes.length + 1, `CSV: ${csvRows} wierszy, JSON: ${json && json.recipes.length} przepisów`)
    check(json && json.recipes.some((r) => r.name === 'Pierogi ruskie'), 'JSON bez Pierogów')
    check(errors.length === 0, `błędy konsoli: ${errors.join(' | ')}`)
    await context.close()

    // ---- Kontekst 2: bez Wake Lock ----
    const ctx2 = await browser.newContext({ ...devices['iPhone 13'] })
    await ctx2.addInitScript(() => { delete Navigator.prototype.wakeLock })
    const p2 = await ctx2.newPage()
    const errors2 = []
    watch(p2, errors2)
    await p2.goto(url)
    await p2.getByText('Pierogi ruskie').first().click()
    await p2.getByRole('button', { name: /Gotuj/ }).click()
    await p2.locator('.cook').waitFor()
    check(await p2.getByText('Ekran może się wygaszać').isVisible(), 'brak informacji o wygaszaniu ekranu bez Wake Lock')
    await p2.getByRole('button', { name: /Dalej/ }).click()
    check((await counter(p2)) === 'Krok 2 z 5', 'tryb gotowania nie działa bez Wake Lock')
    check(errors2.length === 0, `błędy konsoli (bez Wake Lock): ${errors2.join(' | ')}`)
    await ctx2.close()

    // ---- Kontekst 3: Wake Lock jest, ale przeglądarka odmawia ----
    const ctx3 = await browser.newContext({ ...devices['iPhone 13'] })
    await ctx3.addInitScript(() => {
      window.__wakeCalls = 0
      Object.defineProperty(Navigator.prototype, 'wakeLock', {
        configurable: true,
        get: () => ({ request: () => { window.__wakeCalls++; return Promise.reject(new DOMException('odmowa', 'NotAllowedError')) } }),
      })
    })
    const p3 = await ctx3.newPage()
    const errors3 = []
    watch(p3, errors3)
    await p3.goto(url)
    await p3.getByText('Pierogi ruskie').first().click()
    await p3.getByRole('button', { name: /Gotuj/ }).click()
    await p3.locator('.cook').waitFor()
    await p3.getByText('Ekran może się wygaszać').waitFor({ timeout: 3000 }).catch(() => {})
    check(await p3.getByText('Ekran może się wygaszać').isVisible(), 'brak informacji o wygaszaniu po odmowie Wake Lock')
    check((await p3.evaluate(() => window.__wakeCalls)) >= 1, 'Wake Lock nie był wywołany')
    await p3.getByRole('button', { name: /Dalej/ }).click()
    check((await counter(p3)) === 'Krok 2 z 5', 'tryb gotowania nie działa po odmowie Wake Lock')
    check(errors3.length === 0, `błędy konsoli (odmowa Wake Lock): ${errors3.join(' | ')}`)
    await ctx3.close()
  } catch (e) {
    failures.push(`wyjątek: ${e.stack || e}`)
  } finally {
    await browser.close()
  }
  if (failures.length) {
    console.error('BŁĘDY:\n- ' + failures.join('\n- '))
    process.exit(1)
  }
  console.log('OK')
})()

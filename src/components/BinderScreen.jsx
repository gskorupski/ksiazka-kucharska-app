import { useEffect, useMemo, useRef, useState } from 'react'
import { backend } from '../backend/index.js'
import { buildCards, buildToc, imposeSheets, paginateToc, selectForPrint, singleSheets } from '../lib/print.js'
import { displayName } from '../lib/recipe.js'
import { useBackFit, useFitCards } from '../hooks/useFitCards.js'
import SheetA4 from './print/SheetA4.jsx'
import RecipeCardFront from './print/RecipeCardFront.jsx'
import RecipeCardBack from './print/RecipeCardBack.jsx'
import { Printer, Check } from './Icon.jsx'

const SHEET_PX = 297 * (96 / 25.4) // szerokość arkusza A4 poziomo w px (CSS)
const DEDICATION_KEY = 'kk.dedication'
const LAYOUT_KEY = 'kk.printLayout'
const DEDICATION_MAX = 300
const DEDICATION_LINES = 12 // więcej linii nie zmieści się na odwrocie okładki

// Dedykacja: maks. DEDICATION_MAX znaków i DEDICATION_LINES linii.
const clampDedication = (v) => v.split('\n').slice(0, DEDICATION_LINES).join('\n').slice(0, DEDICATION_MAX)

const plural = (n, one, few, many) =>
  n === 1 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? few : many

// Domyślne przełączniki zależne od trybu.
const DEFAULTS = {
  all: { cover: true, toc: true, dividers: true, blanks: 2 },
  new: { cover: false, toc: true, dividers: false, blanks: 0 },
  selected: { cover: false, toc: false, dividers: false, blanks: 0 },
}

const loadDedication = () => {
  try { return clampDedication(localStorage.getItem(DEDICATION_KEY) || '') } catch { return '' }
}

// Układ wydruku: 'double' = 2 kartki A5 na A4 poziomo, 'single' = 1 kartka na A4 pionowo.
const LAYOUTS = [
  ['double', '2 kartki A5 na stronie (A4 poziomo)'],
  ['single', '1 kartka na stronie (A4 pionowo)'],
]
const loadLayout = () => {
  try { return localStorage.getItem(LAYOUT_KEY) === 'single' ? 'single' : 'double' } catch { return 'double' }
}

// Czeka, aż wszystkie zdjęcia w obszarze druku się wczytają (albo zgłoszą błąd), maks. `ms`.
function waitForImages(root, ms = 15000) {
  const start = Date.now()
  return new Promise((resolve) => {
    const tick = () => {
      const pending =
        root.querySelectorAll('.photo-loading').length + [...root.querySelectorAll('img')].filter((i) => !i.complete).length
      if (!pending || Date.now() - start > ms) return resolve()
      setTimeout(tick, 150)
    }
    tick()
  })
}

const clearPrintClasses = () => document.body.classList.remove('print-fronts', 'print-backs')

export default function BinderScreen({ recipes, onRefresh }) {
  const [mode, setMode] = useState('all')
  const [layout, setLayout] = useState(loadLayout)
  const [includeDrafts, setIncludeDrafts] = useState(false)
  const [selectedIds, setSelectedIds] = useState([])
  const [opts, setOpts] = useState(DEFAULTS.all)
  const [dedication, setDedication] = useState(loadDedication)
  const [failed, setFailed] = useState(() => new Set())
  const [preparing, setPreparing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const [zoom, setZoom] = useState(0.35)
  const areaWrap = useRef(null)
  const area = useRef(null)
  const probe = useRef(null)
  const printedAt = useRef(null) // chwila rozpoczęcia ostatniego druku w tej wizycie

  const changeMode = (m) => {
    setMode(m)
    setOpts(DEFAULTS[m])
  }
  const setOpt = (k, v) => setOpts((o) => ({ ...o, [k]: v }))

  useEffect(() => {
    try { localStorage.setItem(DEDICATION_KEY, dedication) } catch { /* pamięć niedostępna */ }
  }, [dedication])

  useEffect(() => {
    try { localStorage.setItem(LAYOUT_KEY, layout) } catch { /* pamięć niedostępna */ }
  }, [layout])

  // Podgląd: arkusze skalowane do szerokości ekranu (zoom na .sheet-a4, w druku 1:1).
  useEffect(() => {
    const el = areaWrap.current
    if (!el) return
    const update = () => setZoom(Math.min(1, Math.max(0.2, el.clientWidth / SHEET_PX)))
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const printable = useMemo(() => selectForPrint(recipes, { mode: 'all', includeDrafts }), [recipes, includeDrafts])
  const selected = useMemo(
    () => selectForPrint(recipes, { mode, selectedIds, includeDrafts }),
    [recipes, mode, selectedIds, includeDrafts],
  )
  // Spis treści zawsze z całego segregatora (wszystkie drukowalne przepisy), niezależnie od trybu i zaznaczenia.
  const tocPages = useMemo(() => paginateToc(buildToc(printable)), [printable])
  const cards = useMemo(
    () =>
      selected.length === 0
        ? []
        : buildCards(selected, { cover: opts.cover, toc: opts.toc, dividers: opts.dividers, blanks: Number(opts.blanks) || 0, tocPages: tocPages.length }),
    [selected, opts, tocPages],
  )
  const sheets = useMemo(() => (layout === 'single' ? singleSheets(cards) : imposeSheets(cards)), [cards, layout])

  const fits = useFitCards(cards, probe)
  const failedKey = [...failed].sort().join(',')
  const { backFit, tooLong, ready: backReady } = useBackFit(cards, fits, probe, failedKey)
  const fitsReady = selected.every((r) => fits[r.id])

  const warnings = [
    ...selected.filter((r) => fits[r.id]?.moveStepsToBack).map((r) => `„${displayName(r)}” – przygotowanie przeniesione na tył kartki`),
    ...selected.filter((r) => backFit[r.id]?.clamp && r.description).map((r) => `„${displayName(r)}” – historia na tyle kartki została skrócona`),
    ...selected.filter((r) => tooLong.has(r.id) || fits[r.id]?.tooLong).map((r) => `„${displayName(r)}” – przepis za długi nawet po przeniesieniu przygotowania na tył; skróć tekst`),
  ]

  const ctx = {
    tocPages,
    dedication,
    fits,
    backFit,
    failed,
    onPhotoFail: (id) => setFailed((s) => (s.has(id) ? s : new Set(s).add(id))),
  }

  useEffect(() => clearPrintClasses, [])

  async function doPrint(bodyClass) {
    if (!area.current) return
    printedAt.current = new Date().toISOString()
    setPreparing(true)
    await waitForImages(area.current)
    setPreparing(false)
    clearPrintClasses()
    if (bodyClass) {
      document.body.classList.add(bodyClass)
      window.addEventListener('afterprint', clearPrintClasses, { once: true })
    }
    window.print()
  }

  async function markPrinted() {
    const n = selected.length
    if (!n || !confirm(`Oznaczyć ${n} ${plural(n, 'przepis', 'przepisy', 'przepisów')} jako wydrukowane?`)) return
    setBusy(true)
    setNote('')
    try {
      await backend.markPrinted(selected.map((r) => r.id), printedAt.current || new Date().toISOString())
      await onRefresh()
      setNote(`Oznaczono ${n} ${plural(n, 'przepis', 'przepisy', 'przepisów')} jako wydrukowane.`)
    } catch (e) {
      setNote(`Nie udało się oznaczyć: ${e.message}`)
    } finally {
      setBusy(false)
    }
  }

  const toggleSelected = (id) =>
    setSelectedIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]))

  const n = selected.length
  const m = sheets.length
  const empty = n === 0
  const canPrint = !empty && !preparing && fitsReady && backReady
  const charsLeft = DEDICATION_MAX - dedication.length
  const linesLeft = DEDICATION_LINES - (dedication ? dedication.split('\n').length : 0)

  let lastChapter = null

  return (
    <div className="binder-screen">
      <h1 className="binder-title title">Druk</h1>
      <p className="muted binder-lead">Wydrukuj przepisy albo zapisz je jako PDF.</p>

      <section className="binder-card">
        <fieldset className="binder-mode">
          <legend>Co drukować</legend>
          {[['all', 'Wszystko'], ['new', 'Tylko nowe'], ['selected', 'Wybrane']].map(([v, label]) => (
            <label key={v} className="binder-choice">
              <input type="radio" name="mode" checked={mode === v} onChange={() => changeMode(v)} /> {label}
            </label>
          ))}
        </fieldset>
        <label className="binder-choice">
          <input type="checkbox" checked={includeDrafts} onChange={(e) => setIncludeDrafts(e.target.checked)} /> Także szkice
        </label>

        {mode === 'selected' && (
          <div className="binder-pick">
            <div className="binder-pick-bar">
              <button type="button" className="secondary" onClick={() => setSelectedIds(printable.map((r) => r.id))}>Zaznacz wszystkie</button>
              <button type="button" className="secondary" onClick={() => setSelectedIds([])}>Odznacz</button>
            </div>
            {printable.length === 0 && <p className="muted">Brak przepisów do wydruku.</p>}
            {printable.map((r) => {
              const ch = r.recipeCategory || ''
              const head = ch !== lastChapter
              lastChapter = ch
              return (
                <div key={r.id}>
                  {head && <h3 className="binder-chapter">{ch || 'Bez kategorii'}</h3>}
                  <label className="binder-choice">
                    <input type="checkbox" checked={selectedIds.includes(r.id)} onChange={() => toggleSelected(r.id)} /> {displayName(r)}
                  </label>
                </div>
              )
            })}
          </div>
        )}

        <fieldset className="binder-mode">
          <legend>Układ strony</legend>
          {LAYOUTS.map(([v, label]) => (
            <label key={v} className="binder-choice">
              <input type="radio" name="layout" checked={layout === v} onChange={() => setLayout(v)} /> {label}
            </label>
          ))}
        </fieldset>

        <div className="binder-toggles">
          <label className="binder-choice"><input type="checkbox" checked={opts.cover} onChange={(e) => setOpt('cover', e.target.checked)} /> Okładka</label>
          <label className="binder-choice"><input type="checkbox" checked={opts.toc} onChange={(e) => setOpt('toc', e.target.checked)} /> Spis treści</label>
          <label className="binder-choice"><input type="checkbox" checked={opts.dividers} onChange={(e) => setOpt('dividers', e.target.checked)} /> Przekładki</label>
        </div>

        <label className="binder-field">
          <span>Puste kartki na nowe przepisy (0–20)</span>
          <input
            type="number" inputMode="numeric" min={0} max={20} value={opts.blanks}
            onChange={(e) => {
              const v = parseInt(e.target.value, 10)
              setOpt('blanks', Number.isNaN(v) ? '' : Math.min(20, Math.max(0, v)))
            }}
            onBlur={() => setOpt('blanks', Math.min(20, Math.max(0, Number(opts.blanks) || 0)))}
          />
        </label>

        {opts.cover && (
          <label className="binder-field">
            <span>Dedykacja na odwrocie okładki</span>
            <textarea
              rows={3} maxLength={DEDICATION_MAX} value={dedication}
              onChange={(e) => setDedication(clampDedication(e.target.value))}
              placeholder="Np. Dla Ani, z miłością – babcia"
            />
            <small className="muted">
              Zostało: {charsLeft} {plural(charsLeft, 'znak', 'znaki', 'znaków')}, {linesLeft} {plural(linesLeft, 'linia', 'linie', 'linii')}
            </small>
          </label>
        )}
      </section>

      <p className="binder-summary" aria-live="polite">
        {n} {plural(n, 'przepis', 'przepisy', 'przepisów')} · {m} {plural(m, 'arkusz', 'arkusze', 'arkuszy')} A4 ({2 * m} {plural(2 * m, 'strona', 'strony', 'stron')})
      </p>

      {empty && (
        <p className="binder-empty">
          {mode === 'new'
            ? 'Wszystko jest już wydrukowane – nie ma nowych przepisów.'
            : mode === 'selected'
              ? 'Zaznacz przepisy, które chcesz wydrukować.'
              : 'Nie ma jeszcze przepisów gotowych do książki. Zmień status przepisu na „gotowy” albo zaznacz „Także szkice”.'}
        </p>
      )}

      {warnings.length > 0 && (
        <div className="binder-warn" role="status">
          <strong>Te przepisy są bardzo długie – warto je skrócić:</strong>
          <ul>{warnings.map((w) => <li key={w}>{w}</li>)}</ul>
        </div>
      )}

      <div className="binder-actions">
        <button type="button" onClick={() => doPrint('')} disabled={!canPrint}><Printer size={20} /> Drukuj / zapisz PDF</button>
        <button type="button" className="secondary" onClick={() => doPrint('print-fronts')} disabled={!canPrint}>Drukuj przody</button>
        <button type="button" className="secondary" onClick={() => doPrint('print-backs')} disabled={!canPrint}>Drukuj tyły</button>
        <button type="button" className="secondary" onClick={markPrinted} disabled={empty || busy}><Check size={20} /> Oznacz jako wydrukowane</button>
      </div>
      {preparing && <p className="binder-status" role="status">Przygotowuję zdjęcia…</p>}
      {note && <p className="binder-status" role="status">{note}</p>}

      <div className="binder-help">
        <strong>Jak drukować</strong>
        <p>Drukuj dwustronnie, obracanie po {layout === 'single' ? 'dłuższej' : 'krótszej'} krawędzi. Najpierw wydrukuj 1 arkusz na próbę. Bez druku dwustronnego: Drukuj przody → odwróć stos → Drukuj tyły.</p>
      </div>

      <div className="binder-preview" ref={areaWrap}>
        <div className={`print-area ${layout}`} ref={area} style={{ '--pz': zoom }}>
          {sheets.map((s, i) => (
            <div key={i} className="sheet-group">
              <div className="page-wrap front">
                <p className="sheet-caption">Arkusz {i + 1} – przody</p>
                <SheetA4 cards={s.front} side="front" ctx={ctx} />
              </div>
              <div className="page-wrap back">
                <p className="sheet-caption">Arkusz {i + 1} – tyły</p>
                <SheetA4 cards={s.back} side="back" ctx={ctx} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Ukryta sonda do pomiaru dopasowania kartek (rozmiar 1:1, poza ekranem) */}
      <div className="fit-probe" ref={probe} aria-hidden="true">
        {selected.map((r) => (
          <div key={r.id}>
            <div data-probe-front={r.id}><RecipeCardFront recipe={r} scale={1} stepsOnBack={false} /></div>
            <div data-probe-front-moved={r.id}><RecipeCardFront recipe={r} scale={1} stepsOnBack /></div>
            <div data-probe-back={r.id}>
              <RecipeCardBack recipe={r} stepsOnBack={Boolean(fits[r.id]?.moveStepsToBack)} photoFailed={failed.has(r.id)} measureOnly />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

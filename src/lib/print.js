// Logika druku segregatora (czysta, bez DOM): wybór przepisów, spis, karty, impozycja, dopasowanie.
import { CATEGORIES, displayName, sortForChapter } from './recipe.js'

export const PRINT_SCALES = [1, 0.95, 0.9, 0.86]

export const isNewForPrint = (r) => !r.printedAt || (r.updatedAt || '') > r.printedAt

// Rozdziały w kolejności CATEGORIES, potem inne alfabetycznie, na końcu '' (bez kategorii).
const chapterOrder = (recipes) => {
  const present = new Set(recipes.map((r) => r.recipeCategory || ''))
  const known = CATEGORIES.filter((c) => present.has(c))
  const other = [...present].filter((c) => c && !CATEGORIES.includes(c)).sort((a, b) => a.localeCompare(b, 'pl'))
  return [...known, ...other, ...(present.has('') ? [''] : [])]
}

const groupByChapter = (recipes) =>
  chapterOrder(recipes).map((chapter) => ({
    chapter,
    recipes: sortForChapter(recipes.filter((r) => (r.recipeCategory || '') === chapter)),
  }))

export function selectForPrint(recipes, { mode = 'all', selectedIds = [], includeDrafts = false } = {}) {
  const allowed = includeDrafts ? ['gotowy', 'szkic'] : ['gotowy']
  let list = recipes.filter((r) => allowed.includes(r.status))
  if (mode === 'new') list = list.filter(isNewForPrint)
  else if (mode === 'selected') list = list.filter((r) => selectedIds.includes(r.id))
  return groupByChapter(list).flatMap((g) => g.recipes)
}

export function buildToc(recipes) {
  return groupByChapter(recipes).map(({ chapter, recipes: rs }) => ({
    chapter,
    entries: rs.map((r) => {
      const n = parseInt(r.position, 10)
      return {
        number: Number.isFinite(n) ? String(n).padStart(2, '0') : '',
        name: displayName(r),
        author: r.author || '',
      }
    }),
  }))
}

// Dzieli spis na strony po perPage linii (nagłówek rozdziału = 1 linia, wpis = 1 linia).
// Nagłówek nie zostaje ostatnią linią strony; rozdział ciągnięty na kolejną stronę dostaje „ (cd.)”.
export function paginateToc(toc, perPage = 24) {
  const pages = [{ lines: [] }]
  const cur = () => pages[pages.length - 1].lines
  const next = () => pages.push({ lines: [] })
  for (const { chapter, entries } of toc) {
    const title = chapter || 'Bez kategorii'
    if (cur().length >= perPage - 1 && cur().length > 0) next()
    cur().push({ type: 'chapter', title })
    for (const e of entries) {
      if (cur().length >= perPage) {
        next()
        cur().push({ type: 'chapter', title: `${title} (cd.)` })
      }
      cur().push({ type: 'entry', ...e })
    }
  }
  return pages
}

export function buildCards(recipes, { cover = false, toc = false, dividers = false, blanks = 0, tocPages = 1 } = {}) {
  const cards = []
  if (cover) cards.push({ kind: 'cover', key: 'cover' })
  if (toc) for (let i = 0; i < Math.max(1, tocPages); i++) cards.push({ kind: 'toc', key: `toc-${i}`, tocPage: i })
  for (const { chapter, recipes: rs } of groupByChapter(recipes)) {
    if (dividers && chapter) cards.push({ kind: 'divider', key: `divider-${chapter}`, chapter })
    for (const recipe of rs) cards.push({ kind: 'recipe', key: `recipe-${recipe.id}`, recipe })
  }
  for (let i = 0; i < blanks; i++) cards.push({ kind: 'blank', key: `blank-${i}` })
  return cards
}

const FILL = { kind: 'blank', key: 'fill' }

// Układ „pionowo”: jedna kartka na arkuszu, przód i tył to dwie kolejne strony.
export const singleSheets = (cards) => cards.map((c) => ({ front: [c], back: [c] }))

export function imposeSheets(cards) {
  const sheets = []
  for (let i = 0; i < cards.length; i += 2) {
    const a = cards[i]
    const b = cards[i + 1] || FILL
    sheets.push({ front: [a, b], back: [b, a] })
  }
  return sheets
}

export function fitDecision({ overflowAtScales, scales = PRINT_SCALES }) {
  const i = overflowAtScales.findIndex((o) => !o)
  if (i !== -1) return { scale: scales[i], moveStepsToBack: false }
  return { scale: scales[scales.length - 1], moveStepsToBack: true }
}

// Dopasowanie przodu z możliwym przeniesieniem przygotowania na tył.
// frontOverflowAtScales – pełny przód przy kolejnych skalach; movedOverflowAtScales – przód bez przygotowania.
// Pełny przód mieści się → jak fitDecision. Inaczej: przeniesienie i pierwsza skala, przy której mieści się przód
// bez przygotowania; jeśli żadna – najmniejsza skala i tooLong (tekst nie może być ucięty po cichu).
export function fitWithMove(frontOverflowAtScales, movedOverflowAtScales, scales = PRINT_SCALES) {
  const d = fitDecision({ overflowAtScales: frontOverflowAtScales, scales })
  if (!d.moveStepsToBack) return { ...d, tooLong: false }
  const i = scales.findIndex((_, j) => movedOverflowAtScales[j] === false)
  if (i !== -1) return { scale: scales[i], moveStepsToBack: true, tooLong: false }
  return { scale: scales[scales.length - 1], moveStepsToBack: true, tooLong: true }
}

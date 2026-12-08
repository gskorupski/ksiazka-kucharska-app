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

export function buildCards(recipes, { cover = false, toc = false, dividers = false, blanks = 0 } = {}) {
  const cards = []
  if (cover) cards.push({ kind: 'cover', key: 'cover' })
  if (toc) cards.push({ kind: 'toc', key: 'toc-0', tocPage: 0 })
  for (const { chapter, recipes: rs } of groupByChapter(recipes)) {
    if (dividers && chapter) cards.push({ kind: 'divider', key: `divider-${chapter}`, chapter })
    for (const recipe of rs) cards.push({ kind: 'recipe', key: `recipe-${recipe.id}`, recipe })
  }
  for (let i = 0; i < blanks; i++) cards.push({ kind: 'blank', key: `blank-${i}` })
  return cards
}

const FILL = { kind: 'blank', key: 'fill' }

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

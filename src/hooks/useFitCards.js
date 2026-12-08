import { useEffect, useMemo, useState } from 'react'
import { PRINT_SCALES, fitDecision } from '../lib/print.js'

const overflows = (el) => el.scrollHeight - el.clientHeight > 1
const sel = (id) => (window.CSS?.escape ? CSS.escape(id) : id)
const EMPTY = {}

const recipesOf = (cards) => cards.filter((c) => c.kind === 'recipe').map((c) => c.recipe)
const keyOf = (recipes) => recipes.map((r) => `${r.id}@${r.updatedAt}`).join('|')

// Mierzy przody kartek przepisów w ukrytej „sondzie” (.fit-probe, rozmiar 1:1) dla kolejnych PRINT_SCALES.
// Zwraca mapę id → { scale, moveStepsToBack }. Sonda renderuje RecipeCardFront w [data-probe-front="id"].
export function useFitCards(cards, probeRef) {
  const recipes = useMemo(() => recipesOf(cards), [cards])
  const key = useMemo(() => keyOf(recipes), [recipes])
  const [state, setState] = useState({ key: null, fits: EMPTY })

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try { await document.fonts?.ready } catch { /* brak API – mierzymy od razu */ }
      const root = probeRef.current
      if (cancelled || !root) return
      const fits = {}
      for (const r of recipes) {
        const card = root.querySelector(`[data-probe-front="${sel(r.id)}"] .card-a5`)
        const content = card?.querySelector('.card-content')
        if (!content) continue
        const overflowAtScales = PRINT_SCALES.map((s) => {
          card.style.setProperty('--print-scale', s)
          return overflows(content)
        })
        card.style.setProperty('--print-scale', 1)
        fits[r.id] = fitDecision({ overflowAtScales })
      }
      if (!cancelled) setState({ key, fits })
    })()
    return () => { cancelled = true }
  }, [key])

  return state.key === key ? state.fits : EMPTY
}

// Tyły, które się nie mieszczą (długa historia + zdjęcie, długie przygotowanie na tyle): zwraca Set id.
// Sonda: [data-probe-back="id"] z RecipeCardBack (stepsOnBack wg fits, bez clampStory).
export function useBackOverflow(cards, fits, probeRef, failedKey = '') {
  const recipes = useMemo(() => recipesOf(cards), [cards])
  const [state, setState] = useState({ k: null, set: new Set() })
  const k = `${keyOf(recipes)}#${failedKey}#${recipes.map((r) => fits[r.id]?.moveStepsToBack ? 1 : 0).join('')}#${Object.keys(fits).length}`

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try { await document.fonts?.ready } catch { /* ignoruj */ }
      const root = probeRef.current
      if (cancelled || !root) return
      const set = new Set()
      for (const r of recipes) {
        const content = root.querySelector(`[data-probe-back="${sel(r.id)}"] .card-content`)
        if (content && overflows(content)) set.add(r.id)
      }
      if (!cancelled) setState({ k, set })
    })()
    return () => { cancelled = true }
  }, [k])

  return state.set
}

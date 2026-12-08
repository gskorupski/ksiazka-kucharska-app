import { useEffect, useMemo, useState } from 'react'
import { PRINT_SCALES, fitWithMove } from '../lib/print.js'

const overflows = (el) => el.scrollHeight - el.clientHeight > 1
const sel = (id) => (window.CSS?.escape ? CSS.escape(id) : id)
const EMPTY = {}

const recipesOf = (cards) => cards.filter((c) => c.kind === 'recipe').map((c) => c.recipe)
const keyOf = (recipes) => recipes.map((r) => `${r.id}@${r.updatedAt}`).join('|')

// Mierzy przody kartek przepisów w ukrytej „sondzie” (.fit-probe, rozmiar 1:1) dla kolejnych PRINT_SCALES.
// Sonda renderuje pełny przód w [data-probe-front="id"] i przód bez przygotowania w [data-probe-front-moved="id"].
// Zwraca mapę id → { scale, moveStepsToBack, tooLong } (fitWithMove).
const measure = (card) => {
  const content = card?.querySelector('.card-content')
  if (!content) return null
  const res = PRINT_SCALES.map((s) => {
    card.style.setProperty('--print-scale', s)
    return overflows(content)
  })
  card.style.setProperty('--print-scale', 1)
  return res
}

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
        const front = measure(root.querySelector(`[data-probe-front="${sel(r.id)}"] .card-a5`))
        if (!front) continue
        const moved = measure(root.querySelector(`[data-probe-front-moved="${sel(r.id)}"] .card-a5`)) || []
        fits[r.id] = fitWithMove(front, moved)
      }
      if (!cancelled) setState({ key, fits })
    })()
    return () => { cancelled = true }
  }, [key])

  return state.key === key ? state.fits : EMPTY
}

// Dopasowanie tyłów (sonda [data-probe-back="id"], RecipeCardBack z stepsOnBack wg fits, scale 1, bez clampStory):
// najpierw pierwsza skala z PRINT_SCALES, przy której tył się mieści; jeśli żadna – skrócenie historii (tylko gdy jest
// description) i ponowny dobór skali; jeśli nadal za długo – tooLong. Zwraca { backFit: id → { scale, clamp }, tooLong: Set, ready }.
const NONE = { backFit: EMPTY, tooLong: new Set(), ready: false }

export function useBackFit(cards, fits, probeRef, failedKey = '') {
  const recipes = useMemo(() => recipesOf(cards), [cards])
  const [state, setState] = useState({ k: null, ...NONE })
  const k = `${keyOf(recipes)}#${failedKey}#${recipes.map((r) => (fits[r.id]?.moveStepsToBack ? 1 : 0)).join('')}#${Object.keys(fits).length}`

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try { await document.fonts?.ready } catch { /* ignoruj */ }
      const root = probeRef.current
      if (cancelled || !root) return
      const backFit = {}
      const tooLong = new Set()
      for (const r of recipes) {
        const card = root.querySelector(`[data-probe-back="${sel(r.id)}"] .card-a5`)
        const content = card?.querySelector('.card-content')
        if (!content) continue
        const firstFit = () => PRINT_SCALES.find((s) => {
          card.style.setProperty('--print-scale', s)
          return !overflows(content)
        })
        let scale = firstFit()
        let clamp = false
        if (scale === undefined) {
          const story = card.querySelector('.card-story')
          if (story && r.description) {
            story.classList.add('clamp')
            clamp = true
            scale = firstFit()
            story.classList.remove('clamp')
          }
        }
        card.style.setProperty('--print-scale', 1)
        if (scale === undefined) {
          scale = PRINT_SCALES[PRINT_SCALES.length - 1]
          tooLong.add(r.id)
        }
        backFit[r.id] = { scale, clamp }
      }
      if (!cancelled) setState({ k, backFit, tooLong })
    })()
    return () => { cancelled = true }
  }, [k])

  return state.k === k ? { ...state, ready: true } : NONE
}

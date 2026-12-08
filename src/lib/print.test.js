import { describe, it, expect } from 'vitest'
import {
  PRINT_SCALES,
  isNewForPrint,
  selectForPrint,
  buildToc,
  buildCards,
  imposeSheets,
  fitDecision,
} from './print.js'

const r = (o) => ({ id: 'x', name: 'N', author: '', recipeCategory: '', position: '', status: 'gotowy', createdAt: '2026-01-01', updatedAt: '2026-01-01', printedAt: '', ...o })

describe('isNewForPrint', () => {
  it('brak printedAt → nowy', () => expect(isNewForPrint(r({}))).toBe(true))
  it('zmieniony po wydruku → nowy', () =>
    expect(isNewForPrint(r({ printedAt: '2026-02-01', updatedAt: '2026-03-01' }))).toBe(true))
  it('wydrukowany po zmianie → nie', () => {
    expect(isNewForPrint(r({ printedAt: '2026-03-01', updatedAt: '2026-03-01' }))).toBe(false)
    expect(isNewForPrint(r({ printedAt: '2026-04-01', updatedAt: '2026-03-01' }))).toBe(false)
  })
})

describe('selectForPrint', () => {
  const all = [
    r({ id: 'a', status: 'gotowy', recipeCategory: 'Zupy' }),
    r({ id: 'b', status: 'szkic', recipeCategory: 'Zupy' }),
    r({ id: 'c', status: 'do-przepisania', recipeCategory: 'Zupy' }),
  ]
  it('domyślnie tylko gotowe', () => {
    expect(selectForPrint(all, { mode: 'all' }).map((x) => x.id)).toEqual(['a'])
  })
  it('includeDrafts dodaje szkice, nigdy do-przepisania', () => {
    expect(selectForPrint(all, { mode: 'all', includeDrafts: true }).map((x) => x.id).sort()).toEqual(['a', 'b'])
  })
  it('mode new pomija wydrukowane, uwzględnia zmienione po wydruku', () => {
    const rs = [
      r({ id: 'p', printedAt: '2026-02-01', updatedAt: '2026-02-01' }),
      r({ id: 'q', printedAt: '2026-02-01', updatedAt: '2026-03-01' }),
      r({ id: 'n' }),
    ]
    expect(selectForPrint(rs, { mode: 'new' }).map((x) => x.id).sort()).toEqual(['n', 'q'])
  })
  it('mode selected zwraca wybrane', () => {
    expect(selectForPrint(all, { mode: 'selected', selectedIds: ['a', 'b'] }).map((x) => x.id)).toEqual(['a'])
    expect(selectForPrint(all, { mode: 'selected', selectedIds: ['a', 'b'], includeDrafts: true }).length).toBe(2)
  })
  it('kolejność: CATEGORIES, inne alfabetycznie, bez kategorii ostatnie; w rozdziale wg numerów', () => {
    const rs = [
      r({ id: 'none' }),
      r({ id: 'z', recipeCategory: 'Zażółć' }),
      r({ id: 'd2', recipeCategory: 'Ciasta i desery', position: '2' }),
      r({ id: 'ab', recipeCategory: 'Abc' }),
      r({ id: 'd1', recipeCategory: 'Ciasta i desery', position: '1' }),
      r({ id: 's', recipeCategory: 'Zupy' }),
    ]
    expect(selectForPrint(rs, { mode: 'all' }).map((x) => x.id)).toEqual(['s', 'd1', 'd2', 'ab', 'z', 'none'])
  })
  it('po oznaczeniu jako wydrukowane tryb new je pomija', () => {
    const rs = [r({ id: 'a', updatedAt: '2026-01-01' })]
    const marked = rs.map((x) => ({ ...x, printedAt: '2026-05-01' }))
    expect(selectForPrint(marked, { mode: 'new' })).toEqual([])
  })
})

describe('buildToc', () => {
  it('rozdziały, numery dwucyfrowe lub pusty', () => {
    const toc = buildToc([
      r({ id: '1', name: 'Rosół', author: 'Mama', recipeCategory: 'Zupy', position: '3' }),
      r({ id: '2', name: '', recipeCategory: '' }),
    ])
    expect(toc).toEqual([
      { chapter: 'Zupy', entries: [{ number: '03', name: 'Rosół', author: 'Mama' }] },
      { chapter: '', entries: [{ number: '', name: 'Przepis bez nazwy', author: '' }] },
    ])
  })
})

describe('buildCards', () => {
  const rs = [
    r({ id: '1', recipeCategory: 'Zupy' }),
    r({ id: '2', recipeCategory: 'Zupy' }),
    r({ id: '3', recipeCategory: '' }),
  ]
  const opts = { cover: true, toc: true, dividers: true, blanks: 0 }
  it('kolejność i przekładki', () => {
    const cards = buildCards(rs, opts)
    expect(cards.map((c) => c.kind)).toEqual(['cover', 'toc', 'divider', 'recipe', 'recipe', 'recipe'])
    expect(cards[2].chapter).toBe('Zupy')
  })
  it('bez opcji tylko przepisy', () => {
    expect(buildCards(rs, { cover: false, toc: false, dividers: false, blanks: 0 }).map((c) => c.kind)).toEqual(['recipe', 'recipe', 'recipe'])
  })
  it('blanks:2 kończy się dwiema pustymi', () => {
    const cards = buildCards(rs, { ...opts, blanks: 2 })
    expect(cards.slice(-2).map((c) => c.kind)).toEqual(['blank', 'blank'])
  })
  it('klucze unikalne', () => {
    const keys = buildCards(rs, { ...opts, blanks: 2 }).map((c) => c.key)
    expect(new Set(keys).size).toBe(keys.length)
  })
})

describe('imposeSheets', () => {
  const c = (k) => ({ kind: 'recipe', key: k })
  it('3 karty → 2 arkusze, drugi z wypełnieniem', () => {
    const [s1, s2] = imposeSheets([c('a'), c('b'), c('c')])
    expect(s1.front.map((x) => x.key)).toEqual(['a', 'b'])
    expect(s1.back.map((x) => x.key)).toEqual(['b', 'a'])
    expect(s2.front[0].key).toBe('c')
    expect(s2.front[1]).toEqual({ kind: 'blank', key: 'fill' })
    expect(s2.back[0].key).toBe('fill')
    expect(s2.back[1].key).toBe('c')
  })
  it('puste → brak arkuszy', () => expect(imposeSheets([])).toEqual([]))
})

describe('fitDecision', () => {
  it('pierwsza skala bez przepełnienia', () => {
    expect(fitDecision({ overflowAtScales: [true, true, false, false], scales: PRINT_SCALES })).toEqual({ scale: 0.9, moveStepsToBack: false })
  })
  it('wszystkie przepełnione → najmniejsza i na tył', () => {
    expect(fitDecision({ overflowAtScales: [true, true, true, true], scales: PRINT_SCALES })).toEqual({ scale: 0.86, moveStepsToBack: true })
  })
})

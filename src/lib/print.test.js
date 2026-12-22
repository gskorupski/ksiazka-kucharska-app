import { describe, it, expect } from 'vitest'
import {
  PRINT_SCALES,
  isNewForPrint,
  selectForPrint,
  buildToc,
  buildCards,
  paginateToc,
  imposeSheets,
  singleSheets,
  fitDecision,
  fitWithMove,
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
  it('tocPages:2 daje dwie karty spisu', () => {
    const cards = buildCards(rs, { ...opts, tocPages: 2 }).filter((c) => c.kind === 'toc')
    expect(cards.map((c) => [c.key, c.tocPage])).toEqual([['toc-0', 0], ['toc-1', 1]])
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

describe('singleSheets', () => {
  it('każda kartka na osobnym arkuszu, bez wypełniania', () => {
    const [a, b, c] = ['a', 'b', 'c'].map((key) => ({ kind: 'recipe', key }))
    expect(singleSheets([a, b, c])).toEqual([a, b, c].map((x) => ({ front: [x], back: [x] })))
    expect(singleSheets([])).toEqual([])
  })
})

describe('fitDecision', () => {
  it('pierwsza skala bez przepełnienia', () => {
    expect(fitDecision({ overflowAtScales: [true, true, false, false], scales: PRINT_SCALES })).toEqual({ scale: 0.9, moveStepsToBack: false })
  })
  it('wszystkie przepełnione → najmniejsza i na tył', () => {
    expect(fitDecision({ overflowAtScales: [true, true, true, true], scales: PRINT_SCALES })).toEqual({ scale: 0.86, moveStepsToBack: true })
  })
})

describe('fitWithMove', () => {
  it('przód mieści się → bez przenoszenia, bez ostrzeżenia', () => {
    expect(fitWithMove([true, false, false, false], [false, false, false, false])).toEqual({ scale: 0.95, moveStepsToBack: false, tooLong: false })
  })
  it('przód się nie mieści → przeniesienie, pierwsza skala, przy której mieści się przód bez przygotowania', () => {
    expect(fitWithMove([true, true, true, true], [false, false, false, false])).toEqual({ scale: 1, moveStepsToBack: true, tooLong: false })
    expect(fitWithMove([true, true, true, true], [true, true, false, false])).toEqual({ scale: 0.9, moveStepsToBack: true, tooLong: false })
  })
  it('nawet po przeniesieniu się nie mieści → najmniejsza skala i tooLong', () => {
    expect(fitWithMove([true, true, true, true], [true, true, true, true])).toEqual({ scale: 0.86, moveStepsToBack: true, tooLong: true })
  })
  it('brak pomiaru przodu bez przygotowania → traktowany jako przepełniony', () => {
    expect(fitWithMove([true, true, true, true], [])).toEqual({ scale: 0.86, moveStepsToBack: true, tooLong: true })
  })
})

describe('paginateToc', () => {
  const mk = (ch, n, from = 1) => ({ chapter: ch, entries: Array.from({ length: n }, (_, i) => ({ number: String(from + i).padStart(2, '0'), name: `P${from + i}`, author: '' })) })
  it('pusty spis → jedna pusta strona', () => {
    expect(paginateToc([])).toEqual([{ lines: [] }])
  })
  it('mały spis mieści się na jednej stronie, pusty rozdział to „Bez kategorii”', () => {
    const pages = paginateToc([mk('', 2)])
    expect(pages).toHaveLength(1)
    expect(pages[0].lines[0]).toEqual({ type: 'chapter', title: 'Bez kategorii' })
    expect(pages[0].lines).toHaveLength(3)
  })
  it('30 wpisów w 3 rozdziałach → 2 strony, każda ≤ 24 linie', () => {
    const pages = paginateToc([mk('Zupy', 10), mk('Ciasta', 10, 11), mk('Dania', 10, 21)])
    expect(pages).toHaveLength(2)
    pages.forEach((p) => expect(p.lines.length).toBeLessThanOrEqual(24))
    expect(pages.flatMap((p) => p.lines).filter((l) => l.type === 'entry')).toHaveLength(30)
  })
  it('nagłówek rozdziału nie zostaje sam na dole strony', () => {
    // 23 linie (1+22) + nagłówek → byłby 24. linią, więc przechodzi na stronę 2
    const pages = paginateToc([mk('Zupy', 22), mk('Ciasta', 3, 23)])
    expect(pages[0].lines.at(-1).type).toBe('entry')
    expect(pages[1].lines[0]).toEqual({ type: 'chapter', title: 'Ciasta' })
  })
  it('rozdział przeniesiony na kolejną stronę ma „(cd.)”', () => {
    const pages = paginateToc([mk('Zupy', 30)])
    expect(pages[0].lines[0].title).toBe('Zupy')
    expect(pages[1].lines[0]).toEqual({ type: 'chapter', title: 'Zupy (cd.)' })
  })
})

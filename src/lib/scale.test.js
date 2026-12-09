import { describe, it, expect } from 'vitest'
import { parseServings, scaleIngredient, formatAmount, MEASURES } from './scale.js'

describe('parseServings', () => {
  it('wyciąga pierwszą liczbę całkowitą > 0', () => {
    expect(parseServings('4')).toBe(4)
    expect(parseServings('4 porcje')).toBe(4)
    expect(parseServings('na 6 osób')).toBe(6)
    expect(parseServings('4-6 porcji')).toBe(4)
    expect(parseServings('0 lub 3')).toBe(3)
  })
  it('zwraca null bez liczby', () => {
    expect(parseServings('')).toBeNull()
    expect(parseServings(undefined)).toBeNull()
    expect(parseServings('kilka porcji')).toBeNull()
    expect(parseServings('0')).toBeNull()
  })
})

describe('formatAmount', () => {
  it('g/ml: do 10 od 100, do 5 poniżej, min 5', () => {
    expect(formatAmount(743, 'g')).toBe('740')
    expect(formatAmount(97, 'g')).toBe('95')
    expect(formatAmount(1, 'ml')).toBe('5')
    expect(formatAmount(12, 'ml')).toBe('10')
  })
  it('dag do 1, min 1', () => {
    expect(formatAmount(2.4, 'dag')).toBe('2')
    expect(formatAmount(0.1, 'dkg')).toBe('1')
  })
  it('kg/l do ¼ z przecinkiem', () => {
    expect(formatAmount(1.5, 'kg')).toBe('1,5')
    expect(formatAmount(0.75, 'l')).toBe('0,75')
    expect(formatAmount(3, 'l')).toBe('3')
  })
  it('reszta do ¼ z ułamkami', () => {
    expect(formatAmount(0.25, '')).toBe('¼')
    expect(formatAmount(0.5, '')).toBe('½')
    expect(formatAmount(0.75, '')).toBe('¾')
    expect(formatAmount(1.5, '')).toBe('1½')
    expect(formatAmount(2.25, '')).toBe('2¼')
    expect(formatAmount(0.01, '')).toBe('¼')
  })
})

describe('scaleIngredient', () => {
  const cases = [
    ['1 kg buraków', 2, '2 kg buraków'],
    ['500 g mąki', 1.5, '750 g mąki'],
    ['1/2 szklanki mleka', 2, '1 szklanka mleka'],
    ['½ szklanki', 3, '1½ szklanki'],
    ['2 łyżki cukru', 3, '6 łyżek cukru'],
    ['5 łyżek cukru', 0.2, '1 łyżka cukru'],
    ['pół kostki masła', 2, '1 kostka masła'],
    ['2–3 jajka', 2, '4–6 jajek'],
    ['2-3 jajka', 2, '4-6 jajek'],
    ['1 jajko', 2, '2 jajka'],
    ['1 jajko', 5, '5 jajek'],
    ['1 jajko', 22, '22 jajka'],
    ['1 jajko', 12, '12 jajek'],
    ['sól do smaku', 2, 'sól do smaku'],
    ['szczypta pieprzu', 3, 'szczypta pieprzu'],
    ['mąka typu 450', 2, 'mąka typu 450'],
    ['- 1,5 l wody', 2, '- 3 l wody'],
    ['• 1.5 l wody', 2, '• 3 l wody'],
    ['3 ząbki czosnku', 0.5, '1½ ząbka czosnku'],
    ['1 1/2 szklanki mąki', 2, '3 szklanki mąki'],
    ['1½ szklanki mąki', 2, '3 szklanki mąki'],
    ['półtorej szklanki', 2, '3 szklanki'],
    ['ćwierć łyżeczki soli', 2, '½ łyżeczki soli'],
    ['250g masła', 2, '500g masła'],
    ['2 dag sera', 1.5, '3 dag sera'],
    ['2 cebule', 2, '4 cebule'],
    ['1 puszka tuńczyka', 3, '3 puszki tuńczyka'],
    ['2 jaja', 2, '4 jaja'],
    ['2 jaja', 3, '6 jaj'],
    ['1 kg mąki', 1, '1 kg mąki'],
    ['1/2  szklanki', 1, '1/2  szklanki'],
    // numerowane listy
    ['1. mąka 500 g', 2, '1. mąka 500 g'],
    ['1) 2 jajka', 2, '1) 4 jajka'],
    ['2. 500 g mąki', 2, '2. 1000 g mąki'],
    ['10) 1/2 szklanki mleka', 2, '10) 1 szklanka mleka'],
    ['1.5 l wody', 2, '3 l wody'],
    // „Nazwa – ilość” / „Nazwa: ilość”
    ['Mąka – 500 g', 2, 'Mąka – 1000 g'],
    ['Masło: 200 g', 2, 'Masło: 400 g'],
    ['Jajka – 2 szt.', 2, 'Jajka – 4 szt.'],
    ['Mąka - 500 g', 2, 'Mąka - 1000 g'],
    ['Mąka — 500 g', 2, 'Mąka — 1000 g'],
    ['- Cukier: 2 łyżki', 2, '- Cukier: 4 łyżki'],
    ['Masło: pół kostki', 2, 'Masło: 1 kostka'],
    ['Mąka typu 450 – 500 g', 2, 'Mąka typu 450 – 1000 g'],
    ['Sól – do smaku', 2, 'Sól – do smaku'],
    ['mąka typu 450', 3, 'mąka typu 450'],
    ['mąka pszenno-żytnia', 2, 'mąka pszenno-żytnia'],
    // nowe miary
    ['1 litr mleka', 2, '2 litry mleka'],
    ['1 litr mleka', 0.5, '½ litra mleka'],
    ['2 litry wody', 3, '6 litrów wody'],
    ['1 torebka cukru waniliowego', 2, '2 torebki cukru waniliowego'],
    ['1 torebka cukru waniliowego', 5, '5 torebek cukru waniliowego'],
    ['1 pęczek koperku', 2, '2 pęczki koperku'],
    ['1 pęczek koperku', 0.5, '½ pęczka koperku'],
    ['1 główka czosnku', 3, '3 główki czosnku'],
    ['1 szczypta soli', 2, '2 szczypty soli'],
    ['2 kromki chleba', 3, '6 kromek chleba'],
    ['100 gramów sera', 1.5, '150 gramów sera'],
    ['1 gram drożdży', 2, '5 gramów drożdży'],
    ['333 gramy mąki', 1, '333 gramy mąki'],
    ['333 gramy mąki', 2, '670 gramów mąki'],
    ['2 dekagramy drożdży', 1.5, '3 dekagramy drożdży'],
    ['1 kilogram ziemniaków', 2, '2 kilogramy ziemniaków'],
    ['1 kilogram ziemniaków', 1.5, '1½ kilograma ziemniaków'],
  ]
  it.each(cases)('%s ×%s → %s', (line, factor, expected) => {
    expect(scaleIngredient(line, factor)).toBe(expected)
  })
  it('skaluje tylko pierwszą ilość', () => {
    expect(scaleIngredient('2 łyżki cukru (ok. 20 g)', 2)).toBe('4 łyżki cukru (ok. 20 g)')
  })
})

describe('MEASURES', () => {
  it('zawiera odmiany szklanki', () => {
    const m = MEASURES.find((x) => x.forms[0] === 'szklanka')
    expect(m.forms).toEqual(['szklanka', 'szklanki', 'szklanek'])
    expect(m.fraction).toBe('szklanki')
  })
})

describe('scaleIngredient: wielka litera', () => {
  it('słowne ilości z wielkiej litery', () => {
    expect(scaleIngredient('Pół kostki masła', 2)).toBe('1 kostka masła')
    expect(scaleIngredient('Półtorej szklanki mleka', 2)).toBe('3 szklanki mleka')
    expect(scaleIngredient('Ćwierć łyżeczki soli', 2)).toBe('½ łyżeczki soli')
  })
  it('zachowuje wielką literę miary', () => {
    expect(scaleIngredient('2 Jajka', 2)).toBe('4 Jajka')
    expect(scaleIngredient('1 Jajko', 2)).toBe('2 Jajka')
    expect(scaleIngredient('1 Szklanka mąki', 3)).toBe('3 Szklanki mąki')
  })
})

import { describe, expect, it } from 'vitest'
import { splitTitle, toggleChecked } from './checklist.js'

describe('splitTitle', () => {
  it('dzieli przed słowem babci', () => {
    expect(splitTitle('Barszcz czerwony babci Celinki')).toEqual(['Barszcz czerwony', 'babci Celinki'])
  })
  it('bez słowa kluczowego zwraca całość', () => {
    expect(splitTitle('Sernik')).toEqual(['Sernik', ''])
  })
  it('słowo na początku nie dzieli', () => {
    expect(splitTitle('Od razu gotowe')).toEqual(['Od razu gotowe', ''])
  })
  it('dzieli przed „od”', () => {
    expect(splitTitle('Pierogi od cioci')).toEqual(['Pierogi', 'od cioci'])
  })
})

describe('toggleChecked', () => {
  it('odznacza zaznaczony', () => {
    expect(toggleChecked(new Set([1]), 1).size).toBe(0)
  })
  it('zaznacza nowy bez zmiany wejścia', () => {
    const input = new Set()
    const out = toggleChecked(input, 2)
    expect([...out]).toEqual([2])
    expect(input.size).toBe(0)
  })
})

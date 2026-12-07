import { describe, it, expect } from 'vitest'
import { nextPosition, assignPosition, formatChapterLabel, sortForChapter } from './recipe.js'

const all = [
  { id: 'a', recipeCategory: 'Zupy', position: '1' },
  { id: 'b', recipeCategory: 'Zupy', position: '3' },
]

describe('nextPosition', () => {
  it('zwraca max+1 w kategorii', () => expect(nextPosition(all, 'Zupy')).toBe('4'))
  it('zwraca 1 dla kategorii bez przepisów', () => expect(nextPosition(all, 'Ciasta i desery')).toBe('1'))
  it('zwraca pusty tekst bez kategorii', () => expect(nextPosition(all, '')).toBe(''))
  it('pomija przepis selfId', () => expect(nextPosition(all, 'Zupy', 'b')).toBe('2'))
  it('ignoruje puste i nienumeryczne numery', () =>
    expect(nextPosition([{ id: 'x', recipeCategory: 'Zupy', position: '' }, { id: 'y', recipeCategory: 'Zupy', position: 'abc' }], 'Zupy')).toBe('1'))
})

describe('assignPosition', () => {
  it('zachowuje numer, gdy kategoria się nie zmieniła', () =>
    expect(assignPosition({ recipeCategory: 'Zupy' }, { recipeCategory: 'Zupy', position: '3' }, all)).toBe('3'))
  it('nadaje kolejny numer po zmianie kategorii', () => {
    const list = [...all, { id: 'c', recipeCategory: 'Pieczywo', position: '5' }]
    expect(assignPosition({ recipeCategory: 'Pieczywo' }, { recipeCategory: 'Zupy', position: '3' }, list)).toBe('6')
  })
  it('nadaje numer przepisowi z pustym position', () =>
    expect(assignPosition({ id: 'a', recipeCategory: 'Zupy' }, { id: 'a', recipeCategory: 'Zupy', position: '' }, all)).toBe('4'))
  it('nadaje numer nowemu przepisowi', () =>
    expect(assignPosition({ recipeCategory: 'Zupy' }, undefined, all)).toBe('4'))
})

describe('formatChapterLabel', () => {
  it('kategoria i numer', () => expect(formatChapterLabel({ recipeCategory: 'Zupy', position: '3' })).toBe('ZUPY · 03'))
  it('dwucyfrowy numer', () => expect(formatChapterLabel({ recipeCategory: 'Zupy', position: '12' })).toBe('ZUPY · 12'))
  it('bez numeru', () => expect(formatChapterLabel({ recipeCategory: 'Zupy', position: '' })).toBe('ZUPY'))
  it('bez kategorii', () => expect(formatChapterLabel({ recipeCategory: '', position: '2' })).toBe(''))
})

describe('sortForChapter', () => {
  it('sortuje po numerze, puste na końcu, remisy po createdAt', () => {
    const input = [
      { position: '2' },
      { position: '' },
      { position: '1', createdAt: '2026-12-02' },
      { position: '1', createdAt: '2026-12-01' },
    ]
    const out = sortForChapter(input)
    expect(out.map((r) => [r.position, r.createdAt])).toEqual([
      ['1', '2026-12-01'],
      ['1', '2026-12-02'],
      ['2', undefined],
      ['', undefined],
    ])
    expect(input[0].position).toBe('2')
  })
})

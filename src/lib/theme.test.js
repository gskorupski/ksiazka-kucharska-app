import { describe, it, expect } from 'vitest'
import { CATEGORIES } from './recipe.js'
import { categoryColor } from './theme.js'

describe('categoryColor', () => {
  it('każda kategoria ma kolor #RRGGBB', () => {
    for (const c of CATEGORIES) expect(categoryColor(c)).toMatch(/^#[0-9A-Fa-f]{6}$/)
  })
  it('kolory ośmiu kategorii są różne', () => {
    expect(new Set(CATEGORIES.map(categoryColor)).size).toBe(CATEGORIES.length)
  })
  it('nieznana lub pusta kategoria dostaje kolor piasku', () => {
    expect(categoryColor('')).toBe('#C9B893')
    expect(categoryColor(undefined)).toBe('#C9B893')
    expect(categoryColor('Coś innego')).toBe('#C9B893')
  })
})

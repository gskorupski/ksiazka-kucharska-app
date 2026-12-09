import { describe, it, expect } from 'vitest'
import { toCsv, toJson, backupFileName } from './backup.js'
import { COLUMNS, emptyRecipe } from './recipe.js'

const rec = (over) => ({ ...emptyRecipe(), ...over })
const HEADER = COLUMNS.join(';')

describe('toCsv', () => {
  it('zaczyna od BOM i nagłówka z COLUMNS, linie kończą się \\r\\n', () => {
    const csv = toCsv([])
    expect(csv).toBe('﻿' + HEADER + '\r\n')
  })
  it('kolejność pól = COLUMNS', () => {
    const r = rec({ id: 'a', name: 'Zupa', author: 'Mama' })
    const row = toCsv([r]).split('\r\n')[1].split(';')
    expect(row[COLUMNS.indexOf('id')]).toBe('a')
    expect(row[COLUMNS.indexOf('name')]).toBe('Zupa')
    expect(row[COLUMNS.indexOf('author')]).toBe('Mama')
    expect(row).toHaveLength(COLUMNS.length)
  })
  it('pole ze średnikiem w cudzysłowie', () => {
    expect(toCsv([rec({ name: 'sól; pieprz' })])).toContain('"sól; pieprz"')
  })
  it('cudzysłów podwojony', () => {
    expect(toCsv([rec({ name: 'Babcia "Gienia"' })])).toContain('"Babcia ""Gienia"""')
  })
  it('nowa linia w polu zachowana w cudzysłowie', () => {
    const csv = toCsv([rec({ recipeIngredient: '1 jajko\n2 łyżki cukru' })])
    expect(csv).toContain('"1 jajko\n2 łyżki cukru"')
    expect(csv).not.toContain('\r\n2 łyżki')
  })
  it('polskie znaki bez zmian, bez zbędnych cudzysłowów', () => {
    const csv = toCsv([rec({ name: 'Żurek zażółć gęślą jaźń' })])
    expect(csv).toContain(';Żurek zażółć gęślą jaźń;')
    expect(csv).not.toContain('"')
  })
})

describe('toJson', () => {
  it('zawiera exportedAt, columns i recipes, wcięcia 2', () => {
    const r = rec({ id: 'a', name: 'Zupa' })
    const text = toJson([r], new Date('2026-12-09T10:00:00Z'))
    const data = JSON.parse(text)
    expect(data.exportedAt).toBe('2026-12-09T10:00:00.000Z')
    expect(data.columns).toEqual(COLUMNS)
    expect(data.recipes).toEqual([r])
    expect(text).toContain('\n  "exportedAt"')
  })
})

describe('backupFileName', () => {
  it('używa lokalnej daty', () => {
    expect(backupFileName(new Date(2026, 11, 9, 23, 30), 'csv')).toBe('kopia-przepisow-2026-12-09.csv')
    expect(backupFileName(new Date(2026, 0, 5), 'json')).toBe('kopia-przepisow-2026-01-05.json')
  })
})

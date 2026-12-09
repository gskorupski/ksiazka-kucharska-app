import { describe, it, expect } from 'vitest'
import { findDurations, formatDuration, formatClock } from './timers.js'

const secs = (t) => findDurations(t).map((d) => d.seconds)

describe('findDurations', () => {
  it('minuty', () => expect(secs('Zalej bulionem, dodaj czosnek i gotuj ok. 40 minut.')).toEqual([2400]))
  it('ułamek z przecinkiem i kropką', () => {
    expect(secs('Piec 1,5 h')).toEqual([5400])
    expect(secs('Piec 1.5 h')).toEqual([5400])
  })
  it('zakres → dolna granica', () => {
    expect(secs('Gotować w osolonej wodzie 2–3 minuty od wypłynięcia.')).toEqual([120])
    expect(secs('2-3 min')).toEqual([120])
    expect(secs('2 — 3 min')).toEqual([120])
  })
  it('formy słowne', () => {
    expect(secs('pół godziny')).toEqual([1800])
    expect(secs('półtorej godziny')).toEqual([5400])
    expect(secs('kwadrans')).toEqual([900])
    expect(secs('pół minuty')).toEqual([30])
  })
  it('sekundy i skróty', () => {
    expect(secs('30 sekund')).toEqual([30])
    expect(secs('10 s')).toEqual([10])
    expect(secs('10 sek.')).toEqual([10])
    expect(secs('2 godz.')).toEqual([7200])
  })
  it('kilka czasów w kolejności, bez duplikatów', () => {
    expect(secs('piecz 1 godzinę, potem 10 min')).toEqual([3600, 600])
    expect(secs('10 min, potem 5 min, a na koniec 10 minut')).toEqual([600, 300])
  })
  it('czas złożony', () => {
    expect(secs('1 h 15 min')).toEqual([4500])
    expect(secs('1 godzinę 15 minut')).toEqual([4500])
    expect(findDurations('1 h 15 min')[0].label).toBe('1 h 15 min')
  })
  it('ignoruje nie-czasy', () => {
    expect(secs('temperatura 180°C')).toEqual([])
    expect(secs('Dodaj 2 jajka')).toEqual([])
    expect(secs('minutę')).toEqual([])
    expect(secs('5 minus 3')).toEqual([])
    expect(secs('Piec 60 minut w 170°C.')).toEqual([3600])
  })
  it('label', () => expect(findDurations('1,5 h')[0].label).toBe('1 h 30 min'))
})

describe('formatDuration', () => {
  it('przykłady', () => {
    expect(formatDuration(2400)).toBe('40 min')
    expect(formatDuration(3600)).toBe('1 h')
    expect(formatDuration(5400)).toBe('1 h 30 min')
    expect(formatDuration(45)).toBe('45 s')
    expect(formatDuration(90)).toBe('1 min 30 s')
  })
})

describe('formatClock', () => {
  it('przykłady', () => {
    expect(formatClock(2399)).toBe('39:59')
    expect(formatClock(5)).toBe('0:05')
    expect(formatClock(3900)).toBe('1:05:00')
  })
})

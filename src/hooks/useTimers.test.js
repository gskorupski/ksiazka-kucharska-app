import { describe, expect, it } from 'vitest'
import { expireTimers, pauseTimer, remainingOf, resumeTimer, startTimer } from './useTimers.js'

describe('minutniki (czysta logika)', () => {
  it('liczy pozostały czas ze znacznika czasu', () => {
    const [t] = startTimer([], 1, '2 min', 120, 1000)
    expect(remainingOf(t, 1000)).toBe(120)
    expect(remainingOf(t, 61000)).toBe(60)
    expect(remainingOf(t, 999999)).toBe(0)
  })

  it('pauza zamraża czas, wznowienie liczy od zamrożonego', () => {
    let l = startTimer([], 1, 'a', 120, 0)
    l = pauseTimer(l, 1, 30000)
    expect(l[0].running).toBe(false)
    expect(remainingOf(l[0], 500000)).toBe(90)
    l = resumeTimer(l, 1, 100000)
    expect(remainingOf(l[0], 130000)).toBe(60)
  })

  it('kończy minutnik dokładnie raz', () => {
    const l = startTimer(startTimer([], 1, 'a', 10, 0), 2, 'b', 100, 0)
    const r1 = expireTimers(l, 10000)
    expect(r1.finished.map((t) => t.id)).toEqual([1])
    expect(r1.list[0]).toMatchObject({ done: true, running: false })
    expect(r1.list[1].running).toBe(true)
    expect(expireTimers(r1.list, 20000).finished).toEqual([])
  })

  it('czas po uśpieniu karty (skok zegara) kończy minutnik', () => {
    const l = startTimer([], 1, 'a', 60, 0)
    expect(expireTimers(l, 3600000).finished).toHaveLength(1)
  })

  it('nie wznawia zakończonego', () => {
    const l = expireTimers(startTimer([], 1, 'a', 1, 0), 5000).list
    expect(resumeTimer(l, 1, 6000)[0].running).toBe(false)
  })
})

import { useCallback, useEffect, useRef, useState } from 'react'

// Minutniki oparte na znacznikach czasu: pozostały czas = endsAt − now(), więc uśpiona karta
// nie gubi czasu. Stan tyka co 1 s tylko gdy któryś minutnik działa.
// Zakończenie: minutnik dostaje done: true, running: false, a opcja `onDone(timer)` jest
// wywoływana dokładnie raz dla każdego minutnika.

export function remainingOf(t, nowMs) {
  if (t.running) return Math.max(0, Math.ceil((t.endsAt - nowMs) / 1000))
  return t.remainingWhenPaused ?? 0
}

export function startTimer(list, id, label, seconds, nowMs) {
  const timer = { id, label, total: seconds, endsAt: nowMs + seconds * 1000, remainingWhenPaused: null, running: true, done: false }
  return [...list, timer]
}

export function pauseTimer(list, id, nowMs) {
  return list.map((t) => (t.id === id && t.running
    ? { ...t, running: false, endsAt: null, remainingWhenPaused: remainingOf(t, nowMs) }
    : t))
}

export function resumeTimer(list, id, nowMs) {
  return list.map((t) => (t.id === id && !t.running && !t.done
    ? { ...t, running: true, endsAt: nowMs + (t.remainingWhenPaused ?? 0) * 1000, remainingWhenPaused: null }
    : t))
}

// Zwraca { list, finished } – minutniki, którym właśnie upłynął czas.
export function expireTimers(list, nowMs) {
  const finished = []
  const next = list.map((t) => {
    if (t.running && t.endsAt - nowMs <= 0) {
      const d = { ...t, running: false, done: true, endsAt: null, remainingWhenPaused: 0 }
      finished.push(d)
      return d
    }
    return t
  })
  return { list: next, finished }
}

export function useTimers(now = () => Date.now(), { onDone } = {}) {
  const [raw, setRaw] = useState([])
  const rawRef = useRef(raw)
  const nowRef = useRef(now)
  const doneRef = useRef(onDone)
  const idRef = useRef(0)
  nowRef.current = now
  doneRef.current = onDone

  const commit = useCallback((list) => {
    rawRef.current = list
    setRaw(list)
  }, [])

  const tick = useCallback(() => {
    const { list, finished } = expireTimers(rawRef.current, nowRef.current())
    commit(list) // nowa tablica = ponowny render, czyli odświeżenie odliczania
    finished.forEach((t) => doneRef.current?.(t))
  }, [commit])

  const anyRunning = raw.some((t) => t.running)
  useEffect(() => {
    if (!anyRunning) return undefined
    const h = setInterval(tick, 1000)
    return () => clearInterval(h)
  }, [anyRunning, tick])

  const start = useCallback((label, seconds) => {
    idRef.current += 1
    commit(startTimer(rawRef.current, idRef.current, label, seconds, nowRef.current()))
  }, [commit])
  const pause = useCallback((id) => commit(pauseTimer(rawRef.current, id, nowRef.current())), [commit])
  const resume = useCallback((id) => commit(resumeTimer(rawRef.current, id, nowRef.current())), [commit])
  const remove = useCallback((id) => commit(rawRef.current.filter((t) => t.id !== id)), [commit])

  const nowMs = nowRef.current()
  const timers = raw.map((t) => ({
    id: t.id, label: t.label, total: t.total, running: t.running, done: t.done, remaining: remainingOf(t, nowMs),
  }))
  return { timers, start, pause, resume, remove }
}

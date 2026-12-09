import { useEffect, useState } from 'react'

// Trzyma ekran włączony (Screen Wake Lock), dopóki `active`. Bez wsparcia: { supported: false };
// odmowa przeglądarki (np. oszczędzanie baterii): { failed: true }.
export function useWakeLock(active = true) {
  const supported = typeof navigator !== 'undefined' && 'wakeLock' in navigator && !!navigator.wakeLock?.request
  const [locked, setLocked] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!active || !supported) return undefined
    let sentinel = null
    let cancelled = false
    let pending = false // równoległe request() (np. szybkie przełączanie kart) nie gubią blokady

    const onRelease = () => { if (!cancelled) setLocked(false) }
    async function request() {
      if (pending || (sentinel && !sentinel.released)) return
      pending = true
      try {
        const s = await navigator.wakeLock.request('screen')
        if (cancelled) {
          s.release().catch(() => {})
          return
        }
        sentinel = s
        s.addEventListener('release', onRelease)
        setLocked(true)
        setFailed(false)
      } catch {
        if (!cancelled) {
          setLocked(false)
          setFailed(true)
        }
      } finally {
        pending = false
      }
    }
    const onVisible = () => { if (document.visibilityState === 'visible') request() }

    request()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisible)
      if (sentinel) {
        sentinel.removeEventListener('release', onRelease)
        sentinel.release().catch(() => {})
      }
    }
  }, [active, supported])

  return { supported, locked, failed }
}

import { useEffect, useState } from 'react'

// Trzyma ekran włączony (Screen Wake Lock), dopóki `active`. Bez wsparcia: { supported: false }.
export function useWakeLock(active = true) {
  const supported = typeof navigator !== 'undefined' && 'wakeLock' in navigator && !!navigator.wakeLock?.request
  const [locked, setLocked] = useState(false)

  useEffect(() => {
    if (!active || !supported) return undefined
    let sentinel = null
    let cancelled = false

    const onRelease = () => { if (!cancelled) setLocked(false) }
    async function request() {
      if (sentinel && !sentinel.released) return
      try {
        const s = await navigator.wakeLock.request('screen')
        if (cancelled) {
          s.release().catch(() => {})
          return
        }
        sentinel = s
        s.addEventListener('release', onRelease)
        setLocked(true)
      } catch {
        setLocked(false)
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

  return { supported, locked }
}

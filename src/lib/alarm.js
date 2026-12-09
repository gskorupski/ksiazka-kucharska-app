// Sygnał końca minutnika: 3 krótkie piknięcia (Web Audio, ~880 Hz) + wibracja.
// Kontekst audio powstaje leniwie – najlepiej w geście użytkownika (unlockAudio przy starcie
// minutnika), bo przeglądarki blokują dźwięk bez interakcji. Nigdy nie rzuca wyjątków.

let ctx = null

function getCtx() {
  if (ctx) return ctx
  const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)
  if (!AC) return null
  try {
    ctx = new AC()
  } catch {
    ctx = null
  }
  return ctx
}

// Wywołaj w obsłudze kliknięcia – odblokowuje dźwięk na późniejszy alarm.
export function unlockAudio() {
  try {
    const c = getCtx()
    if (c && c.state === 'suspended') c.resume?.()
  } catch { /* brak dźwięku */ }
}

export function playAlarm() {
  try {
    navigator.vibrate?.([300, 150, 300])
  } catch { /* brak wibracji */ }
  try {
    const c = getCtx()
    if (!c) return
    if (c.state === 'suspended') c.resume?.()
    const t0 = c.currentTime
    for (let i = 0; i < 3; i++) {
      const osc = c.createOscillator()
      const gain = c.createGain()
      const start = t0 + i * 0.35
      osc.type = 'sine'
      osc.frequency.value = 880
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.exponentialRampToValueAtTime(0.4, start + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.22)
      osc.connect(gain)
      gain.connect(c.destination)
      osc.start(start)
      osc.stop(start + 0.25)
    }
  } catch { /* brak dźwięku */ }
}

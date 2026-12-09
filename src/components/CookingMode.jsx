import { useEffect, useRef, useState } from 'react'
import { displayName, lines } from '../lib/recipe.js'
import { toggleChecked } from '../lib/checklist.js'
import { parseServings, scaleIngredient } from '../lib/scale.js'
import { useWakeLock } from '../hooks/useWakeLock.js'
import { useTimers } from '../hooks/useTimers.js'
import { findDurations } from '../lib/timers.js'
import { playAlarm, unlockAudio } from '../lib/alarm.js'
import { setNavGuard } from '../lib/navGuard.js'
import TimerBar from './TimerBar.jsx'
import ServingsControl from './ServingsControl.jsx'
import { Check, ChevronLeft, ChevronRight, ListChecks, Play, X } from './Icon.jsx'

const FONT_SIZES = [22, 26, 30, 36]
const FONT_KEY = 'kk.cookFont'
const DEFAULT_FONT = 1
const SWIPE_MIN = 50
const ALARM_REPEAT_MS = 3000 // alarm powtarzany, dopóki komunikat „Minął czas” jest otwarty…
const ALARM_MAX_MS = 120000 // …ale najwyżej 2 minuty
const LEAVE_MSG = 'Minutniki są włączone. Zakończyć gotowanie?'

function readFont() {
  try {
    const n = parseInt(localStorage.getItem(FONT_KEY), 10)
    return n >= 0 && n < FONT_SIZES.length ? n : DEFAULT_FONT
  } catch {
    return DEFAULT_FONT
  }
}

// Lista składników z odhaczaniem i porcjami – wspólna dla panelu i przepisu bez kroków.
function IngredientList({ ingredients, base, servings, setServings, checked, setChecked }) {
  const factor = base ? servings / base : servings
  return (
    <>
      <ServingsControl base={base} value={servings} onChange={setServings} />
      <ul className="ingredients checklist cook-ingredients">
        {ingredients.map((text, i) => {
          const on = checked.has(i)
          return (
            <li key={i}>
              <button
                type="button"
                role="checkbox"
                aria-checked={on}
                className={`check-row${on ? ' done' : ''}`}
                onClick={() => setChecked((c) => toggleChecked(c, i))}
              >
                <span className="check-box">{on && <Check size={16} strokeWidth={3} />}</span>
                <span className="check-label">{scaleIngredient(text, factor)}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </>
  )
}

function IngredientsPanel({ onClose, openerRef, ...list }) {
  const closeRef = useRef(null)
  const dialogRef = useRef(null)
  // onClose bywa funkcją inline – trzymamy go w refie, by efekt fokusu działał raz na otwarcie.
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  useEffect(() => {
    // Fokus do panelu; po zamknięciu wraca do przycisku „Składniki” (przez ref – iOS Safari
    // nie fokusuje przycisków przy tapnięciu, więc document.activeElement jest zawodny).
    closeRef.current?.focus()
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onCloseRef.current()
      } else if (e.key === 'Tab') {
        const items = [...dialogRef.current.querySelectorAll('button:not([disabled])')]
        if (!items.length) return
        const first = items[0]
        const lastEl = items[items.length - 1]
        const active = document.activeElement
        if (!dialogRef.current.contains(active)) {
          e.preventDefault()
          first.focus()
        } else if (e.shiftKey && active === first) {
          e.preventDefault()
          lastEl.focus()
        } else if (!e.shiftKey && active === lastEl) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      openerRef.current?.focus?.()
    }
  }, [openerRef])
  return (
    <div className="cook-panel-backdrop" onClick={onClose}>
      <div
        className="cook-panel"
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cook-panel-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="cook-panel-head">
          <h2 id="cook-panel-title">Składniki</h2>
          <button ref={closeRef} type="button" className="cook-btn" onClick={onClose}><X size={22} /> Zamknij</button>
        </div>
        <div className="cook-panel-body">
          <IngredientList {...list} />
        </div>
      </div>
    </div>
  )
}

export default function CookingMode({ recipe, onExit }) {
  const steps = lines(recipe.recipeInstructions)
  const ingredients = lines(recipe.recipeIngredient)
  const base = parseServings(recipe.recipeYield)
  const [servings, setServings] = useState(base ?? 1)
  const [checked, setChecked] = useState(() => new Set())
  const [step, setStep] = useState(0)
  const [finished, setFinished] = useState(false)
  const [panel, setPanel] = useState(false)
  const [fontIdx, setFontIdx] = useState(readFont)
  const [dir, setDir] = useState('next')
  const [noteDismissed, setNoteDismissed] = useState(false)
  const { supported, failed: wakeFailed } = useWakeLock(true)
  const [alerts, setAlerts] = useState([])
  const alertRef = useRef()
  alertRef.current = (t) => {
    playAlarm()
    setPanel(false) // komunikat i jego „OK” nie mogą zostać pod panelem składników
    setAlerts((a) => [...a, { id: t.id, label: t.label }])
  }
  const { timers, start, pause, resume, remove } = useTimers(undefined, { onDone: (t) => alertRef.current(t) })
  const swipe = useRef(null)
  const ingBtnRef = useRef(null)
  const bodyRef = useRef(null)

  const total = steps.length
  const last = step === total - 1

  const next = () => {
    if (!total || finished) return
    setDir('next')
    if (last) setFinished(true)
    else setStep(step + 1)
  }
  const prev = () => {
    if (!total) return
    setDir('prev')
    if (finished) setFinished(false)
    else if (step > 0) setStep(step - 1)
  }
  const restart = () => {
    setDir('prev')
    setFinished(false)
    setStep(0)
  }

  const changeFont = (delta) => {
    const n = Math.min(FONT_SIZES.length - 1, Math.max(0, fontIdx + delta))
    setFontIdx(n)
    try { localStorage.setItem(FONT_KEY, String(n)) } catch { /* brak localStorage */ }
  }

  useEffect(() => { bodyRef.current?.scrollTo?.(0, 0) }, [step, finished])

  // Strzałki klawiatury (gdy panel składników zamknięty).
  const keyRef = useRef()
  keyRef.current = (e) => {
    if (panel) return
    if (e.key === 'ArrowRight') next()
    else if (e.key === 'ArrowLeft') prev()
  }
  useEffect(() => {
    const h = (e) => keyRef.current(e)
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])

  // Przesunięcie palcem: poziomo ≥ 50 px i więcej niż pionowo.
  const onPointerDown = (e) => { swipe.current = { x: e.clientX, y: e.clientY } }
  const onPointerUp = (e) => {
    const s = swipe.current
    swipe.current = null
    if (!s) return
    const dx = e.clientX - s.x
    const dy = e.clientY - s.y
    if (Math.abs(dx) >= SWIPE_MIN && Math.abs(dx) > Math.abs(dy)) (dx < 0 ? next : prev)()
  }

  const startTimer = (label, seconds) => {
    unlockAudio()
    start(`${label} – krok ${step + 1}`, seconds)
  }
  const dismissAlert = (id) => {
    setAlerts((a) => a.filter((x) => x.id !== id))
    remove(id)
  }
  // Minutniki działające lub wstrzymane – ich utrata wymaga potwierdzenia.
  const pendingTimers = timers.some((t) => !t.done)
  const leavingRef = useRef(false)
  const exit = () => {
    if (pendingTimers && !window.confirm(LEAVE_MSG)) return
    leavingRef.current = true // potwierdzone – strażnik nie pyta drugi raz
    onExit()
  }

  // Systemowe „wstecz” (zmiana adresu) też pyta, gdy są minutniki; odmowa zostawia tryb gotowania.
  const pendingRef = useRef(pendingTimers)
  pendingRef.current = pendingTimers
  useEffect(() => setNavGuard((hash) => {
    if (leavingRef.current || hash === `#/gotuj/${recipe.id}` || !pendingRef.current) return true
    if (window.confirm(LEAVE_MSG)) {
      leavingRef.current = true
      return true
    }
    return false
  }), [recipe.id])

  // Alarm powtarzany co 3 s, dopóki jest nowy komunikat „Minął czas” (maks. 2 min od ostatniego).
  const lastAlert = alerts.length ? alerts[alerts.length - 1].id : null
  useEffect(() => {
    if (lastAlert == null) return undefined
    const startedAt = Date.now()
    const h = setInterval(() => {
      if (Date.now() - startedAt >= ALARM_MAX_MS) clearInterval(h)
      else playAlarm()
    }, ALARM_REPEAT_MS)
    return () => clearInterval(h)
  }, [lastAlert])
  const durations = finished || !total ? [] : findDurations(steps[step])

  const listProps = { ingredients, base, servings, setServings, checked, setChecked }
  const signature = recipe.author ? `— ${recipe.author}` : ''

  return (
    <div className="cook" style={{ '--cook-font': `${FONT_SIZES[fontIdx]}px` }}>
      <header className="cook-head">
        <div className="cook-title">
          <h1 className="cook-name">{displayName(recipe)}</h1>
          <p className="cook-count" aria-live="polite">
            {total ? (finished ? 'Gotowe' : `Krok ${step + 1} z ${total}`) : 'Składniki'}
          </p>
        </div>
        <div className="cook-tools">
          <button type="button" className="cook-btn cook-font" aria-label="Mniejsza czcionka" disabled={fontIdx === 0} onClick={() => changeFont(-1)}>A<small>−</small></button>
          <button type="button" className="cook-btn cook-font" aria-label="Większa czcionka" disabled={fontIdx === FONT_SIZES.length - 1} onClick={() => changeFont(1)}>A<small>+</small></button>
          <button type="button" className="cook-btn" onClick={exit}><X size={22} /> Zakończ</button>
        </div>
      </header>

      {(!supported || wakeFailed) && !noteDismissed && (
        <p className="cook-note" role="status">
          <span>Ekran może się wygaszać na tym urządzeniu</span>
          <button type="button" className="cook-note-x" aria-label="Zamknij informację" onClick={() => setNoteDismissed(true)}><X size={20} /></button>
        </p>
      )}

      {alerts.length > 0 && (
        <div className="timer-alerts">
          {alerts.map((a) => (
            <div key={a.id} className="timer-alert" role="alert">
              <span>Minął czas: {a.label}</span>
              <button type="button" className="cook-btn" onClick={() => dismissAlert(a.id)}>OK</button>
            </div>
          ))}
        </div>
      )}

      <TimerBar timers={timers} onPause={pause} onResume={resume} onRemove={dismissAlert} />

      {total === 0 ? (
        <>
          <div className="cook-body" ref={bodyRef}>
            <p className="cook-empty">Ten przepis nie ma jeszcze kroków</p>
            <IngredientList {...listProps} />
          </div>
          <footer className="cook-foot">
            <button type="button" className="cook-nav primary" onClick={exit}>Wróć do przepisu</button>
          </footer>
        </>
      ) : finished ? (
        <>
          <div className="cook-body cook-done" ref={bodyRef}>
            <h2 className="title cook-done-title">Smacznego!</h2>
            {signature && <p className="hand cook-done-sign">{signature}</p>}
          </div>
          <footer className="cook-foot cook-foot-col">
            <button type="button" className="cook-nav primary" onClick={exit}>Wróć do przepisu</button>
            <button type="button" className="cook-nav" onClick={restart}>Od początku</button>
          </footer>
        </>
      ) : (
        <>
          <div
            className="cook-body"
            ref={bodyRef}
            onPointerDown={onPointerDown}
            onPointerUp={onPointerUp}
            onPointerCancel={() => { swipe.current = null }}
          >
            <div className="cook-stepwrap">
              <p key={`${step}-${dir}`} className={`cook-step slide-${dir}`}>{steps[step]}</p>
              {durations.length > 0 && (
                <div className="cook-durations">
                  {durations.map((d) => (
                    <button key={d.seconds} type="button" className="cook-timer-start" onClick={() => startTimer(d.label, d.seconds)}>
                      <Play size={22} /> {d.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
          <footer className="cook-foot">
            {ingredients.length > 0 && (
              <button ref={ingBtnRef} type="button" className="cook-ing" onClick={() => setPanel(true)}>
                <ListChecks size={22} /> Składniki ({ingredients.length})
              </button>
            )}
            <div className="cook-foot-row">
              <button type="button" className="cook-nav" onClick={prev} disabled={step === 0}><ChevronLeft size={24} /> Wstecz</button>
              <button type="button" className="cook-nav primary" onClick={next}>
                {last ? <><Check size={24} /> Gotowe</> : <>Dalej <ChevronRight size={24} /></>}
              </button>
            </div>
          </footer>
        </>
      )}

      {panel && <IngredientsPanel onClose={() => setPanel(false)} openerRef={ingBtnRef} {...listProps} />}
    </div>
  )
}

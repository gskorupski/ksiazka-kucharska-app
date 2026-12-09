import { formatClock } from '../lib/timers.js'
import { Pause, Play, X } from './Icon.jsx'

// Pasek minutników u góry trybu gotowania – jeden „chip” na minutnik.
export default function TimerBar({ timers, onPause, onResume, onRemove }) {
  if (!timers.length) return <div data-slot="timers" />
  return (
    <div data-slot="timers" className="timer-bar" role="group" aria-label="Minutniki">
      {timers.map((t) => (
        <div key={t.id} className={`timer-chip${t.done ? ' done' : ''}${t.running ? '' : ' paused'}`}>
          <span className="timer-label">{t.label}</span>
          <span className="timer-clock" role="timer" aria-label={`${t.label}: ${formatClock(t.remaining)}`}>
            {t.done ? 'Koniec' : formatClock(t.remaining)}
          </span>
          {!t.done && (
            t.running
              ? <button type="button" className="timer-btn" aria-label="Wstrzymaj" onClick={() => onPause(t.id)}><Pause size={20} /></button>
              : <button type="button" className="timer-btn" aria-label="Wznów" onClick={() => onResume(t.id)}><Play size={20} /></button>
          )}
          <button type="button" className="timer-btn" aria-label="Usuń minutnik" onClick={() => onRemove(t.id)}><X size={20} /></button>
        </div>
      ))}
    </div>
  )
}

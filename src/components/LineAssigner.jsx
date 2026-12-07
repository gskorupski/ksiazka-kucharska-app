import { Check } from './Icon.jsx'
import { TYPES } from '../lib/ocrLines.js'

// Odczytane linie tekstu: każdą oznaczamy jako nazwę, składnik, krok albo pomijamy.
export default function LineAssigner({ lines, onChange, onApply, onCancel }) {
  const setType = (i, type) => onChange(lines.map((l, j) => (j === i ? { ...l, type } : l)))
  return (
    <div className="assigner">
      <p className="muted small">
        Aplikacja zgadła, co jest czym. Popraw tylko pomyłki i kliknij „Wstaw do pól”.
      </p>
      <ol className="assigner-list">
        {lines.map((l, i) => (
          <li key={i} className={`assigner-line type-${l.type}`}>
            <span className="assigner-text">{l.text}</span>
            <span className="segmented" role="group" aria-label="Rodzaj linii">
              {TYPES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={l.type === t.id ? 'on' : ''}
                  aria-pressed={l.type === t.id}
                  onClick={() => setType(i, t.id)}
                >
                  {l.type === t.id && <Check size={14} strokeWidth={3} />}
                  {t.label}
                </button>
              ))}
            </span>
          </li>
        ))}
      </ol>
      <div className="row-actions">
        <button type="button" className="action" onClick={onApply}><Check size={20} />Wstaw do pól</button>
        <button type="button" className="secondary" onClick={onCancel}>Anuluj</button>
      </div>
    </div>
  )
}

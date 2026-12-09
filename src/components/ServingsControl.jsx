import { Minus, Plus } from './Icon.jsx'

export const MIN_SERVINGS = 1
export const MAX_SERVINGS = 50
const FACTORS = [1, 2, 3]

// Z porcjami (base): „Porcje: N [−] [+]”. Bez porcji: mnożnik × 1 / × 2 / × 3 (value = mnożnik).
export default function ServingsControl({ base, value, onChange }) {
  if (!base) {
    return (
      <div className="servings" role="group" aria-label="Mnożnik składników">
        <span className="servings-label">Ilość:</span>
        <span className="servings-seg">
          {FACTORS.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={value === f}
              className={`servings-factor${value === f ? ' on' : ''}`}
              onClick={() => onChange(f)}
            >
              × {f}
            </button>
          ))}
        </span>
      </div>
    )
  }
  return (
    <div className="servings" role="group" aria-label="Liczba porcji">
      <span className="servings-label">Porcje:</span>
      <button
        type="button"
        className="servings-btn"
        aria-label="Mniej porcji"
        disabled={value <= MIN_SERVINGS}
        onClick={() => onChange(Math.max(MIN_SERVINGS, value - 1))}
      >
        <Minus size={20} />
      </button>
      <span className="servings-value" aria-live="polite">{value}</span>
      <button
        type="button"
        className="servings-btn"
        aria-label="Więcej porcji"
        disabled={value >= MAX_SERVINGS}
        onClick={() => onChange(Math.min(MAX_SERVINGS, value + 1))}
      >
        <Plus size={20} />
      </button>
      {value !== base && (
        <button type="button" className="servings-reset" onClick={() => onChange(base)}>przywróć</button>
      )}
    </div>
  )
}

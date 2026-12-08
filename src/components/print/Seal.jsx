// Pieczątka rozdziału: okrągły znak z nazwą kategorii (wersaliki) i numerem dwucyfrowym.
// Bez kategorii – nic. Bez numeru – sama nazwa.
export default function Seal({ category, position }) {
  if (!category) return null
  const n = parseInt(position, 10)
  const number = Number.isFinite(n) ? String(n).padStart(2, '0') : ''
  return (
    <div className={`seal${number ? '' : ' seal-name-only'}`} role="img" aria-label={number ? `${category}, ${number}` : category}>
      <div className="seal-inner">
        <span className="seal-name">{category}</span>
        {number && <span className="seal-number title">{number}</span>}
      </div>
    </div>
  )
}

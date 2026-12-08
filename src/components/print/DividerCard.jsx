import Seal from './Seal.jsx'

// Przekładka rozdziału: duża nazwa i pieczątka; tył pusty.
export default function DividerCard({ chapter, side = 'front' }) {
  if (side === 'back') {
    return (
      <article className="card-a5 back" style={{ '--print-scale': 1 }}>
        <div className="card-tab" aria-hidden="true" />
        <div className="card-content"><div className="ruled-fill" aria-hidden="true" /></div>
      </article>
    )
  }
  return (
    <article className="card-a5 front divider-card" style={{ '--print-scale': 1 }}>
      <div className="card-tab" aria-hidden="true" />
      <div className="card-content divider-content">
        <Seal category={chapter} />
        <h2 className="divider-title title">{chapter}</h2>
      </div>
    </article>
  )
}

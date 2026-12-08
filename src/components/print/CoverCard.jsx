import WriteLines from './WriteLines.jsx'

// Okładka segregatora: przód z tytułem i rokiem, tył z dedykacją (albo liniami do wpisania ręką). Bez zakładki.
export default function CoverCard({ side = 'front', dedication = '', year }) {
  const text = (dedication || '').trim()
  if (side === 'back') {
    return (
      <article className="card-a5 back cover-card" style={{ '--print-scale': 1 }}>
        <div className="card-content cover-back">
          {text ? (
            <p className="cover-dedication">{text}</p>
          ) : (
            <>
              <h2 className="cover-dla title">Dla…</h2>
              <WriteLines n={6} />
            </>
          )}
        </div>
      </article>
    )
  }
  return (
    <article className="card-a5 front cover-card" style={{ '--print-scale': 1 }}>
      <div className="card-content cover-front">
        <p className="cover-kicker hand">przepisy Skorupskich</p>
        <h1 className="cover-title title">
          Rodzinna książka <i>kucharska</i>
        </h1>
        <div className="cover-band" aria-hidden="true" />
        {year ? <p className="cover-year">{year}</p> : null}
      </div>
    </article>
  )
}

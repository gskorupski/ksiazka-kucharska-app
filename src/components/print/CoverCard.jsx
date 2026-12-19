import WriteLines from './WriteLines.jsx'
import coverUrl from '../../assets/okladka-druk.webp'

// Okładka segregatora: przód to gotowa grafika okładki (wariant D), tył z dedykacją (albo liniami do wpisania ręką). Bez zakładki.
export default function CoverCard({ side = 'front', dedication = '' }) {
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
      {/* Grafika zaczyna się za marginesem dziurek, żeby dziurkacz nie trafił w zdjęcia. */}
      <img className="cover-art" src={coverUrl} alt="Rodzinna książka kucharska – z rodzinnego stołu Skorupskich" />
    </article>
  )
}

// Spis treści: każda strona to osobna kartka A5 (przód ze spisem, tył w linie).
const label = (l) => {
  const head = [l.number, l.name].filter(Boolean).join(' · ')
  return l.author ? `${head} — ${l.author}` : head
}

export function TocCard({ page, first = false, side = 'front' }) {
  if (side === 'back') {
    return (
      <article className="card-a5 back toc-card" style={{ '--print-scale': 1 }}>
        <div className="card-tab" aria-hidden="true" />
        <div className="card-content"><div className="ruled-fill" aria-hidden="true" /></div>
      </article>
    )
  }
  return (
    <article className="card-a5 front toc-card" style={{ '--print-scale': 1 }}>
      <div className="card-tab" aria-hidden="true" />
      <div className="card-content">
        {first && <h2 className="toc-title title">Spis treści</h2>}
        <ul className="toc-lines">
          {page.lines.map((l, i) =>
            l.type === 'chapter' ? (
              <li key={i} className="toc-chapter title">{l.title}</li>
            ) : (
              <li key={i} className="toc-entry">{label(l)}</li>
            ),
          )}
        </ul>
      </div>
    </article>
  )
}

export default function TocCards({ pages, side = 'front' }) {
  return pages.map((page, i) => <TocCard key={i} page={page} first={i === 0} side={side} />)
}

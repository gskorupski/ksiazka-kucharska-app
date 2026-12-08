import NotesBlock from './NotesBlock.jsx'
import WriteLines from './WriteLines.jsx'

// Pusta kartka na nowy przepis do wypełnienia długopisem. Tył: Historia (3 linie) + notatki.
export default function BlankCard({ side = 'front' }) {
  if (side === 'back') {
    return (
      <article className="card-a5 back" style={{ '--print-scale': 1 }}>
        <div className="card-tab" aria-hidden="true" />
        <div className="card-content">
          <section className="card-section">
            <h3 className="card-h">Historia</h3>
            <WriteLines n={3} />
          </section>
          <NotesBlock />
        </div>
      </article>
    )
  }
  return (
    <article className="card-a5 front" style={{ '--print-scale': 1 }}>
      <div className="card-tab" aria-hidden="true" />
      <div className="card-content">
        <p className="card-eyebrow blank-label">Nowy przepis</p>
        <div className="notes-field blank-name"><span>Nazwa:</span><i /></div>
        <h3 className="card-h">Składniki</h3>
        <WriteLines n={8} />
        <h3 className="card-h">Przygotowanie</h3>
        <WriteLines fill />
      </div>
    </article>
  )
}

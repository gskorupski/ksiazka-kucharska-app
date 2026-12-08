import WriteLines from './WriteLines.jsx'

// „Nasze notatki”: pola do ręcznego wypełnienia i linie przerywane aż do dołu kartki.
export default function NotesBlock() {
  return (
    <section className="notes-block">
      <h3 className="card-h">Nasze notatki</h3>
      <div className="notes-field"><span>Gotowaliśmy:</span><i /></div>
      <div className="notes-field"><span>Kto:</span><i /></div>
      <WriteLines fill />
    </section>
  )
}

import { useMemo, useState } from 'react'
import { CATEGORIES, STATUSES, displayName, ids, statusLabel } from '../lib/recipe.js'
import Photo from './Photo.jsx'

export default function RecipeList({ recipes, authors, onOpen, onAdd }) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [author, setAuthor] = useState('')
  const [status, setStatus] = useState('')

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return recipes
      .filter((r) => !category || r.recipeCategory === category)
      .filter((r) => !author || r.author === author)
      .filter((r) => !status || r.status === status)
      .filter((r) => !q || [r.name, r.recipeIngredient, r.keywords, r.author].join(' ').toLowerCase().includes(q))
      .sort((a, b) => displayName(a).localeCompare(displayName(b), 'pl'))
  }, [recipes, query, category, author, status])

  const toTranscribe = recipes.filter((r) => r.status === 'do-przepisania').length

  return (
    <div className="list-screen">
      <input className="search" type="search" placeholder="Szukaj: nazwa, składnik, osoba…" value={query} onChange={(e) => setQuery(e.target.value)} />
      <div className="filters">
        <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Kategoria">
          <option value="">Wszystkie kategorie</option>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select value={author} onChange={(e) => setAuthor(e.target.value)} aria-label="Od kogo">
          <option value="">Od wszystkich</option>
          {authors.map((a) => <option key={a}>{a}</option>)}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status">
          <option value="">Każdy status</option>
          {STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
      </div>

      {toTranscribe > 0 && !status && (
        <button className="notice" onClick={() => setStatus('do-przepisania')}>
          📝 {toTranscribe} {toTranscribe === 1 ? 'przepis czeka' : 'przepisy czekają'} na przepisanie – pokaż
        </button>
      )}

      <p className="muted small count">{visible.length} z {recipes.length} przepisów</p>

      <ul className="cards">
        {visible.map((r) => {
          const cover = r.image ? { id: r.image } : ids(r.originals)[0] ? { id: ids(r.originals)[0] } : null
          return (
            <li key={r.id}>
              <button className="card" onClick={() => onOpen(r.id)}>
                <div className="card-img">
                  {cover ? <Photo photo={cover} /> : <span className="card-placeholder">🍲</span>}
                  <span className={`badge status-${r.status}`}>{statusLabel(r.status)}</span>
                </div>
                <div className="card-body">
                  <strong>{displayName(r)}</strong>
                  <small>{[r.recipeCategory, r.author].filter(Boolean).join(' · ') || ' '}</small>
                </div>
              </button>
            </li>
          )
        })}
      </ul>

      {recipes.length === 0 && (
        <div className="empty">
          <p><strong>Książka jest jeszcze pusta.</strong></p>
          <p className="muted">Zacznij od zdjęcia pierwszego przepisu z zeszytu.</p>
        </div>
      )}

      <button className="fab" onClick={onAdd} aria-label="Dodaj przepis">＋ Dodaj przepis</button>
    </div>
  )
}

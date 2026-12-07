import { useMemo, useState } from 'react'
import { CATEGORIES, STATUSES, displayName, formatChapterLabel, sortForChapter, statusLabel } from '../lib/recipe.js'
import { categoryColor } from '../lib/theme.js'
import { Camera, Check, Search } from './Icon.jsx'

const NONE = 'Bez kategorii'

export default function RecipeList({ recipes, authors, onOpen, onAdd }) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [author, setAuthor] = useState('')
  const [status, setStatus] = useState('')
  const [filtersOpen, setFiltersOpen] = useState(false)

  // Zakładki: tylko kategorie, w których są przepisy.
  const tabs = useMemo(() => {
    const used = new Set(recipes.map((r) => r.recipeCategory))
    const known = CATEGORIES.filter((c) => used.has(c))
    const others = [...used].filter((c) => c && !CATEGORIES.includes(c))
    return [...known, ...others]
  }, [recipes])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return recipes
      .filter((r) => !category || r.recipeCategory === category)
      .filter((r) => !author || r.author === author)
      .filter((r) => !status || r.status === status)
      .filter((r) => !q || [r.name, r.recipeIngredient, r.keywords, r.author].join(' ').toLowerCase().includes(q))
  }, [recipes, query, category, author, status])

  const groups = useMemo(() => {
    if (category) return [{ name: '', items: sortForChapter(visible) }]
    const order = [...tabs, NONE]
    return order
      .map((name) => ({
        name,
        items: sortForChapter(visible.filter((r) => (r.recipeCategory || NONE) === name)),
      }))
      .filter((g) => g.items.length)
  }, [visible, category, tabs])

  const toTranscribe = recipes.filter((r) => r.status === 'do-przepisania').length
  const activeFilters = (author ? 1 : 0) + (status ? 1 : 0)
  const filtersActive = Boolean(query.trim() || category || author || status)
  function clearFilters() {
    setQuery('')
    setCategory('')
    setAuthor('')
    setStatus('')
  }
  let index = 0

  return (
    <div className="list-screen">
      <p className="hand kicker">przepisy Skorupskich</p>
      <h1 className="title list-title">Rodzinna książka <i>kucharska</i></h1>

      <div className="search-row">
        <label className="search">
          <Search size={20} />
          <input type="search" placeholder="Szukaj przepisu…" aria-label="Szukaj przepisu lub składnika" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
        <button
          type="button" className="filters-toggle" aria-expanded={filtersOpen} aria-controls="filters-panel"
          onClick={() => setFiltersOpen((o) => !o)}
        >
          Filtry{activeFilters > 0 && ` (${activeFilters})`}
        </button>
      </div>
      {filtersOpen && (
        <div className="filters" id="filters-panel">
          <select value={author} onChange={(e) => setAuthor(e.target.value)} aria-label="Od kogo">
            <option value="">Od wszystkich</option>
            {authors.map((a) => <option key={a}>{a}</option>)}
          </select>
          <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status">
            <option value="">Każdy status</option>
            {STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </div>
      )}

      <div className="tabs" role="tablist" aria-label="Rozdziały">
        <button
          type="button" role="tab" aria-selected={!category} className="tab tab-all"
          onClick={() => setCategory('')}
        >
          Wszystkie
        </button>
        {tabs.map((c) => (
          <button
            key={c} type="button" role="tab" aria-selected={category === c} className="tab"
            style={{ background: categoryColor(c) }} onClick={() => setCategory(c)}
          >
            {c}
          </button>
        ))}
      </div>

      {toTranscribe > 0 && !status && (
        <button className="notice" onClick={() => setStatus('do-przepisania')}>
          {toTranscribe} {toTranscribe === 1 ? 'przepis czeka' : 'przepisy czekają'} na przepisanie – pokaż
        </button>
      )}

      <p className="small count" role="status">{visible.length} z {recipes.length} przepisów</p>

      {groups.map((g) => (
        <section key={g.name || 'all'} className="chapter">
          {g.name && <h2 className="chapter-name">{g.name}</h2>}
          <ul className="cards">
            {g.items.map((r) => {
              const label = formatChapterLabel(r)
              const hasNumber = Boolean(r.recipeCategory) && Number.isFinite(parseInt(r.position, 10))
              const tilt = index++ % 2 ? 'tilt-b' : ''
              return (
                <li key={r.id} className={tilt || undefined}>
                  <button className="card" onClick={() => onOpen(r.id)}>
                    <span className="tape" style={{ background: categoryColor(r.recipeCategory) }} aria-hidden="true" />
                    {hasNumber && <span className="card-label">{label}</span>}
                    <strong className="card-title">{displayName(r)}</strong>
                    {r.author && <span className="hand card-who">— {r.author}</span>}
                    <span className="card-status">
                      {statusLabel(r.status)}
                      {r.status === 'gotowy' && <Check size={14} strokeWidth={2.5} />}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      ))}

      {recipes.length > 0 && visible.length === 0 && (
        <div className="empty">
          <p><strong>Nic nie znaleziono</strong></p>
          <p className="muted">Spróbuj innego słowa albo zmień filtry.</p>
          {filtersActive && <button type="button" className="secondary" onClick={clearFilters}>Wyczyść filtry</button>}
        </div>
      )}

      {recipes.length === 0 && (
        <div className="empty">
          <p><strong>Książka jest jeszcze pusta.</strong></p>
          <p className="muted">Zacznij od zdjęcia pierwszego przepisu z zeszytu.</p>
        </div>
      )}

      <button className="fab" onClick={onAdd}><Camera /> Dodaj przepis</button>
    </div>
  )
}

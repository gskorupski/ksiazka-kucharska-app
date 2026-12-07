import { useMemo, useState } from 'react'
import { isConfigured, signIn, signOut, openDatabase, loadRecipes, saveRecipes } from './google.js'
import RecipeForm from './RecipeForm.jsx'
import RecipeView from './RecipeView.jsx'

export default function App() {
  const [status, setStatus] = useState('wylogowany') // wylogowany | ladowanie | gotowy
  const [error, setError] = useState('')
  const [sheetUrl, setSheetUrl] = useState('')
  const [recipes, setRecipes] = useState([])
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [selected, setSelected] = useState(null) // id przepisu
  const [editing, setEditing] = useState(null) // obiekt przepisu w edycji
  const [saving, setSaving] = useState(false)

  const categories = useMemo(
    () => [...new Set(recipes.map((r) => r.kategoria).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pl')),
    [recipes],
  )

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return recipes
      .filter((r) => !category || r.kategoria === category)
      .filter((r) => !q || [r.tytul, r.skladniki, r.tagi].join(' ').toLowerCase().includes(q))
      .sort((a, b) => a.tytul.localeCompare(b.tytul, 'pl'))
  }, [recipes, query, category])

  async function connect() {
    setError('')
    setStatus('ladowanie')
    try {
      await signIn()
      setSheetUrl(await openDatabase())
      setRecipes(await loadRecipes())
      setStatus('gotowy')
    } catch (e) {
      setError(e.message)
      setStatus('wylogowany')
    }
  }

  function disconnect() {
    signOut()
    setRecipes([])
    setSelected(null)
    setEditing(null)
    setStatus('wylogowany')
  }

  async function persist(next) {
    setSaving(true)
    setError('')
    try {
      await saveRecipes(next)
      setRecipes(next)
      return true
    } catch (e) {
      setError(`Nie udało się zapisać: ${e.message}`)
      return false
    } finally {
      setSaving(false)
    }
  }

  async function handleSave(recipe) {
    const stamped = { ...recipe, zmieniono: new Date().toISOString() }
    const exists = recipes.some((r) => r.id === stamped.id)
    const next = exists ? recipes.map((r) => (r.id === stamped.id ? stamped : r)) : [...recipes, stamped]
    if (await persist(next)) {
      setEditing(null)
      setSelected(stamped.id)
    }
  }

  async function handleDelete(id) {
    if (!confirm('Usunąć ten przepis?')) return
    if (await persist(recipes.filter((r) => r.id !== id))) setSelected(null)
  }

  async function refresh() {
    setError('')
    try {
      setRecipes(await loadRecipes())
    } catch (e) {
      setError(e.message)
    }
  }

  const current = recipes.find((r) => r.id === selected)

  return (
    <div className="app">
      <header>
        <h1>🍲 Książka kucharska</h1>
        {status === 'gotowy' && (
          <div className="header-actions">
            <a href={sheetUrl} target="_blank" rel="noreferrer">Arkusz na Dysku</a>
            <button className="link" onClick={refresh}>Odśwież</button>
            <button className="link" onClick={disconnect}>Wyloguj</button>
          </div>
        )}
      </header>

      {error && <p className="error">{error}</p>}

      {status !== 'gotowy' ? (
        <section className="welcome">
          <p>Przepisy są zapisywane w arkuszu Google na Twoim Dysku Google. Aplikacja widzi tylko ten jeden arkusz.</p>
          {isConfigured() ? (
            <button onClick={connect} disabled={status === 'ladowanie'}>
              {status === 'ladowanie' ? 'Łączenie…' : 'Zaloguj przez Google'}
            </button>
          ) : (
            <p className="error">Brak VITE_GOOGLE_CLIENT_ID – zobacz instrukcję w README.</p>
          )}
        </section>
      ) : (
        <main>
          <aside>
            <button onClick={() => { setEditing({}); setSelected(null) }}>+ Nowy przepis</button>
            <input placeholder="Szukaj (nazwa, składnik, tag)…" value={query} onChange={(e) => setQuery(e.target.value)} />
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">Wszystkie kategorie</option>
              {categories.map((c) => <option key={c}>{c}</option>)}
            </select>
            <ul className="list">
              {visible.map((r) => (
                <li key={r.id}>
                  <button className={r.id === selected ? 'item active' : 'item'} onClick={() => { setSelected(r.id); setEditing(null) }}>
                    <strong>{r.tytul}</strong>
                    {r.kategoria && <small>{r.kategoria}</small>}
                  </button>
                </li>
              ))}
              {!visible.length && <li className="muted">Brak przepisów.</li>}
            </ul>
          </aside>
          <section className="content">
            {editing ? (
              <RecipeForm recipe={editing} categories={categories} saving={saving} onSave={handleSave} onCancel={() => setEditing(null)} />
            ) : current ? (
              <RecipeView recipe={current} onEdit={() => setEditing(current)} onDelete={() => handleDelete(current.id)} />
            ) : (
              <p className="muted">Wybierz przepis z listy albo dodaj nowy.</p>
            )}
          </section>
        </main>
      )}
    </div>
  )
}

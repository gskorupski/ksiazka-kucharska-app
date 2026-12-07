import { useState } from 'react'

const EMPTY = { tytul: '', kategoria: '', porcje: '', czas: '', skladniki: '', przygotowanie: '', tagi: '' }

export default function RecipeForm({ recipe, categories, saving, onSave, onCancel }) {
  const [form, setForm] = useState({ ...EMPTY, ...recipe })
  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  function submit(e) {
    e.preventDefault()
    if (!form.tytul.trim()) return
    onSave({ ...form, id: form.id || crypto.randomUUID(), tytul: form.tytul.trim() })
  }

  return (
    <form className="recipe-form" onSubmit={submit}>
      <h2>{recipe.id ? 'Edytuj przepis' : 'Nowy przepis'}</h2>
      <label>Nazwa<input required value={form.tytul} onChange={set('tytul')} /></label>
      <div className="row">
        <label>Kategoria
          <input list="kategorie" value={form.kategoria} onChange={set('kategoria')} placeholder="np. Zupy" />
          <datalist id="kategorie">{categories.map((c) => <option key={c} value={c} />)}</datalist>
        </label>
        <label>Porcje<input value={form.porcje} onChange={set('porcje')} placeholder="np. 4" /></label>
        <label>Czas<input value={form.czas} onChange={set('czas')} placeholder="np. 45 min" /></label>
      </div>
      <label>Składniki (jeden w linii)<textarea rows={8} value={form.skladniki} onChange={set('skladniki')} /></label>
      <label>Przygotowanie (jeden krok w linii)<textarea rows={10} value={form.przygotowanie} onChange={set('przygotowanie')} /></label>
      <label>Tagi (po przecinku)<input value={form.tagi} onChange={set('tagi')} placeholder="wegetariańskie, szybkie" /></label>
      <div className="actions">
        <button type="submit" disabled={saving}>{saving ? 'Zapisywanie…' : 'Zapisz'}</button>
        <button type="button" className="secondary" onClick={onCancel} disabled={saving}>Anuluj</button>
      </div>
    </form>
  )
}

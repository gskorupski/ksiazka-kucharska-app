import { useState } from 'react'
import { displayName, ids, lines, statusLabel } from '../lib/recipe.js'
import Photo, { Lightbox } from './Photo.jsx'

const date = (iso) => (iso ? new Date(iso).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' }) : '')

export default function RecipeView({ recipe, onBack, onEdit, onDelete }) {
  const [preview, setPreview] = useState(null)
  const originals = ids(recipe.originals).map((id) => ({ id }))
  const tags = recipe.keywords.split(',').map((t) => t.trim()).filter(Boolean)
  const ingredients = lines(recipe.recipeIngredient)
  const steps = lines(recipe.recipeInstructions)

  return (
    <article className="recipe">
      <div className="recipe-top">
        <button className="ghost" onClick={onBack}>← Lista</button>
        <span className={`badge status-${recipe.status}`}>{statusLabel(recipe.status)}</span>
      </div>

      {recipe.image && <Photo photo={{ id: recipe.image }} className="hero" onClick={() => setPreview({ id: recipe.image })} />}

      <header className="recipe-header">
        {recipe.recipeCategory && <p className="eyebrow">{recipe.recipeCategory}</p>}
        <h2>{displayName(recipe)}</h2>
        <p className="meta">
          {[recipe.author && `od: ${recipe.author}`, recipe.recipeYield && `porcje: ${recipe.recipeYield}`, recipe.totalTime]
            .filter(Boolean).join(' · ')}
        </p>
        {tags.length > 0 && <p>{tags.map((t) => <span key={t} className="tag">{t}</span>)}</p>}
      </header>

      {recipe.description && <blockquote className="story">{recipe.description}</blockquote>}

      {ingredients.length > 0 && (
        <section>
          <h3>Składniki</h3>
          <ul className="ingredients">{ingredients.map((l, i) => <li key={i}>{l}</li>)}</ul>
        </section>
      )}
      {steps.length > 0 && (
        <section>
          <h3>Przygotowanie</h3>
          <ol className="steps">{steps.map((l, i) => <li key={i}>{l}</li>)}</ol>
        </section>
      )}
      {!ingredients.length && !steps.length && (
        <p className="notice static">Ten przepis czeka na przepisanie. Kliknij „Edytuj”, żeby odczytać tekst ze zdjęcia.</p>
      )}

      {originals.length > 0 && (
        <section>
          <h3>Oryginał</h3>
          <div className="original-strip">
            {originals.map((p) => <Photo key={p.id} photo={p} className="original-photo" onClick={() => setPreview(p)} />)}
          </div>
        </section>
      )}

      <p className="muted small credits">
        Dodał(a): {recipe.createdBy || '—'}, {date(recipe.createdAt)}
        {recipe.updatedBy && recipe.updatedAt !== recipe.createdAt && <><br />Ostatnio zmieniał(a): {recipe.updatedBy}, {date(recipe.updatedAt)}</>}
      </p>

      <div className="row-actions sticky-actions">
        <button onClick={onEdit}>Edytuj</button>
        <button className="danger" onClick={onDelete}>Usuń</button>
      </div>

      <Lightbox photo={preview} onClose={() => setPreview(null)} />
    </article>
  )
}

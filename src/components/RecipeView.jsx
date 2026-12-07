import { statusLabel } from '../lib/recipe.js'
import { ChevronLeft, Pencil, Trash2 } from './Icon.jsx'
import RecipeSheet from './RecipeSheet.jsx'

const date = (iso) => (iso ? new Date(iso).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' }) : '')

export default function RecipeView({ recipe, onBack, onEdit, onDelete }) {
  return (
    <article className="recipe">
      <div className="recipe-top">
        <button className="ghost" onClick={onBack}><ChevronLeft /> Lista</button>
        <span className={`badge status-${recipe.status}`}>{statusLabel(recipe.status)}</span>
      </div>

      <RecipeSheet recipe={recipe} variant="screen" checkable />

      <p className="muted small credits">
        Dodał(a): {recipe.createdBy || '—'}, {date(recipe.createdAt)}
        {recipe.updatedBy && recipe.updatedAt !== recipe.createdAt && <><br />Ostatnio zmieniał(a): {recipe.updatedBy}, {date(recipe.updatedAt)}</>}
      </p>

      <div className="row-actions sticky-actions">
        <button onClick={onEdit}><Pencil size={18} /> Edytuj</button>
        <button className="danger" onClick={onDelete}><Trash2 size={18} /> Usuń</button>
      </div>
    </article>
  )
}

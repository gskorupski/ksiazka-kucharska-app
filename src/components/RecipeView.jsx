import { lines, statusLabel } from '../lib/recipe.js'
import { ChefHat, ChevronLeft, Pencil } from './Icon.jsx'
import RecipeSheet from './RecipeSheet.jsx'

const date = (iso) => (iso ? new Date(iso).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' }) : '')

export default function RecipeView({ recipe, onBack, onCook, onEdit, onDelete }) {
  return (
    <article className="recipe">
      <div className="recipe-top">
        <button className="ghost" onClick={onBack}><ChevronLeft /> Lista</button>
        <span className={`badge status-${recipe.status}`}>{statusLabel(recipe.status)}</span>
      </div>

      {(lines(recipe.recipeIngredient).length > 0 || lines(recipe.recipeInstructions).length > 0) && (
        <button type="button" className="cook-start" onClick={onCook}><ChefHat size={24} /> Gotuj</button>
      )}

      <RecipeSheet recipe={recipe} variant="screen" checkable />

      <p className="muted small credits">
        Dodał(a): {recipe.createdBy || '—'}, {date(recipe.createdAt)}
        {recipe.updatedBy && recipe.updatedAt !== recipe.createdAt && <><br />Ostatnio zmieniał(a): {recipe.updatedBy}, {date(recipe.updatedAt)}</>}
      </p>

      <div className="row-actions sticky-actions">
        <button type="button" className="link-danger" onClick={onDelete}>Usuń przepis</button>
        <button type="button" onClick={onEdit}><Pencil size={18} /> Edytuj</button>
      </div>
    </article>
  )
}

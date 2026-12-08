import { displayName, formatChapterLabel, lines } from '../../lib/recipe.js'
import { splitTitle } from '../../lib/checklist.js'
import { Clock, Users } from '../Icon.jsx'

// Przód kartki A5 do druku. Cała treść w .card-content (stała wysokość) – do pomiaru przepełnienia.
export default function RecipeCardFront({ recipe, scale = 1, stepsOnBack = false }) {
  const [first, second] = splitTitle(displayName(recipe))
  const chapter = formatChapterLabel(recipe)
  const ingredients = lines(recipe.recipeIngredient)
  const steps = lines(recipe.recipeInstructions)

  return (
    <article className="card-a5 front" style={{ '--print-scale': scale }}>
      <div className="card-tab" aria-hidden="true" />
      <div className="card-content">
        <header className="card-head">
          {chapter && <p className="card-eyebrow">{chapter}</p>}
          <h2 className="card-title title">
            {first}
            {second && <i> {second}</i>}
          </h2>
          {recipe.author && <p className="card-sign hand">— {recipe.author}</p>}
          {(recipe.recipeYield || recipe.totalTime) && (
            <ul className="card-meta">
              {recipe.recipeYield && <li><Users size={13} /> {recipe.recipeYield}</li>}
              {recipe.totalTime && <li><Clock size={13} /> {recipe.totalTime}</li>}
            </ul>
          )}
        </header>

        {ingredients.length > 0 && (
          <section className="card-section">
            <h3 className="card-h">Składniki</h3>
            <ul className="card-ingredients">{ingredients.map((t, i) => <li key={i}>{t}</li>)}</ul>
          </section>
        )}

        {!stepsOnBack && steps.length > 0 && (
          <section className="card-section">
            <h3 className="card-h">Przygotowanie</h3>
            <ol className="card-steps">{steps.map((t, i) => <li key={i}>{t}</li>)}</ol>
          </section>
        )}
      </div>
    </article>
  )
}

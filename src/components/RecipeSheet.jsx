import { useState } from 'react'
import { displayName, formatChapterLabel, ids, lines } from '../lib/recipe.js'
import { splitTitle, toggleChecked } from '../lib/checklist.js'
import { categoryColor } from '../lib/theme.js'
import { Check, Clock, Users } from './Icon.jsx'
import { parseServings, scaleIngredient } from '../lib/scale.js'
import ServingsControl from './ServingsControl.jsx'
import Photo, { Lightbox } from './Photo.jsx'

// Kartka przepisu w stylu „Zeszytu babci”. variant="print" – bez elementów interaktywnych.
export default function RecipeSheet({ recipe, variant = 'screen', checkable = false }) {
  const [checked, setChecked] = useState(() => new Set())
  const [preview, setPreview] = useState(null)
  const base = parseServings(recipe.recipeYield)
  // Porcje (lub mnożnik bez porcji) – tylko widok; dane przepisu się nie zmieniają.
  const [scale, setScale] = useState({ key: null, value: null })
  const scaleKey = `${recipe.id ?? ''}|${recipe.recipeYield ?? ''}`
  const servings = scale.key === scaleKey ? scale.value : (base ?? 1)
  const print = variant === 'print'
  const interactive = !print
  const canCheck = checkable && interactive
  const showScale = canCheck
  const factor = showScale ? (base ? servings / base : servings) : 1

  const [first, second] = splitTitle(displayName(recipe))
  const chapter = formatChapterLabel(recipe)
  const ingredients = lines(recipe.recipeIngredient)
  const steps = lines(recipe.recipeInstructions)
  const originals = ids(recipe.originals).map((id) => ({ id }))
  const tags = (recipe.keywords || '').split(',').map((t) => t.trim()).filter(Boolean)
  const signature = recipe.author ? `— ${recipe.author}` : ''
  const open = (photo) => (interactive ? () => setPreview(photo) : undefined)

  return (
    <article className={`sheet sheet-${variant}`} style={{ '--kategoria': categoryColor(recipe.recipeCategory) }}>
      <header className="sheet-head">
        {chapter && <p className="sheet-eyebrow">{chapter}</p>}
        <h2 className="sheet-title title">
          {first}
          {second && <i> {second}</i>}
        </h2>
        {recipe.description && <p className="sheet-note hand">{recipe.description}</p>}
        {(recipe.recipeYield || recipe.totalTime) && (
          <ul className="sheet-meta">
            {recipe.recipeYield && <li><Users size={16} /> {recipe.recipeYield}</li>}
            {recipe.totalTime && <li><Clock size={16} /> {recipe.totalTime}</li>}
          </ul>
        )}
        {!recipe.image && signature && <p className="sheet-sign hand">{signature}</p>}
        {tags.length > 0 && <p className="sheet-tags">{tags.map((t) => <span key={t} className="tag">{t}</span>)}</p>}
      </header>

      {recipe.image && (
        <figure className="polaroid">
          <Photo
            photo={{ id: recipe.image }}
            alt={`Zdjęcie: ${recipe.name || 'potrawa'}`}
            className="polaroid-img"
            onClick={open({ id: recipe.image })}
          />
          {signature && <figcaption className="polaroid-cap hand">{signature}</figcaption>}
        </figure>
      )}

      <div className="sheet-body paper-plain">
        {ingredients.length > 0 && (
          <section>
            {showScale ? (
              <div className="sheet-h-row">
                <h3 className="sheet-h">Składniki</h3>
                <ServingsControl base={base} value={servings} onChange={(value) => setScale({ key: scaleKey, value })} />
              </div>
            ) : (
              <h3 className="sheet-h">Składniki</h3>
            )}
            {canCheck ? (
              <ul className="ingredients checklist">
                {ingredients.map((text, i) => {
                  const on = checked.has(i)
                  return (
                    <li key={i}>
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={on}
                        className={`check-row${on ? ' done' : ''}`}
                        onClick={() => setChecked((c) => toggleChecked(c, i))}
                      >
                        <span className="check-box">{on && <Check size={16} strokeWidth={3} />}</span>
                        <span className="check-label">{scaleIngredient(text, factor)}</span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <ul className="ingredients">{ingredients.map((text, i) => <li key={i}>{text}</li>)}</ul>
            )}
          </section>
        )}

        {steps.length > 0 && (
          <section>
            <h3 className="sheet-h">Przygotowanie</h3>
            <ol className="steps">{steps.map((text, i) => <li key={i}>{text}</li>)}</ol>
          </section>
        )}

        {!ingredients.length && !steps.length && (
          <p className="notice static">Ten przepis czeka na przepisanie. Kliknij „Edytuj”, żeby odczytać tekst ze zdjęcia.</p>
        )}

        {recipe.description && (
          <section>
            <h3 className="sheet-h">Historia</h3>
            <p className="sheet-story">{recipe.description}</p>
          </section>
        )}

        {originals.length > 0 && (
          <section>
            <h3 className="sheet-h">Oryginał</h3>
            <div className="original-strip">
              {originals.map((p, i) => (
                <Photo key={p.id} photo={p} alt={`Oryginał, strona ${i + 1}`} className="original-photo" onClick={open(p)} />
              ))}
            </div>
          </section>
        )}
      </div>

      {interactive && <Lightbox photo={preview} onClose={() => setPreview(null)} />}
    </article>
  )
}

import { displayName, lines } from '../../lib/recipe.js'
import { splitTitle } from '../../lib/checklist.js'
import Photo from '../Photo.jsx'
import Seal from './Seal.jsx'
import NotesBlock from './NotesBlock.jsx'

// Tył kartki A5: polaroid (jest zdjęcie potrawy) albo pieczątka rozdziału; nazwa, podpis, historia, notatki.
// stepsOnBack: zamiast zdjęcia/pieczątki – „Przygotowanie (ciąg dalszy)”, potem historia i notatki, jeśli jest miejsce.
export default function RecipeCardBack({ recipe, stepsOnBack = false }) {
  const [first, second] = splitTitle(displayName(recipe))
  const steps = lines(recipe.recipeInstructions)
  const signature = recipe.author ? `— ${recipe.author}` : ''
  const hasPhoto = Boolean(recipe.image)
  const showSteps = stepsOnBack && steps.length > 0

  return (
    <article className="card-a5 back" style={{ '--print-scale': 1 }}>
      <div className="card-tab" aria-hidden="true" />
      <div className="card-content">
        {showSteps ? (
          <section className="card-section card-steps-back">
            <h3 className="card-h">Przygotowanie (ciąg dalszy)</h3>
            <ol className="card-steps">{steps.map((t, i) => <li key={i}>{t}</li>)}</ol>
          </section>
        ) : (
          <>
            {hasPhoto ? (
              <figure className="card-polaroid">
                <Photo photo={{ id: recipe.image }} alt={`Zdjęcie: ${recipe.name || 'potrawa'}`} className="card-polaroid-img" />
                {signature && <figcaption className="hand">{signature}</figcaption>}
              </figure>
            ) : (
              <Seal category={recipe.recipeCategory} position={recipe.position} />
            )}
            <div className={`card-back-name${hasPhoto ? ' with-photo' : ''}`}>
              <h2 className="card-title title">
                {first}
                {second && <i> {second}</i>}
              </h2>
              {!hasPhoto && signature && <p className="card-sign hand">{signature}</p>}
            </div>
          </>
        )}

        {recipe.description && (
          <section className="card-section card-history">
            <h3 className="card-h">Historia</h3>
            <p className="card-story">{recipe.description}</p>
          </section>
        )}

        <NotesBlock />
      </div>
    </article>
  )
}

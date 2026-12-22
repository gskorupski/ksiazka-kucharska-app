import CoverCard from './CoverCard.jsx'
import { TocCard } from './TocCards.jsx'
import DividerCard from './DividerCard.jsx'
import BlankCard from './BlankCard.jsx'
import RecipeCardFront from './RecipeCardFront.jsx'
import RecipeCardBack from './RecipeCardBack.jsx'

// Jedna kartka A5 (przód albo tył) wg rodzaju z buildCards/imposeSheets.
// ctx: { tocPages, dedication, fits, backFit, failed, onPhotoFail }
export function renderCard(card, side, ctx) {
  switch (card.kind) {
    case 'cover':
      return <CoverCard side={side} dedication={ctx.dedication} />
    case 'toc':
      return <TocCard page={ctx.tocPages[card.tocPage]} first={card.tocPage === 0} side={side} />
    case 'divider':
      return <DividerCard chapter={card.chapter} side={side} />
    case 'recipe': {
      const r = card.recipe
      const fit = ctx.fits[r.id] || { scale: 1, moveStepsToBack: false }
      return side === 'front' ? (
        <RecipeCardFront recipe={r} scale={fit.scale} stepsOnBack={fit.moveStepsToBack} />
      ) : (
        <RecipeCardBack
          recipe={r}
          stepsOnBack={fit.moveStepsToBack}
          photoFailed={ctx.failed.has(r.id)}
          onPhotoFail={() => ctx.onPhotoFail(r.id)}
          clampStory={ctx.backFit[r.id]?.clamp ?? false}
          scale={ctx.backFit[r.id]?.scale ?? 1}
        />
      )
    }
    default:
      return <BlankCard side={side} />
  }
}

// Strona arkusza A4: poziomo dwie kartki A5 i przerywana linia cięcia; pionowo jedna kartka powiększona do A4.
export default function SheetA4({ cards, side, ctx }) {
  const single = cards.length === 1
  return (
    <div className={`sheet-a4${single ? ' single' : ''}`}>
      {cards.map((c, i) => (
        <div className="sheet-half" key={`${c.key}-${i}`} data-recipe={c.kind === 'recipe' ? c.recipe.id : undefined}>
          {renderCard(c, side, ctx)}
        </div>
      ))}
      {!single && <div className="cut-line" aria-hidden="true" />}
    </div>
  )
}

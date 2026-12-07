const lines = (text) => text.split('\n').map((l) => l.trim()).filter(Boolean)

export default function RecipeView({ recipe, onEdit, onDelete }) {
  const tags = recipe.tagi.split(',').map((t) => t.trim()).filter(Boolean)
  return (
    <article className="recipe">
      <h2>{recipe.tytul}</h2>
      <p className="meta">
        {[recipe.kategoria, recipe.porcje && `${recipe.porcje} porcji`, recipe.czas].filter(Boolean).join(' · ')}
      </p>
      {tags.length > 0 && <p>{tags.map((t) => <span key={t} className="tag">{t}</span>)}</p>}
      <h3>Składniki</h3>
      <ul>{lines(recipe.skladniki).map((l, i) => <li key={i}>{l}</li>)}</ul>
      <h3>Przygotowanie</h3>
      <ol>{lines(recipe.przygotowanie).map((l, i) => <li key={i}>{l}</li>)}</ol>
      <div className="actions">
        <button onClick={onEdit}>Edytuj</button>
        <button className="danger" onClick={onDelete}>Usuń</button>
      </div>
    </article>
  )
}

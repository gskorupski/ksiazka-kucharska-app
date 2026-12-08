// Model przepisu. Nazwy pól wg schema.org/Recipe (łatwa migracja w przyszłości).

export const COLUMNS = [
  'id',
  'name', // nazwa
  'author', // od kogo przepis (babcia Celinka, mama…)
  'recipeCategory', // kategoria = rozdział w segregatorze
  'recipeYield', // porcje
  'totalTime', // czas
  'recipeIngredient', // składniki, jeden w linii
  'recipeInstructions', // kroki, jeden w linii
  'description', // historia / wspomnienie
  'keywords', // tagi, po przecinku
  'image', // id zdjęcia potrawy na Dysku
  'originals', // id zdjęć oryginalnej kartki, po przecinku
  'status', // do-przepisania | szkic | gotowy
  'createdBy',
  'createdAt',
  'updatedBy',
  'updatedAt',
  'position', // numer przepisu w rozdziale (kategorii)
  'printedAt', // kiedy ostatnio wydrukowano (ISO)
]

export const CATEGORIES = [
  'Zupy',
  'Dania główne',
  'Przystawki i sałatki',
  'Ciasta i desery',
  'Pieczywo',
  'Przetwory',
  'Napoje',
  'Inne',
]

export const DEFAULT_AUTHORS = ['Babcia Celinka', 'Babcia Gienia', 'Mama', 'Tata']

export const STATUSES = [
  { id: 'do-przepisania', label: 'Do przepisania' },
  { id: 'szkic', label: 'Szkic' },
  { id: 'gotowy', label: 'Gotowy do książki' },
]
export const statusLabel = (id) => STATUSES.find((s) => s.id === id)?.label || id

export const emptyRecipe = () => Object.fromEntries(COLUMNS.map((c) => [c, '']))

export const lines = (text = '') => text.split('\n').map((l) => l.trim()).filter(Boolean)
export const ids = (text = '') => text.split(',').map((s) => s.trim()).filter(Boolean)

// Status, jeśli użytkownik go nie wybrał: bez treści → do przepisania, w przeciwnym razie szkic.
export const autoStatus = (r) =>
  r.status || (lines(r.recipeIngredient).length || lines(r.recipeInstructions).length ? 'szkic' : 'do-przepisania')

export const displayName = (r) => r.name?.trim() || 'Przepis bez nazwy'

const positionOf = (r) => {
  const n = parseInt(r.position, 10)
  return Number.isFinite(n) ? n : null
}

// Kolejny numer w kategorii (max+1), z pominięciem przepisu selfId. Bez kategorii → ''.
export const nextPosition = (recipes, category, selfId) => {
  if (!category) return ''
  const nums = recipes
    .filter((r) => r.recipeCategory === category && r.id !== selfId)
    .map(positionOf)
    .filter((n) => n !== null)
  return String(Math.max(0, ...nums) + 1)
}

// Zachowuje dotychczasowy numer, jeśli kategoria się nie zmieniła; inaczej nadaje kolejny.
export const assignPosition = (recipe, previous, all) =>
  previous && previous.recipeCategory === recipe.recipeCategory && positionOf(previous) !== null
    ? String(previous.position)
    : nextPosition(all, recipe.recipeCategory, recipe.id)

// "ZUPY · 03", "ZUPY" (brak numeru) albo '' (brak kategorii).
export const formatChapterLabel = (r) => {
  if (!r.recipeCategory) return ''
  const cat = r.recipeCategory.toLocaleUpperCase('pl-PL')
  const n = positionOf(r)
  return n === null ? cat : `${cat} · ${String(n).padStart(2, '0')}`
}

export const sortForChapter = (recipes) =>
  [...recipes].sort((a, b) => {
    const pa = positionOf(a) ?? Infinity
    const pb = positionOf(b) ?? Infinity
    if (pa !== pb) return pa < pb ? -1 : 1
    return (a.createdAt || '').localeCompare(b.createdAt || '')
  })

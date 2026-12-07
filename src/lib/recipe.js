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

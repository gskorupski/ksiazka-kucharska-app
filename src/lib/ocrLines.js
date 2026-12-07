// Podział odczytanego tekstu na: nazwę, składniki, kroki – wstępne zgadywanie, które użytkownik poprawia.

const INGREDIENTS_HEADER = /^(składniki|skladniki|potrzebne)\b.*:?$/iu
const STEPS_HEADER = /^(przygotowanie|wykonanie|sposób(\s+(przygotowania|wykonania))?|przepis)\s*:?$/iu
const HAS_AMOUNT = /\d|[½¼¾⅓⅔⅛]/u
const AMOUNT_WORDS = /(^|\s)(pół|ćwierć|szczypt\p{L}*|szklan\p{L}*|łyż\p{L}*|kostk\p{L}*|paczk\p{L}*|opakowa\p{L}*|słoi\p{L}*|puszk\p{L}*|garść|garści|do smaku|sól|pieprz|trochę)(?=\s|,|$)/iu
const BULLET = /^[-–•*·]\s*/u
const NUMBERED = /^\d{1,2}[.)]\s+/u

export const TYPES = [
  { id: 'name', label: 'Nazwa' },
  { id: 'ing', label: 'Składnik' },
  { id: 'step', label: 'Krok' },
  { id: 'skip', label: 'Pomiń' },
]

const looksLikeIngredient = (line) =>
  (HAS_AMOUNT.test(line) || AMOUNT_WORDS.test(line)) && line.length <= 70 && !NUMBERED.test(line)

export function classifyLines(text) {
  const out = []
  let section = null // null | 'ing' | 'step'
  let hasName = false
  for (const raw of text.split('\n')) {
    const line = raw.trim()
    if (!line) continue
    if (INGREDIENTS_HEADER.test(line)) {
      section = 'ing'
      out.push({ text: line, type: 'skip' })
      continue
    }
    if (STEPS_HEADER.test(line)) {
      section = 'step'
      out.push({ text: line, type: 'skip' })
      continue
    }
    let type
    if (!hasName && section === null && !looksLikeIngredient(line)) {
      type = 'name'
      hasName = true
    } else if (section === 'step') type = 'step'
    else if (section === 'ing') type = looksLikeIngredient(line) || line.length <= 40 ? 'ing' : 'step'
    else type = looksLikeIngredient(line) ? 'ing' : 'step'
    out.push({ text: line, type })
  }
  return out
}

// Złożenie pól przepisu z przypisanych linii. Kroki łamane przez OCR w środku zdania są sklejane.
export function buildFields(classified) {
  const pick = (t) => classified.filter((l) => l.type === t).map((l) => l.text)
  const name = pick('name').join(' ')
  const ingredients = pick('ing').map((l) => l.replace(BULLET, ''))
  const steps = []
  for (const l of pick('step')) {
    const startsNew = NUMBERED.test(l) || BULLET.test(l)
    const text = l.replace(NUMBERED, '').replace(BULLET, '')
    const prev = steps[steps.length - 1]
    if (prev !== undefined && !startsNew && !/[.!?:]$/.test(prev)) steps[steps.length - 1] = `${prev} ${text}`
    else steps.push(text)
  }
  return { name, recipeIngredient: ingredients.join('\n'), recipeInstructions: steps.join('\n') }
}

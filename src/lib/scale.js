// Przeliczanie ilości składników na inną liczbę porcji (czysta logika, bez zmiany danych).

const m = (one, few, many, fraction, extra = []) => ({
  forms: [one, few, many],
  fraction,
  match: [one, few, many, fraction, ...extra],
})

// forms: [1, 2–4, 5+], fraction: dopełniacz lp. (dla wartości niecałkowitych)
export const MEASURES = [
  m('szklanka', 'szklanki', 'szklanek', 'szklanki', ['szklankę']),
  m('łyżka', 'łyżki', 'łyżek', 'łyżki', ['łyżkę']),
  m('łyżeczka', 'łyżeczki', 'łyżeczek', 'łyżeczki', ['łyżeczkę']),
  m('kostka', 'kostki', 'kostek', 'kostki', ['kostkę']),
  m('puszka', 'puszki', 'puszek', 'puszki', ['puszkę']),
  m('opakowanie', 'opakowania', 'opakowań', 'opakowania'),
  m('ząbek', 'ząbki', 'ząbków', 'ząbka'),
  m('plaster', 'plastry', 'plastrów', 'plastra'),
  m('garść', 'garście', 'garści', 'garści'),
  m('słoik', 'słoiki', 'słoików', 'słoika'),
  m('jajko', 'jajka', 'jajek', 'jajka'),
  m('jajo', 'jaja', 'jaj', 'jaja'),
]

const FRAC_CHARS = { '¼': 0.25, '½': 0.5, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3 }
const WORDS = { pół: 0.5, ćwierć: 0.25, półtorej: 1.5, półtora: 1.5 }
const WEIGHT_UNITS = ['g', 'dag', 'dkg', 'kg', 'ml', 'l']

const NUM = '\\d+(?:[.,]\\d+)?'
const UF = '[¼½¾⅓⅔]'
const ATOM = `(?:\\d+\\s+\\d+\\/\\d+|\\d+${UF}|\\d+\\/\\d+|${NUM}|${UF}|(?:pół|ćwierć|półtorej|półtora)(?![\\p{L}\\d]))`
const LINE_RE = new RegExp(
  `^(\\s*(?:[-•*]\\s+)?)(${ATOM})(?:(\\s?[-–—]\\s?)(${ATOM}))?(\\s*)(\\p{L}+)?`,
  'iu'
)

function parseAtom(s) {
  const lower = s.toLowerCase()
  if (lower in WORDS) return WORDS[lower]
  let r
  if ((r = s.match(/^(\d+)\s+(\d+)\/(\d+)$/))) return +r[1] + +r[2] / +r[3]
  if ((r = s.match(new RegExp(`^(\\d+)(${UF})$`)))) return +r[1] + FRAC_CHARS[r[2]]
  if ((r = s.match(/^(\d+)\/(\d+)$/))) return +r[1] / +r[2]
  if (s in FRAC_CHARS) return FRAC_CHARS[s]
  return parseFloat(s.replace(',', '.'))
}

const roundQuarter = (v) => Math.max(0.25, Math.round(v * 4) / 4)

function quarterFraction(v) {
  const whole = Math.floor(v)
  const frac = { 0.25: '¼', 0.5: '½', 0.75: '¾' }[v - whole] || ''
  return `${whole || frac ? whole || '' : '0'}${frac}`
}

const decimal = (v) => String(v).replace('.', ',')

export function formatAmount(value, unit = '') {
  const u = String(unit).toLowerCase()
  if (u === 'g' || u === 'ml') {
    const step = value >= 100 ? 10 : 5
    return String(Math.max(5, Math.round(value / step) * step))
  }
  if (u === 'dag' || u === 'dkg') return String(Math.max(1, Math.round(value)))
  if (u === 'kg' || u === 'l') return decimal(roundQuarter(value))
  return quarterFraction(roundQuarter(value))
}

function findMeasure(word) {
  const w = word.toLowerCase()
  return MEASURES.find((x) => x.match.some((f) => f === w))
}

function pickForm(measure, n) {
  if (!Number.isInteger(n)) return measure.fraction
  if (n === 1) return measure.forms[0]
  const t = n % 10
  const h = n % 100
  if (t >= 2 && t <= 4 && !(h >= 12 && h <= 14)) return measure.forms[1]
  return measure.forms[2]
}

export function scaleIngredient(line, factor) {
  if (typeof line !== 'string' || !(factor > 0) || factor === 1) return line
  const r = LINE_RE.exec(line)
  if (!r) return line
  const [whole, prefix, q1, dash, q2, gap, word] = r
  const rest = line.slice(whole.length)

  const unit = word && WEIGHT_UNITS.includes(word.toLowerCase()) ? word : ''
  const measure = word && !unit ? findMeasure(word) : null
  const fmt = (v) => formatAmount(v * factor, unit)

  let amount = fmt(parseAtom(q1))
  let upper = roundQuarter(parseAtom(q1) * factor)
  if (q2) {
    amount += dash + fmt(parseAtom(q2))
    upper = roundQuarter(parseAtom(q2) * factor)
  }
  let newWord = measure ? pickForm(measure, upper) : word || ''
  if (measure && word !== word.toLowerCase() && word[0] === word[0].toUpperCase()) {
    newWord = newWord[0].toUpperCase() + newWord.slice(1)
  }
  return prefix + amount + gap + newWord + rest
}

export function parseServings(recipeYield) {
  const nums = String(recipeYield ?? '').match(/\d+/g) || []
  const n = nums.map(Number).find((x) => x > 0)
  return n ?? null
}

// Rozpoznawanie czasów w tekście kroku przepisu (minutniki). Czysta logika.

const NUM = '\\d+(?:[.,]\\d+)?'
const RANGE = `(?<n>${NUM})(?:\\s*[-–—]\\s*${NUM})?`
const UNITS =
  '(?:(?<sec>sekund(?:a|y|ę)?|sek\\.?|s)|(?<min>minut(?:a|y|ę)?|min\\.?)|(?<hr>godzin(?:a|y|ę)?|godz\\.?|h))'
const END = '(?![\\p{L}\\d])'
const START = '(?<![\\p{L}\\d.,])'

const RE = new RegExp(
  `${START}(?:` +
    `(?<half15>półtorej\\s+(?:godziny|godzinę|godzina))|` +
    `(?<half>pół\\s+(?:(?<hh>godziny)|(?<hm>minuty)))|` +
    `(?<quarter>kwadrans(?:a|ie)?)|` +
    `${RANGE}\\s*${UNITS}` +
    `)${END}`,
  'giu',
)

const PER = { sec: 1, min: 60, hr: 3600 }

export function formatDuration(seconds) {
  const s = Math.max(0, Math.round(seconds))
  if (s < 60) return `${s} s`
  if (s < 3600) {
    const m = Math.floor(s / 60)
    const r = s % 60
    return r ? `${m} min ${r} s` : `${m} min`
  }
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  return m ? `${h} h ${m} min` : `${h} h`
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.round(seconds))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const r = String(s % 60).padStart(2, '0')
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${r}`
  return `${m}:${r}`
}

export function findDurations(text) {
  if (!text) return []
  const found = []
  for (const m of String(text).matchAll(RE)) {
    const g = m.groups
    let seconds
    let rank
    if (g.half15) { seconds = 5400; rank = 3 }
    else if (g.half) { seconds = g.hh ? 1800 : 30; rank = g.hh ? 3 : 2 }
    else if (g.quarter) { seconds = 900; rank = 2 }
    else {
      const unit = g.hr ? 'hr' : g.min ? 'min' : 'sec'
      seconds = parseFloat(g.n.replace(',', '.')) * PER[unit]
      rank = unit === 'hr' ? 3 : unit === 'min' ? 2 : 1
    }
    if (!(seconds > 0)) continue
    const start = m.index
    const end = start + m[0].length
    const prev = found[found.length - 1]
    // „1 h 15 min” – sąsiednie, coraz mniejsze jednostki to jeden czas
    if (prev && rank < prev.rank && /^\s+$/.test(text.slice(prev.end, start))) {
      prev.seconds += seconds
      prev.rank = rank
      prev.end = end
      continue
    }
    found.push({ seconds, rank, end })
  }
  const seen = new Set()
  const out = []
  for (const { seconds } of found) {
    const sec = Math.round(seconds)
    if (seen.has(sec)) continue
    seen.add(sec)
    out.push({ label: formatDuration(sec), seconds: sec })
  }
  return out
}

// Pomocnicze funkcje kartki przepisu.

const SPLIT_WORDS = /\s(?=(?:babci|babcii|mamy|taty|cioci|wujka|dziadka|od)(?:\s|$))/i

// Dzieli nazwę przed pierwszym wyrazem „od kogo”; brak (lub wyraz na początku) → [nazwa, ''].
export function splitTitle(name = '') {
  const m = SPLIT_WORDS.exec(name)
  if (!m) return [name, '']
  return [name.slice(0, m.index).trim(), name.slice(m.index + 1).trim()]
}

// Zwraca nowy Set z przełączonym indeksem (wejście bez zmian).
export function toggleChecked(checked, index) {
  const next = new Set(checked)
  if (next.has(index)) next.delete(index)
  else next.add(index)
  return next
}

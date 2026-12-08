// Czysta logika: z kolumny A arkusza (id przepisów) i listy id buduje wpisy dla values:batchUpdate,
// które ustawiają tylko komórkę printedAt. Nieznane id są pomijane.
export function buildPrintedAtData(idColumn, ids, colLetter, printedAt, sheet = 'Przepisy') {
  const rowOf = new Map()
  idColumn.forEach((row, i) => {
    if (i >= 1 && row[0] && !rowOf.has(row[0])) rowOf.set(row[0], i + 1) // wiersz 1 = nagłówki
  })
  const data = []
  for (const id of new Set(ids)) {
    const row = rowOf.get(id)
    if (row) data.push({ range: `${sheet}!${colLetter}${row}`, values: [[printedAt]] })
  }
  return data
}

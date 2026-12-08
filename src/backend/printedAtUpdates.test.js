import { describe, it, expect } from 'vitest'
import { buildPrintedAtData } from './printedAtUpdates.js'

const col = [['id'], ['a'], ['b'], [], ['c']]

describe('buildPrintedAtData', () => {
  it('mapuje id na numery wierszy i ustawia tylko komórkę printedAt', () => {
    expect(buildPrintedAtData(col, ['c', 'a'], 'S', 'T')).toEqual([
      { range: 'Przepisy!S5', values: [['T']] },
      { range: 'Przepisy!S2', values: [['T']] },
    ])
  })
  it('pomija nieznane id i duplikaty, nie dotyka nagłówka', () => {
    expect(buildPrintedAtData(col, ['x', 'b', 'b', 'id'], 'S', 'T')).toEqual([
      { range: 'Przepisy!S3', values: [['T']] },
    ])
  })
  it('zwraca pustą listę, gdy nic nie pasuje', () => {
    expect(buildPrintedAtData(col, ['x'], 'S', 'T')).toEqual([])
  })
})

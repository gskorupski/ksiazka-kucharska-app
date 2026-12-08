import { describe, expect, it } from 'vitest'
import { folderAccessProblem, scopeProblem } from './scopes.js'

describe('scopeProblem', () => {
  it('wszystkie uprawnienia → brak problemu', () => {
    expect(scopeProblem(true, true)).toBe('')
  })
  it('brak Dysku → komunikat o Dysku i prośba o ponowne zaznaczenie', () => {
    const m = scopeProblem(false, true)
    expect(m).toMatch(/Dysku Google/)
    expect(m).toMatch(/zaznacz wszystkie pola/)
  })
  it('brak odczytu zdjęć → komunikat o Cloud Vision', () => {
    expect(scopeProblem(true, false)).toMatch(/odczytu tekstu ze zdjęć/)
  })
  it('brak obu → oba wymienione', () => {
    const m = scopeProblem(false, false)
    expect(m).toMatch(/Dysku Google/)
    expect(m).toMatch(/odczytu tekstu/)
  })
})

describe('folderAccessProblem', () => {
  it('podaje konto i nazwę folderu', () => {
    const m = folderAccessProblem('jan@example.com', 'Rodzinne przepisy')
    expect(m).toMatch(/Konto jan@example.com nie ma dostępu do folderu „Rodzinne przepisy”/)
  })
  it('bez adresu → „Zalogowane konto”', () => {
    expect(folderAccessProblem('', 'X')).toMatch(/^Zalogowane konto nie ma dostępu/)
  })
})

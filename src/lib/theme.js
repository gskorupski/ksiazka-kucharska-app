import { CATEGORIES } from './recipe.js'

const FALLBACK = '#C9B893'
// lawenda, błękit, piasek, szafran, potem odcienie pośrednie
const PALETTE = ['#7A72DC', '#93B6EC', '#D9CBB0', '#F3C677', '#A79AE6', '#B7C8E8', '#E6C98F', '#C9B893']

/** Stały kolor zakładki rozdziału; nieznana lub pusta kategoria → kolor piasku. */
export function categoryColor(category) {
  const i = CATEGORIES.indexOf(category)
  return i === -1 ? FALLBACK : PALETTE[i % PALETTE.length]
}

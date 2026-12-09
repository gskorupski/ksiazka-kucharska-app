import { COLUMNS } from './recipe.js'

// Kopia zapasowa przepisów: CSV (Excel / Arkusze: BOM, separator „;”, RFC 4180) i JSON.

const field = (v) => {
  const s = v == null ? '' : String(v)
  return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function toCsv(recipes) {
  const rows = [COLUMNS.join(';'), ...recipes.map((r) => COLUMNS.map((c) => field(r[c])).join(';'))]
  return '﻿' + rows.map((r) => r + '\r\n').join('')
}

export function toJson(recipes, now = new Date()) {
  return JSON.stringify({ exportedAt: now.toISOString(), columns: COLUMNS, recipes }, null, 2)
}

export function backupFileName(date, ext) {
  const p = (n) => String(n).padStart(2, '0')
  return `kopia-przepisow-${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}.${ext}`
}

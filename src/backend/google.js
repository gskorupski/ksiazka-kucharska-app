// Baza przepisów w arkuszu Google + zdjęcia w folderze na Dysku + odczyt tekstu przez Cloud Vision.
//
// Każda operacja dotyczy jednego wiersza (dodanie, zmiana, usunięcie), więc kilka osób może
// pracować jednocześnie bez nadpisywania sobie nawzajem przepisów.

import { api, signIn, signOut } from './auth.js'
import { COLUMNS } from '../lib/recipe.js'
import { folderAccessProblem } from './scopes.js'
import { buildPrintedAtData } from './printedAtUpdates.js'

const FOLDER_ID = import.meta.env.VITE_DRIVE_FOLDER_ID || '1Y6uXxNSCWfxfHDgVfBthRuu_t8Ms7ZjR'
const VISION_API_KEY = import.meta.env.VITE_VISION_API_KEY // plan B, zwykle puste
const SPREADSHEET_NAME = 'Książka kucharska – baza'
const SHEET = 'Przepisy'
const FOLDER_ORIGINALS = 'Oryginały'
const FOLDER_DISHES = 'Zdjęcia potraw'

const DRIVE = 'https://www.googleapis.com/drive/v3'
const SHEETS = 'https://sheets.googleapis.com/v4/spreadsheets'
const LAST_COL = String.fromCharCode(64 + COLUMNS.length) // 19 kolumn → S
const COL = Object.fromEntries(COLUMNS.map((c, i) => [c, i]))

let spreadsheetId = null
let sheetId = null
let folders = {}
const photoCache = new Map()

const q = (s) => encodeURIComponent(s)
const esc = (s) => s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")
const range = (r) => q(`${SHEET}!${r}`)

async function findFile(name, parent, mimeType) {
  const query = `name='${esc(name)}' and '${parent}' in parents and mimeType='${mimeType}' and trashed=false`
  const res = await api(`${DRIVE}/files?q=${q(query)}&fields=files(id)&pageSize=1&supportsAllDrives=true&includeItemsFromAllDrives=true`)
  return res.files?.[0]?.id || null
}

async function findOrCreateFolder(name) {
  const mime = 'application/vnd.google-apps.folder'
  const found = await findFile(name, FOLDER_ID, mime)
  if (found) return found
  const created = await api(`${DRIVE}/files?supportsAllDrives=true`, {
    method: 'POST',
    body: { name, mimeType: mime, parents: [FOLDER_ID] },
  })
  return created.id
}

async function findOrCreateSpreadsheet() {
  const mime = 'application/vnd.google-apps.spreadsheet'
  const found = await findFile(SPREADSHEET_NAME, FOLDER_ID, mime)
  if (found) return found
  // Drive API pozwala od razu wskazać folder; potem zmieniamy nazwę pierwszej zakładki.
  const created = await api(`${DRIVE}/files?supportsAllDrives=true`, {
    method: 'POST',
    body: { name: SPREADSHEET_NAME, mimeType: mime, parents: [FOLDER_ID] },
  })
  const meta = await api(`${SHEETS}/${created.id}?fields=sheets.properties.sheetId`)
  await api(`${SHEETS}/${created.id}:batchUpdate`, {
    method: 'POST',
    body: {
      requests: [{
        updateSheetProperties: {
          properties: { sheetId: meta.sheets[0].properties.sheetId, title: SHEET, gridProperties: { frozenRowCount: 1 } },
          fields: 'title,gridProperties.frozenRowCount',
        },
      }],
    },
  })
  return created.id
}

export const mode = 'google'
export { signIn, signOut }

// Nazwa domyślnego folderu; przy innym folderze (VITE_DRIVE_FOLDER_ID) – opis ogólny.
const FOLDER_NAME = import.meta.env.VITE_DRIVE_FOLDER_ID ? 'z przepisami' : 'Rodzinne przepisy Skorupskich'

// Czy zalogowane konto widzi folder z przepisami? Google zwraca 404 także przy braku uprawnień.
async function checkFolderAccess(email) {
  try {
    const f = await api(`${DRIVE}/files/${FOLDER_ID}?fields=id,name,trashed&supportsAllDrives=true`)
    if (f.trashed) throw new Error(`Folder „${f.name}” jest w koszu na Dysku Google. Przywróć go z kosza.`)
  } catch (e) {
    if (e.status === 404 || e.status === 403) throw new Error(folderAccessProblem(email, FOLDER_NAME))
    throw e
  }
}

export async function open() {
  const about = await api(`${DRIVE}/about?fields=user(displayName,emailAddress)`)
  await checkFolderAccess(about.user?.emailAddress)
  spreadsheetId = await findOrCreateSpreadsheet()
  const meta = await api(`${SHEETS}/${spreadsheetId}?fields=sheets.properties(sheetId,title)`)
  const sheet = meta.sheets.find((s) => s.properties.title === SHEET)
  if (!sheet) throw new Error(`W arkuszu „${SPREADSHEET_NAME}” brakuje zakładki „${SHEET}”.`)
  sheetId = sheet.properties.sheetId

  // Nagłówki kolumn zawsze zgodne z aplikacją.
  await api(`${SHEETS}/${spreadsheetId}/values/${range(`A1:${LAST_COL}1`)}?valueInputOption=RAW`, {
    method: 'PUT',
    body: { values: [COLUMNS] },
  })

  const [originals, dishes] = await Promise.all([
    findOrCreateFolder(FOLDER_ORIGINALS),
    findOrCreateFolder(FOLDER_DISHES),
  ])
  folders = { original: originals, dish: dishes }

  return {
    user: about.user.displayName || about.user.emailAddress,
    sheetUrl: `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
    folderUrl: `https://drive.google.com/drive/folders/${FOLDER_ID}`,
  }
}

const rowToRecipe = (row) => Object.fromEntries(COLUMNS.map((c, i) => [c, row[i] ?? '']))
const recipeToRow = (r) => COLUMNS.map((c) => String(r[c] ?? ''))

export async function list() {
  const data = await api(`${SHEETS}/${spreadsheetId}/values/${range(`A2:${LAST_COL}`)}`)
  return (data.values || []).filter((row) => row[0]).map(rowToRecipe)
}

async function findRow(id) {
  const data = await api(`${SHEETS}/${spreadsheetId}/values/${range('A:A')}`)
  const idx = (data.values || []).findIndex((row) => row[0] === id)
  if (idx < 1) throw new Error('Nie znaleziono przepisu w arkuszu – ktoś mógł go usunąć. Odśwież listę.')
  return idx + 1 // numer wiersza w arkuszu (1 = nagłówki)
}

export async function add(recipe) {
  await api(
    `${SHEETS}/${spreadsheetId}/values/${range('A1')}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    { method: 'POST', body: { values: [recipeToRow(recipe)] } },
  )
}

// `previousUpdatedAt` – wersja, którą użytkownik edytował. Jeśli w arkuszu jest nowsza, ktoś inny
// zmienił przepis w międzyczasie i nie nadpisujemy jego pracy.
export async function update(recipe, previousUpdatedAt) {
  const row = await findRow(recipe.id)
  const current = await api(`${SHEETS}/${spreadsheetId}/values/${range(`A${row}:${LAST_COL}${row}`)}`)
  const currentUpdatedAt = current.values?.[0]?.[COL.updatedAt] ?? ''
  if (currentUpdatedAt !== previousUpdatedAt) {
    const err = new Error('Ktoś inny zmienił ten przepis w międzyczasie. Odśwież i wprowadź zmiany ponownie.')
    err.conflict = true
    throw err
  }
  await api(`${SHEETS}/${spreadsheetId}/values/${range(`A${row}:${LAST_COL}${row}`)}?valueInputOption=RAW`, {
    method: 'PUT',
    body: { values: [recipeToRow(recipe)] },
  })
}

// Oznacza przepisy jako wydrukowane: jedno odczytanie kolumny A i jeden zapis samych komórek printedAt.
export async function markPrinted(ids, printedAt) {
  const data = await api(`${SHEETS}/${spreadsheetId}/values/${range('A:A')}`)
  const colLetter = String.fromCharCode(65 + COL.printedAt)
  const updates = buildPrintedAtData(data.values || [], ids, colLetter, printedAt, SHEET)
  if (!updates.length) return
  await api(`${SHEETS}/${spreadsheetId}/values:batchUpdate`, {
    method: 'POST',
    body: { valueInputOption: 'RAW', data: updates },
  })
}

export async function remove(id) {
  const row = await findRow(id)
  await api(`${SHEETS}/${spreadsheetId}:batchUpdate`, {
    method: 'POST',
    body: {
      requests: [{ deleteDimension: { range: { sheetId, dimension: 'ROWS', startIndex: row - 1, endIndex: row } } }],
    },
  })
}

// kind: 'original' (zdjęcie kartki) albo 'dish' (zdjęcie potrawy)
export async function uploadPhoto(blob, kind, name) {
  const boundary = `kk-${crypto.randomUUID()}`
  const meta = { name: `${name}.jpg`, parents: [folders[kind]], mimeType: 'image/jpeg' }
  const body = new Blob([
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n`,
    `--${boundary}\r\nContent-Type: image/jpeg\r\n\r\n`,
    blob,
    `\r\n--${boundary}--`,
  ])
  const res = await api('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&supportsAllDrives=true&fields=id', {
    method: 'POST',
    body,
    headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
  })
  photoCache.set(res.id, Promise.resolve(blob))
  return res.id
}

// Zdjęcia na Dysku są prywatne, więc pobieramy je z tokenem i pokazujemy jako blob.
export function photoBlob(id) {
  if (!photoCache.has(id)) {
    const p = api(`${DRIVE}/files/${id}?alt=media&supportsAllDrives=true`, { raw: true }).then((r) => r.blob())
    p.catch(() => photoCache.delete(id))
    photoCache.set(id, p)
  }
  return photoCache.get(id)
}

async function toBase64(blob) {
  const buf = new Uint8Array(await blob.arrayBuffer())
  let bin = ''
  for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000))
  return btoa(bin)
}

export async function ocr(blob) {
  const body = {
    requests: [{
      image: { content: await toBase64(blob) },
      features: [{ type: 'DOCUMENT_TEXT_DETECTION' }],
      imageContext: { languageHints: ['pl'] },
    }],
  }
  const url = 'https://vision.googleapis.com/v1/images:annotate'
  let data
  try {
    if (VISION_API_KEY) {
      const res = await fetch(`${url}?key=${VISION_API_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      data = await res.json()
      if (!res.ok) throw new Error(data?.error?.message || `Błąd Cloud Vision (${res.status})`)
    } else {
      data = await api(url, { method: 'POST', body })
    }
  } catch (e) {
    if (/billing/i.test(e.message)) throw new Error('Cloud Vision wymaga włączenia płatności w projekcie Google Cloud (zob. README).')
    throw e
  }
  const r = data.responses?.[0] || {}
  if (r.error) throw new Error(r.error.message)
  return r.fullTextAnnotation?.text || ''
}

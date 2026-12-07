// Logowanie Google (Google Identity Services) i baza przepisów w arkuszu Google na Dysku.
//
// Zakres drive.file daje aplikacji dostęp WYŁĄCZNIE do plików, które sama utworzyła,
// więc reszta Dysku użytkownika pozostaje dla niej niewidoczna.

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID
const SCOPES = 'https://www.googleapis.com/auth/drive.file'
const SPREADSHEET_NAME = 'Książka kucharska – baza'
const SHEET = 'Przepisy'
const COLUMNS = ['id', 'tytul', 'kategoria', 'porcje', 'czas', 'skladniki', 'przygotowanie', 'tagi', 'zmieniono']
const LS_SHEET_ID = 'kk.spreadsheetId'

let tokenClient = null
let accessToken = null
let tokenExpiresAt = 0

export const isConfigured = () => Boolean(CLIENT_ID)

function waitForGis() {
  return new Promise((resolve, reject) => {
    const started = Date.now()
    const tick = () => {
      if (window.google?.accounts?.oauth2) return resolve()
      if (Date.now() - started > 10000) return reject(new Error('Nie udało się załadować logowania Google.'))
      setTimeout(tick, 100)
    }
    tick()
  })
}

export async function signIn({ silent = false } = {}) {
  await waitForGis()
  return new Promise((resolve, reject) => {
    tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: SCOPES,
      callback: (resp) => {
        if (resp.error) return reject(new Error(resp.error_description || resp.error))
        accessToken = resp.access_token
        tokenExpiresAt = Date.now() + (Number(resp.expires_in) - 60) * 1000
        resolve()
      },
      error_callback: (err) => reject(new Error(err?.message || 'Logowanie przerwane.')),
    })
    tokenClient.requestAccessToken({ prompt: silent ? '' : 'consent' })
  })
}

export function signOut() {
  if (accessToken) window.google?.accounts?.oauth2?.revoke(accessToken, () => {})
  accessToken = null
  tokenExpiresAt = 0
}

async function api(url, options = {}) {
  if (!accessToken || Date.now() > tokenExpiresAt) await signIn({ silent: true })
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    const err = new Error(body?.error?.message || `Błąd API Google (${res.status})`)
    err.status = res.status
    throw err
  }
  return res.status === 204 ? null : res.json()
}

async function findSpreadsheet() {
  const cached = localStorage.getItem(LS_SHEET_ID)
  if (cached) {
    try {
      await api(`https://sheets.googleapis.com/v4/spreadsheets/${cached}?fields=spreadsheetId`)
      return cached
    } catch {
      localStorage.removeItem(LS_SHEET_ID)
    }
  }
  const q = encodeURIComponent(
    `name='${SPREADSHEET_NAME}' and mimeType='application/vnd.google-apps.spreadsheet' and trashed=false`,
  )
  const found = await api(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id)&pageSize=1`)
  if (found.files?.length) return found.files[0].id

  const created = await api('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    body: JSON.stringify({
      properties: { title: SPREADSHEET_NAME, locale: 'pl_PL' },
      sheets: [{ properties: { title: SHEET, gridProperties: { frozenRowCount: 1 } } }],
    }),
  })
  await writeRows(created.spreadsheetId, [])
  return created.spreadsheetId
}

let spreadsheetId = null

export async function openDatabase() {
  spreadsheetId = await findSpreadsheet()
  localStorage.setItem(LS_SHEET_ID, spreadsheetId)
  return `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`
}

export async function loadRecipes() {
  const range = encodeURIComponent(`${SHEET}!A2:I`)
  const data = await api(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${range}`)
  return (data.values || [])
    .filter((row) => row[0])
    .map((row) => Object.fromEntries(COLUMNS.map((c, i) => [c, row[i] ?? ''])))
}

async function writeRows(id, recipes) {
  const range = encodeURIComponent(`${SHEET}!A:I`)
  await api(`https://sheets.googleapis.com/v4/spreadsheets/${id}/values/${range}:clear`, { method: 'POST' })
  const values = [COLUMNS, ...recipes.map((r) => COLUMNS.map((c) => String(r[c] ?? '')))]
  await api(
    `https://sheets.googleapis.com/v4/spreadsheets/${id}/values/${encodeURIComponent(`${SHEET}!A1`)}?valueInputOption=RAW`,
    { method: 'PUT', body: JSON.stringify({ values }) },
  )
}

// Cała lista jest zapisywana na raz: prosto i wystarczająco szybko dla domowej książki kucharskiej.
export const saveRecipes = (recipes) => writeRows(spreadsheetId, recipes)

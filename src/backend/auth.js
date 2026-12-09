// Logowanie Google (Google Identity Services, przepływ tokenowy – bez serwera).

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID
import { DRIVE_SCOPE, VISION_SCOPE, scopeProblem } from './scopes.js'

const SCOPES = [
  // Pełny Dysk: arkusz i zdjęcia leżą w folderze, którego aplikacja sama nie utworzyła.
  DRIVE_SCOPE,
  // Odczyt tekstu ze zdjęć (Cloud Vision), rozliczany w projekcie Google Cloud aplikacji.
  VISION_SCOPE,
].join(' ')

let accessToken = null
let tokenExpiresAt = 0
// Po odmowie części uprawnień kolejne logowanie wymusza ekran zgody, żeby można je było zaznaczyć.
let forceConsent = false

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
    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: SCOPES,
      callback: (resp) => {
        if (resp.error) return reject(new Error(resp.error_description || resp.error))
        const oauth2 = window.google.accounts.oauth2
        const problem = scopeProblem(
          oauth2.hasGrantedAllScopes(resp, DRIVE_SCOPE),
          oauth2.hasGrantedAllScopes(resp, VISION_SCOPE),
        )
        if (problem) {
          forceConsent = true
          const err = new Error(problem)
          err.code = 'scopes'
          return reject(err)
        }
        forceConsent = false
        accessToken = resp.access_token
        tokenExpiresAt = Date.now() + (Number(resp.expires_in) - 60) * 1000
        resolve()
      },
      error_callback: (err) => reject(new Error(err?.message || 'Logowanie przerwane.')),
    })
    client.requestAccessToken({ prompt: forceConsent ? 'consent' : silent ? '' : 'select_account' })
  })
}

export function signOut() {
  if (accessToken) window.google?.accounts?.oauth2?.revoke(accessToken, () => {})
  accessToken = null
  tokenExpiresAt = 0
}

async function token() {
  if (!accessToken || Date.now() > tokenExpiresAt) await signIn({ silent: true })
  return accessToken
}

// Wywołanie API Google z tokenem. `body` może być obiektem (wysyłany jako JSON) albo Blobem.
export async function api(url, { method = 'GET', body, headers = {}, raw = false } = {}) {
  const isJson = body !== undefined && !(body instanceof Blob)
  const res = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${await token()}`,
      ...(isJson ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: isJson ? JSON.stringify(body) : body,
  })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    const err = new Error(data?.error?.message || `Błąd Google API (${res.status})`)
    err.status = res.status
    throw err
  }
  if (raw) return res
  return res.status === 204 ? null : res.json()
}

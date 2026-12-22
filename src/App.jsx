import { useEffect, useMemo, useState } from 'react'
import { backend, canUseGoogle, isDemo } from './backend/index.js'
import { DEFAULT_AUTHORS, assignPosition } from './lib/recipe.js'
import { toCsv, toJson, backupFileName } from './lib/backup.js'
import RecipeList from './components/RecipeList.jsx'
import { Menu, FileSpreadsheet, Folder, RefreshCw, LogOut, Printer, Download } from './components/Icon.jsx'
import RecipeView from './components/RecipeView.jsx'
import RecipeWizard from './components/RecipeWizard.jsx'
import CookingMode from './components/CookingMode.jsx'
import BinderScreen from './components/BinderScreen.jsx'
import { navAllowed } from './lib/navGuard.js'
import { watchAppUpdate } from './lib/appUpdate.js'

// Proste trasy w adresie (#/…), żeby działał przycisk „wstecz” na telefonie.
function useRoute() {
  const [hash, setHash] = useState(location.hash)
  useEffect(() => {
    let prev = { hash: location.hash, state: history.state }
    const onChange = () => {
      // Strażnik (np. tryb gotowania z minutnikami) może odmówić – wtedy wracamy do poprzedniego
      // adresu (pushState nie wywołuje hashchange) i nie zmieniamy trasy, więc ekran zostaje.
      if (location.hash !== prev.hash && !navAllowed(location.hash)) {
        history.pushState(prev.state, '', prev.hash)
        return
      }
      prev = { hash: location.hash, state: history.state }
      setHash(location.hash)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  const [, page, id] = hash.split('/')
  return { page: page || '', id }
}
const go = (path) => (location.hash = path)

// Tryb gotowania otwierany z przepisu: zapamiętujemy w historii, skąd przyszliśmy (przetrwa odświeżenie),
// żeby „Zakończ” wracał przez history.back() zamiast dokładać nowy wpis (wtedy „wstecz” znów otwierałby gotowanie).
function openCooking(id) {
  go(`#/gotuj/${id}`)
  history.replaceState({ kkFrom: `#/przepis/${id}` }, '', `#/gotuj/${id}`)
}
function leaveCooking(id) {
  if (history.state?.kkFrom === `#/przepis/${id}`) history.back()
  else location.replace(`#/przepis/${id}`)
}

function downloadText(text, name, type) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export default function App() {
  const route = useRoute()
  const [session, setSession] = useState(null) // { user, sheetUrl, folderUrl }
  const [connecting, setConnecting] = useState(false)
  const [recipes, setRecipes] = useState([])
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [savingMsg, setSavingMsg] = useState('')
  const [updateReady, setUpdateReady] = useState(false)

  const authors = useMemo(
    () => [...new Set([...DEFAULT_AUTHORS, ...recipes.map((r) => r.author).filter(Boolean)])],
    [recipes],
  )

  async function connect() {
    setError('')
    setConnecting(true)
    try {
      await backend.signIn()
      const s = await backend.open()
      setRecipes(await backend.list())
      setSession(s)
    } catch (e) {
      setError(e.message)
    } finally {
      setConnecting(false)
    }
  }

  useEffect(() => {
    if (isDemo) connect()
  }, [])

  useEffect(() => watchAppUpdate(() => setUpdateReady(true)), [])

  // Przed zalogowaniem nową wersję włączamy od razu. Później tylko proponujemy (pasek pod nagłówkiem),
  // bo odświeżenie wylogowuje i kasuje niezapisane zmiany.
  useEffect(() => {
    if (updateReady && !session && !connecting) location.reload()
  }, [updateReady, session, connecting])

  // Nieistniejący przepis w trybie gotowania → lista.
  useEffect(() => {
    if (session && route.page === 'gotuj' && !recipes.some((r) => r.id === route.id)) go('#/')
  }, [session, route.page, route.id, recipes])

  async function refresh() {
    setError('')
    try {
      setRecipes(await backend.list())
    } catch (e) {
      setError(e.message)
    }
  }

  function logout() {
    backend.signOut()
    setSession(null)
    setRecipes([])
    go('#/')
  }

  function downloadBackup() {
    const now = new Date()
    downloadText(toCsv(recipes), backupFileName(now, 'csv'), 'text/csv;charset=utf-8')
    downloadText(toJson(recipes, now), backupFileName(now, 'json'), 'application/json')
  }

  async function save(recipe, { originals, dish }) {
    setSaving(true)
    setError('')
    try {
      const id = recipe.id || crypto.randomUUID()
      const base = (recipe.name || 'przepis').slice(0, 40)
      const uploadAll = async (photos, kind) => {
        const out = []
        for (const [i, p] of photos.entries()) {
          if (p.id) out.push(p.id)
          else {
            setSavingMsg(`Wysyłam zdjęcie ${i + 1} z ${photos.length}…`)
            out.push(await backend.uploadPhoto(p.blob, kind, `${base} – ${kind === 'dish' ? 'potrawa' : 'oryginał'} ${i + 1}`))
          }
        }
        return out
      }
      const originalIds = await uploadAll(originals, 'original')
      const [dishId = ''] = dish ? await uploadAll([dish], 'dish') : []
      setSavingMsg('Zapisuję przepis…')
      const now = new Date().toISOString()
      const record = {
        ...recipe,
        id,
        originals: originalIds.join(','),
        image: dishId,
        updatedBy: session.user,
        updatedAt: now,
        createdBy: recipe.createdBy || session.user,
        createdAt: recipe.createdAt || now,
        position: assignPosition(recipe, recipes.find((r) => r.id === recipe.id), recipes),
      }
      if (recipe.id) await backend.update(record, recipe.updatedAt)
      else await backend.add(record)
      setRecipes(await backend.list())
      go(`#/przepis/${id}`)
    } catch (e) {
      setError(`Nie udało się zapisać: ${e.message}`)
    } finally {
      setSaving(false)
      setSavingMsg('')
    }
  }

  async function remove(recipe) {
    if (!confirm(`Usunąć przepis „${recipe.name || 'bez nazwy'}”? Zdjęcia zostaną na Dysku.`)) return
    setError('')
    try {
      await backend.remove(recipe.id)
      setRecipes(await backend.list())
      go('#/')
    } catch (e) {
      setError(e.message)
    }
  }

  if (!session) {
    return (
      <div className="login paper pad-top pad-bottom">
        <div className="login-inner">
          <p className="hand kicker">przepisy Skorupskich</p>
          <h1 className="title login-title">Rodzinna książka <i>kucharska</i></h1>
          <p className="login-desc">Zbieramy rodzinne przepisy w jednym miejscu, żeby wydrukować je jako segregator i dopisywać kolejne.</p>
          {error && <p className="error">{error}</p>}
          {isDemo ? (
            <p className="muted">Uruchamiam wersję demo…</p>
          ) : canUseGoogle ? (
            <button className="wide login-btn" onClick={connect} disabled={connecting}>
              {connecting ? 'Łączę z Dyskiem Google…' : 'Zaloguj przez Google'}
            </button>
          ) : (
            <p className="error">Brak konfiguracji Google (VITE_GOOGLE_CLIENT_ID) – zobacz README.</p>
          )}
          {!isDemo && <a className="demo-link" href="?demo">Zobacz wersję demo (bez logowania)</a>}
        </div>
      </div>
    )
  }

  const current = recipes.find((r) => r.id === route.id)
  let screen
  let isList = false
  const isEditing = route.page === 'nowy' || route.page === 'edytuj'
  if (route.page === 'nowy') {
    screen = <RecipeWizard key="new" authors={authors} saving={saving} onSave={save} onCancel={() => history.back()} />
  } else if (route.page === 'druk' || route.page === 'segregator') {
    screen = <BinderScreen recipes={recipes} onRefresh={refresh} />
  } else if (route.page === 'edytuj' && current) {
    screen = <RecipeWizard key={current.id + current.updatedAt} recipe={current} authors={authors} saving={saving} onSave={save} onCancel={() => history.back()} />
  } else if (route.page === 'przepis' && current) {
    screen = <RecipeView recipe={current} onBack={() => go('#/')} onCook={() => openCooking(current.id)} onEdit={() => go(`#/edytuj/${current.id}`)} onDelete={() => remove(current)} />
  } else {
    isList = true
    screen = <RecipeList recipes={recipes} authors={authors} onOpen={(id) => go(`#/przepis/${id}`)} onAdd={() => go('#/nowy')} />
  }

  if (route.page === 'gotuj' && current) {
    return <CookingMode key={current.id} recipe={current} onExit={() => leaveCooking(current.id)} />
  }

  return (
    <div className={`app${isList ? ' paper' : ''}`}>
      <header className="topbar pad-top">
        <button className="brand" onClick={() => go('#/')}>Książka kucharska</button>
        <details className="menu">
          <summary aria-label="Menu"><Menu /></summary>
          <div className="menu-body">
            <p className="muted small">Zalogowano: {session.user}{isDemo && ' · tryb demo'}</p>
            {session.sheetUrl && <a href={session.sheetUrl} target="_blank" rel="noreferrer"><FileSpreadsheet size={20} /> Arkusz z przepisami</a>}
            {session.folderUrl && <a href={session.folderUrl} target="_blank" rel="noreferrer"><Folder size={20} /> Folder na Dysku</a>}
            <a href="#/druk" onClick={(e) => (e.currentTarget.closest('details').open = false)}><Printer size={20} /> Druk</a>
            <button className="ghost" onClick={(e) => { e.currentTarget.closest('details').open = false; downloadBackup() }}><Download size={20} /> Pobierz kopię przepisów</button>
            <button className="ghost" onClick={refresh}><RefreshCw size={20} /> Odśwież</button>
            {!isDemo && <button className="ghost" onClick={logout}><LogOut size={20} /> Wyloguj</button>}
          </div>
        </details>
      </header>
      {error && (
        <p className="error toast" onClick={() => setError('')}>{error} <small>(dotknij, aby zamknąć)</small></p>
      )}
      {updateReady && !isEditing && (
        <div className="update-bar" role="status">
          <span>Jest nowa wersja aplikacji.{!isDemo && ' Po odświeżeniu zaloguj się ponownie.'}</span>
          <button type="button" onClick={() => location.reload()}><RefreshCw size={18} /> Odśwież</button>
        </div>
      )}
      {saving && savingMsg && <p className="saving-toast">{savingMsg}</p>}
      <main>{screen}</main>
    </div>
  )
}

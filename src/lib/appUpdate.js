// Nowa wersja aplikacji. Service worker pobiera ją w tle, ale otwarta karta dalej działa na starym kodzie,
// a na telefonie karta potrafi być otwarta tygodniami. Dlatego sami pytamy o nową wersję i dajemy znać, gdy jest.

const CHECK_EVERY_MS = 60 * 60 * 1000

// Wywołuje onReady, gdy nowa wersja przejęła stronę (wystarczy ją odświeżyć). Zwraca funkcję sprzątającą.
export function watchAppUpdate(onReady, { sw = navigator.serviceWorker, doc = document } = {}) {
  if (!sw) return () => {}
  // Pierwsza instalacja też zmienia kontrolera, ale wtedy strona jest już aktualna.
  let hadController = Boolean(sw.controller)
  const onChange = () => {
    if (hadController) onReady()
    hadController = true
  }
  const check = () => {
    if (doc.visibilityState !== 'visible') return
    // Brak sieci to nie błąd – sprawdzimy następnym razem.
    sw.getRegistration().then((r) => r?.update()).catch(() => {})
  }
  sw.addEventListener('controllerchange', onChange)
  doc.addEventListener('visibilitychange', check)
  const timer = setInterval(check, CHECK_EVERY_MS)
  return () => {
    sw.removeEventListener('controllerchange', onChange)
    doc.removeEventListener('visibilitychange', check)
    clearInterval(timer)
  }
}

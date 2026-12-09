// Strażnik nawigacji: ekran może zarejestrować funkcję, która przy zmianie adresu (#/…), np. po
// systemowym „wstecz”, zdecyduje, czy wolno opuścić ekran. useRoute w App pyta strażnika, ZANIM
// zmieni trasę – odmowa przywraca poprzedni adres bez ponownego montowania ekranu.

let guard = null

// Rejestruje strażnika (fn(hash) → true = wolno). Zwraca funkcję wyrejestrowującą.
export function setNavGuard(fn) {
  guard = fn
  return () => {
    if (guard === fn) guard = null
  }
}

export function navAllowed(hash) {
  if (!guard) return true
  return guard(hash) !== false
}

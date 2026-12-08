// Tryb demo (adres z ?demo): wszystko zostaje w tej przeglądarce, bez logowania Google.
// Służy do pokazania aplikacji rodzinie i do testów.

const LS = 'kk.demo.recipes'
const photos = new Map()

const SAMPLE_OCR = `Barszcz czerwony
Składniki:
1 kg buraków
2 l bulionu
2 ząbki czosnku
1 łyżka octu
majeranek, sól, pieprz
Przygotowanie:
Buraki obrać i zetrzeć na tarce o grubych
oczkach. Zalać bulionem, dodać czosnek.
Gotować ok. 40 minut.
Przecedzić, doprawić octem, majerankiem,
solą i pieprzem.`

const SEED = [
  {
    id: 'demo-1', name: 'Pierogi ruskie', author: 'Babcia Gienia', recipeCategory: 'Dania główne',
    recipeYield: '6', totalTime: '2 h',
    recipeIngredient: '500 g mąki\n1 szklanka ciepłej wody\n1 kg ziemniaków\n500 g twarogu\n2 cebule\nsól, pieprz',
    recipeInstructions: 'Zagnieść ciasto z mąki, wody i szczypty soli.\nZiemniaki ugotować i przecisnąć z twarogiem.\nCebulę zeszklić, połowę dodać do farszu, doprawić.\nRozwałkować ciasto, wycinać krążki, nakładać farsz i lepić.\nGotować w osolonej wodzie 2–3 minuty od wypłynięcia.',
    description: 'Lepione zawsze w sobotę, całą rodziną przy dużym stole.', keywords: 'święta',
    image: '', originals: '', status: 'gotowy', createdBy: 'Demo', createdAt: '2026-12-01T10:00:00Z',
    updatedBy: 'Demo', updatedAt: '2026-12-01T10:00:00Z', position: '1',
  },
  {
    id: 'demo-2', name: 'Sernik mamy', author: 'Mama', recipeCategory: 'Ciasta i desery',
    recipeYield: '12', totalTime: '1,5 h', recipeIngredient: '1 kg twarogu\n5 jajek\n1 szklanka cukru\n100 g masła',
    recipeInstructions: 'Utrzeć masło z cukrem.\nDodawać po jajku i twaróg.\nPiec 60 minut w 170°C.',
    description: '', keywords: '', image: '', originals: '', status: 'szkic', createdBy: 'Demo',
    createdAt: '2026-12-02T10:00:00Z', updatedBy: 'Demo', updatedAt: '2026-12-02T10:00:00Z', position: '1',
  },
  {
    id: 'demo-3', name: 'Zupa ogórkowa', author: 'Babcia Celinka', recipeCategory: 'Zupy',
    recipeYield: '4', totalTime: '45 min', recipeIngredient: '4 ogórki kiszone\n1 l wywaru\n3 ziemniaki\n1 marchewka',
    recipeInstructions: 'Ugotować warzywa w wywarze.\nDodać starte ogórki i gotować 15 minut.',
    description: '', keywords: '', image: '', originals: '', status: 'gotowy', createdBy: 'Demo',
    createdAt: '2026-12-03T10:00:00Z', updatedBy: 'Demo', updatedAt: '2026-12-03T10:00:00Z', position: '1',
  },
  {
    // Bardzo długa nazwa i składnik – sprawdzają zawijanie tekstu na wąskim ekranie (test e2e).
    id: 'demo-long',
    name: 'Tradycyjna wigilijna zupa grzybowa z suszonych borowików zbieranych jesienią w lesie za domem dziadków, z łazankami',
    author: 'Babcia Gienia', recipeCategory: 'Zupy', recipeYield: '8', totalTime: '2 h',
    recipeIngredient: '100 g suszonych borowików namoczonych przez całą noc w zimnej wodzie, a następnie ugotowanych razem z włoszczyzną, liściem laurowym i ziarnami ziela angielskiego\n2 cebule\nłazanki',
    recipeInstructions: 'Grzyby ugotować w wodzie z moczenia.\nDodać cebulę i przyprawy, gotować 40 minut.\nPodawać z łazankami.',
    description: '', keywords: 'wigilia', image: '', originals: '', status: 'szkic', createdBy: 'Demo',
    createdAt: '2026-12-04T10:00:00Z', updatedBy: 'Demo', updatedAt: '2026-12-04T10:00:00Z', position: '2',
  },
  {
    // Przepis bez zdjęcia, historii, porcji, czasu i autora – tył z pieczątką i notatkami (test e2e druku).
    id: 'demo-minimal', name: 'Kompot z rabarbaru', author: '', recipeCategory: 'Napoje',
    recipeYield: '', totalTime: '', recipeIngredient: 'rabarbar\ncukier\nwoda',
    recipeInstructions: 'Pokroić rabarbar.\nZagotować z cukrem i wodą.',
    description: '', keywords: '', image: '', originals: '', status: 'gotowy', createdBy: 'Demo',
    createdAt: '2026-12-05T10:00:00Z', updatedBy: 'Demo', updatedAt: '2026-12-05T10:00:00Z', position: '1',
  },
  {
    // Bardzo długi przepis (20 składników, 12 kroków) – test dopasowania do kartki (e2e druku).
    id: 'demo-huge', name: 'Wielki tort weselny', author: 'Ciocia Hela', recipeCategory: 'Ciasta i desery',
    recipeYield: '30', totalTime: '6 h', recipeIngredient: '1 g składnika numer 1, odmierzonego wcześniej\n2 g składnika numer 2, odmierzonego wcześniej\n3 g składnika numer 3, odmierzonego wcześniej\n4 g składnika numer 4, odmierzonego wcześniej\n5 g składnika numer 5, odmierzonego wcześniej\n6 g składnika numer 6, odmierzonego wcześniej\n7 g składnika numer 7, odmierzonego wcześniej\n8 g składnika numer 8, odmierzonego wcześniej\n9 g składnika numer 9, odmierzonego wcześniej\n10 g składnika numer 10, odmierzonego wcześniej\n11 g składnika numer 11, odmierzonego wcześniej\n12 g składnika numer 12, odmierzonego wcześniej\n13 g składnika numer 13, odmierzonego wcześniej\n14 g składnika numer 14, odmierzonego wcześniej\n15 g składnika numer 15, odmierzonego wcześniej\n16 g składnika numer 16, odmierzonego wcześniej\n17 g składnika numer 17, odmierzonego wcześniej\n18 g składnika numer 18, odmierzonego wcześniej\n19 g składnika numer 19, odmierzonego wcześniej\n20 g składnika numer 20, odmierzonego wcześniej',
    recipeInstructions: 'Krok 1: dokładnie wymieszać przygotowane składniki, odstawić na kilka minut i powoli dodawać kolejne porcje, aby masa była gładka.\nKrok 2: dokładnie wymieszać przygotowane składniki, odstawić na kilka minut i powoli dodawać kolejne porcje, aby masa była gładka.\nKrok 3: dokładnie wymieszać przygotowane składniki, odstawić na kilka minut i powoli dodawać kolejne porcje, aby masa była gładka.\nKrok 4: dokładnie wymieszać przygotowane składniki, odstawić na kilka minut i powoli dodawać kolejne porcje, aby masa była gładka.\nKrok 5: dokładnie wymieszać przygotowane składniki, odstawić na kilka minut i powoli dodawać kolejne porcje, aby masa była gładka.\nKrok 6: dokładnie wymieszać przygotowane składniki, odstawić na kilka minut i powoli dodawać kolejne porcje, aby masa była gładka.\nKrok 7: dokładnie wymieszać przygotowane składniki, odstawić na kilka minut i powoli dodawać kolejne porcje, aby masa była gładka.\nKrok 8: dokładnie wymieszać przygotowane składniki, odstawić na kilka minut i powoli dodawać kolejne porcje, aby masa była gładka.\nKrok 9: dokładnie wymieszać przygotowane składniki, odstawić na kilka minut i powoli dodawać kolejne porcje, aby masa była gładka.\nKrok 10: dokładnie wymieszać przygotowane składniki, odstawić na kilka minut i powoli dodawać kolejne porcje, aby masa była gładka.\nKrok 11: dokładnie wymieszać przygotowane składniki, odstawić na kilka minut i powoli dodawać kolejne porcje, aby masa była gładka.\nKrok 12: dokładnie wymieszać przygotowane składniki, odstawić na kilka minut i powoli dodawać kolejne porcje, aby masa była gładka.',
    description: 'Pieczony na każde wesele w rodzinie.', keywords: '', image: '', originals: '', status: 'gotowy', createdBy: 'Demo',
    createdAt: '2026-12-06T10:00:00Z', updatedBy: 'Demo', updatedAt: '2026-12-06T10:00:00Z', position: '2',
  },
]

const read = () => JSON.parse(localStorage.getItem(LS) || 'null') ?? SEED
const write = (list) => localStorage.setItem(LS, JSON.stringify(list))
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

export const mode = 'demo'
export async function signIn() {}
export function signOut() {}
export async function open() {
  return { user: 'Gość (demo)', sheetUrl: '', folderUrl: '' }
}
export async function list() {
  await wait(150)
  return read()
}
export async function add(recipe) {
  write([...read(), recipe])
}
export async function update(recipe, previousUpdatedAt) {
  const all = read()
  const cur = all.find((r) => r.id === recipe.id)
  if (!cur) throw new Error('Nie znaleziono przepisu.')
  if (cur.updatedAt !== previousUpdatedAt) throw new Error('Ktoś inny zmienił ten przepis w międzyczasie.')
  write(all.map((r) => (r.id === recipe.id ? recipe : r)))
}
export async function markPrinted(ids, printedAt) {
  const set = new Set(ids)
  write(read().map((r) => (set.has(r.id) ? { ...r, printedAt } : r)))
}
export async function remove(id) {
  write(read().filter((r) => r.id !== id))
}
export async function uploadPhoto(blob) {
  const id = `demo-photo-${crypto.randomUUID()}`
  photos.set(id, blob)
  return id
}
export async function photoBlob(id) {
  if (!photos.has(id)) throw new Error('Zdjęcia z trybu demo nie przetrwały odświeżenia strony.')
  return photos.get(id)
}
export async function ocr() {
  await wait(800)
  return SAMPLE_OCR
}

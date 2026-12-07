import { useState } from 'react'
import { backend } from '../backend/index.js'
import { CATEGORIES, STATUSES, autoStatus, emptyRecipe, ids, lines } from '../lib/recipe.js'
import { buildFields, classifyLines } from '../lib/ocrLines.js'
import PhotoPicker from './PhotoPicker.jsx'
import LineAssigner from './LineAssigner.jsx'
import RecipeSheet from './RecipeSheet.jsx'
import { categoryColor } from '../lib/theme.js'
import { Check, ChevronLeft, ChevronRight, Save, Sparkles } from './Icon.jsx'
import Photo, { Lightbox } from './Photo.jsx'

const STEPS = ['Oryginał', 'Przepisanie', 'Szczegóły', 'Zdjęcie potrawy']

export default function RecipeWizard({ recipe, authors, saving, onSave, onCancel }) {
  const isNew = !recipe?.id
  const [form, setForm] = useState({ ...emptyRecipe(), ...recipe })
  const [originals, setOriginals] = useState(ids(recipe?.originals).map((id) => ({ id })))
  const [dish, setDish] = useState(recipe?.image ? [{ id: recipe.image }] : [])
  const [step, setStep] = useState(isNew ? 0 : 1)
  const [ocrState, setOcrState] = useState({ busy: false, error: '', lines: null })
  const [preview, setPreview] = useState(null)

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value })
  const setValue = (field, value) => setForm({ ...form, [field]: value })

  async function readText() {
    setOcrState({ busy: true, error: '', lines: null })
    try {
      const texts = []
      for (const p of originals) {
        const blob = p.blob || (await backend.photoBlob(p.id))
        texts.push(await backend.ocr(blob))
      }
      const text = texts.join('\n').trim()
      if (!text) throw new Error('Nie udało się odczytać tekstu. Spróbuj wyraźniejszego zdjęcia albo przepisz ręcznie.')
      setOcrState({ busy: false, error: '', lines: classifyLines(text) })
    } catch (e) {
      setOcrState({ busy: false, error: e.message, lines: null })
    }
  }

  function applyLines() {
    const f = buildFields(ocrState.lines)
    const hasContent = form.name || form.recipeIngredient || form.recipeInstructions
    if (hasContent && !confirm('Pola już coś zawierają. Zastąpić je odczytanym tekstem?')) return
    setForm({ ...form, ...f })
    setOcrState({ busy: false, error: '', lines: null })
  }

  function save() {
    onSave({ ...form, status: autoStatus(form) }, { originals, dish: dish[0] || null })
  }

  const last = step === STEPS.length - 1

  return (
    <div className="wizard paper-plain">
      <div className="wizard-head">
        <button className="ghost" onClick={onCancel}><ChevronLeft size={20} />Anuluj</button>
        <h2>{isNew ? 'Nowy przepis' : 'Edycja przepisu'}</h2>
      </div>

      <ol className="stepper">
        {STEPS.map((s, i) => (
          <li key={s} className={i === step ? 'current' : i < step ? 'done' : ''}>
            <button type="button" onClick={() => setStep(i)} aria-current={i === step ? 'step' : undefined}>
              <span className="dot">{i + 1}</span>
              <span className="label">{s}</span>
            </button>
          </li>
        ))}
      </ol>

      <div className="wizard-body">
        {step === 0 && (
          <section>
            <h3>Zdjęcie oryginalnego przepisu</h3>
            <p className="muted">Sfotografuj kartkę albo stronę zeszytu. Jeśli przepis zajmuje kilka stron, dodaj kilka zdjęć.</p>
            <PhotoPicker
              photos={originals}
              onChange={setOriginals}
              label="Zrób lub wybierz zdjęcie"
              hint="Dobre światło, cała kartka w kadrze"
            />
            <p className="muted small">
              Nie masz kartki? Przejdź dalej i wpisz przepis ręcznie. Możesz też od razu zapisać samo zdjęcie –
              przepis dostanie status „Do przepisania” i ktoś inny może go przepisać później.
            </p>
          </section>
        )}

        {step === 1 && (
          <section>
            <h3>Przepisanie</h3>
            {originals.length > 0 && (
              <>
                <div className="original-strip">
                  {originals.map((p) => (
                    <Photo key={p.id || p.key} photo={p} className="original-photo" onClick={() => setPreview(p)} />
                  ))}
                </div>
                {!ocrState.lines && (
                  <button type="button" className="big-action" onClick={readText} disabled={ocrState.busy}>
                    <span className="big-action-icon"><Sparkles size={28} /></span>
                    <span>
                      <strong>{ocrState.busy ? 'Odczytuję tekst…' : 'Odczytaj tekst ze zdjęcia'}</strong>
                      <small>Google Cloud Vision – potem tylko poprawiasz</small>
                    </span>
                  </button>
                )}
                {ocrState.error && <p className="error">{ocrState.error}</p>}
                {ocrState.lines && (
                  <LineAssigner
                    lines={ocrState.lines}
                    onChange={(l) => setOcrState({ ...ocrState, lines: l })}
                    onApply={applyLines}
                    onCancel={() => setOcrState({ busy: false, error: '', lines: null })}
                  />
                )}
              </>
            )}
            <label>Nazwa przepisu
              <input value={form.name} onChange={set('name')} placeholder="np. Barszcz czerwony" />
            </label>
            <label>Składniki <small className="muted">(jeden w linii)</small>
              <textarea rows={7} value={form.recipeIngredient} onChange={set('recipeIngredient')} placeholder={'1 kg buraków\n2 ząbki czosnku'} />
            </label>
            <label>Przygotowanie <small className="muted">(jeden krok w linii)</small>
              <textarea rows={8} value={form.recipeInstructions} onChange={set('recipeInstructions')} />
            </label>
          </section>
        )}

        {step === 2 && (
          <section>
            <h3>Szczegóły</h3>
            <label>Od kogo jest przepis?
              <input list="authors" value={form.author} onChange={set('author')} placeholder="np. Babcia Celinka" />
              <datalist id="authors">{authors.map((a) => <option key={a} value={a} />)}</datalist>
            </label>
            <div className="quick-picks">
              {authors.map((a) => (
                <button type="button" key={a} className={form.author === a ? 'chip on' : 'chip'} aria-pressed={form.author === a} onClick={() => setValue('author', a)}>{form.author === a && <Check size={16} strokeWidth={3} />}{a}</button>
              ))}
            </div>
            <fieldset>
              <legend>Kategoria (rozdział w segregatorze)</legend>
              <div className="quick-picks">
                {CATEGORIES.map((c) => (
                  <button type="button" key={c} className={form.recipeCategory === c ? 'chip cat on' : 'chip cat'} style={{ background: categoryColor(c) }} aria-pressed={form.recipeCategory === c} onClick={() => setValue('recipeCategory', c)}>{form.recipeCategory === c && <Check size={16} strokeWidth={3} />}{c}</button>
                ))}
              </div>
            </fieldset>
            <div className="two-cols">
              <label>Porcje<input inputMode="numeric" value={form.recipeYield} onChange={set('recipeYield')} placeholder="np. 4" /></label>
              <label>Czas<input value={form.totalTime} onChange={set('totalTime')} placeholder="np. 45 min" /></label>
            </div>
            <label>Historia / wspomnienie <small className="muted">(trafi do książki)</small>
              <textarea rows={3} value={form.description} onChange={set('description')} placeholder="np. Babcia robiła go zawsze na Wigilię…" />
            </label>
            <label>Tagi <small className="muted">(po przecinku)</small>
              <input value={form.keywords} onChange={set('keywords')} placeholder="np. święta, bez mięsa" />
            </label>
            <fieldset>
              <legend>Status</legend>
              <div className="quick-picks">
                {STATUSES.map((s) => (
                  <button type="button" key={s.id} className={autoStatus(form) === s.id ? 'chip on' : 'chip'} aria-pressed={autoStatus(form) === s.id} onClick={() => setValue('status', s.id)}>{autoStatus(form) === s.id && <Check size={16} strokeWidth={3} />}{s.label}</button>
                ))}
              </div>
            </fieldset>
          </section>
        )}

        {step === 3 && (
          <section>
            <h3>Zdjęcie potrawy</h3>
            <p className="muted">Opcjonalne – możesz je dodać później, kiedy ktoś ugotuje danie.</p>
            <PhotoPicker photos={dish} onChange={setDish} multiple={false} label="Dodaj zdjęcie potrawy" />
            {(lines(form.recipeIngredient).length === 0 && lines(form.recipeInstructions).length === 0) && (
              <p className="muted small">Przepis nie ma jeszcze składników ani kroków – zapisze się jako „Do przepisania”.</p>
            )}
            <h3 className="preview-h">Tak będzie wyglądać</h3>
            <div className="preview-sheet paper-plain">
              <RecipeSheet recipe={{ ...form, position: form.recipeCategory === (recipe?.recipeCategory || '') ? form.position : '', image: dish[0]?.id || '' }} variant="screen" checkable={false} />
            </div>
          </section>
        )}
      </div>

      <div className="wizard-foot">
        <button type="button" className="secondary action" onClick={() => setStep(step - 1)} disabled={step === 0 || saving}><ChevronLeft size={20} />Wstecz</button>
        {!last && <button type="button" className="secondary action" onClick={() => setStep(step + 1)} disabled={saving}>Dalej<ChevronRight size={20} /></button>}
        <button type="button" className="action" onClick={save} disabled={saving}><Save size={20} />{saving ? 'Zapisuję…' : 'Zapisz'}</button>
      </div>

      <Lightbox photo={preview} onClose={() => setPreview(null)} />
    </div>
  )
}

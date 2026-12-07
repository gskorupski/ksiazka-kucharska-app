import { useRef, useState } from 'react'
import { prepareImage } from '../lib/image.js'
import { Camera, X } from './Icon.jsx'
import Photo, { Lightbox } from './Photo.jsx'

// Wybór zdjęć: na telefonie przycisk otwiera aparat albo galerię.
// photos: [{ id?, blob? }]
export default function PhotoPicker({ photos, onChange, multiple = true, label, hint }) {
  const input = useRef(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [preview, setPreview] = useState(null)

  async function pick(e) {
    const files = [...e.target.files]
    e.target.value = ''
    if (!files.length) return
    setBusy(true)
    setError('')
    try {
      const blobs = await Promise.all(files.map((f) => prepareImage(f)))
      const added = blobs.map((blob) => ({ blob, key: crypto.randomUUID() }))
      onChange(multiple ? [...photos, ...added] : added.slice(0, 1))
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const removeAt = (i) => onChange(photos.filter((_, j) => j !== i))

  return (
    <div className="photo-picker">
      {photos.length > 0 && (
        <div className="thumbs">
          {photos.map((p, i) => (
            <div className="thumb" key={p.id || p.key}>
              <Photo photo={p} onClick={() => setPreview(p)} />
              <button type="button" className="thumb-remove" onClick={() => removeAt(i)} aria-label="Usuń zdjęcie"><X size={18} /></button>
            </div>
          ))}
        </div>
      )}
      {(multiple || photos.length === 0) && (
        <button type="button" className="big-action" onClick={() => input.current.click()} disabled={busy}>
          <span className="big-action-icon"><Camera size={28} /></span>
          <span>
            <strong>{busy ? 'Przygotowuję zdjęcie…' : label}</strong>
            {hint && <small>{hint}</small>}
          </span>
        </button>
      )}
      {!multiple && photos.length > 0 && (
        <button type="button" className="secondary action" onClick={() => input.current.click()} disabled={busy}><Camera size={20} />Zmień zdjęcie</button>
      )}
      {error && <p className="error">{error}</p>}
      <input ref={input} type="file" accept="image/*" multiple={multiple} hidden onChange={pick} />
      <Lightbox photo={preview} onClose={() => setPreview(null)} />
    </div>
  )
}

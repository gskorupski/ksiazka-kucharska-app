import { useEffect, useState } from 'react'
import { X } from './Icon.jsx'
import { backend } from '../backend/index.js'

// Zdjęcie z Dysku (po id) albo lokalne (blob jeszcze niewysłany).
export function usePhotoUrl(photo) {
  const [url, setUrl] = useState(null)
  useEffect(() => {
    let objectUrl = null
    let cancelled = false
    setUrl(null)
    const source = photo?.blob ? Promise.resolve(photo.blob) : photo?.id ? backend.photoBlob(photo.id) : null
    source
      ?.then((blob) => {
        if (cancelled) return
        objectUrl = URL.createObjectURL(blob)
        setUrl(objectUrl)
      })
      .catch(() => !cancelled && setUrl('error'))
    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [photo?.id, photo?.blob])
  return url
}

// eager: zdjęcie ładowane od razu (obszar druku); onFail: wywołane, gdy zdjęcia nie udało się wczytać.
export default function Photo({ photo, alt = '', className = '', onClick, eager = false, onFail }) {
  const url = usePhotoUrl(photo)
  const [broken, setBroken] = useState(false)
  const failed = url === 'error' || broken
  useEffect(() => {
    if (failed) onFail?.()
  }, [failed])
  if (!photo) return null
  if (!url) return <div className={`photo photo-loading ${className}`} aria-label="Ładowanie zdjęcia" />
  if (failed) return <div className={`photo photo-error ${className}`}>Brak zdjęcia</div>
  return <img src={url} alt={alt} className={`photo ${className}`} onClick={onClick} loading={eager ? 'eager' : 'lazy'} onError={() => setBroken(true)} />
}

export function Lightbox({ photo, onClose }) {
  const [zoom, setZoom] = useState(false)
  if (!photo) return null
  return (
    <div className="lightbox" role="dialog" aria-modal="true">
      <div className="lightbox-bar">
        <button className="ghost light" onClick={() => setZoom(!zoom)}>{zoom ? 'Dopasuj' : 'Powiększ'}</button>
        <button className="ghost light" onClick={onClose} aria-label="Zamknij"><X /></button>
      </div>
      <div className={zoom ? 'lightbox-body zoomed' : 'lightbox-body'}>
        <Photo photo={photo} />
      </div>
    </div>
  )
}

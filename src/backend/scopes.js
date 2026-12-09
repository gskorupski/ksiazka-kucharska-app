// Uprawnienia Google, o które prosi aplikacja, i komunikat, gdy ktoś nie zaznaczył ich na ekranie zgody.

export const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive'
export const VISION_SCOPE = 'https://www.googleapis.com/auth/cloud-vision'

const AGAIN = 'Kliknij „Zaloguj przez Google” jeszcze raz i na ekranie Google zaznacz wszystkie pola.'

export function scopeProblem(driveGranted, visionGranted) {
  if (!driveGranted && !visionGranted) return `Nie zaznaczono dostępu do Dysku Google ani odczytu tekstu ze zdjęć. ${AGAIN}`
  if (!driveGranted) return `Nie zaznaczono dostępu do Dysku Google – bez niego aplikacja nie widzi folderu z przepisami. ${AGAIN}`
  if (!visionGranted) return `Nie zaznaczono odczytu tekstu ze zdjęć (Cloud Vision). ${AGAIN}`
  return ''
}

export function folderAccessProblem(email, folderName) {
  const who = email ? `Konto ${email}` : 'Zalogowane konto'
  const folder = folderName === 'z przepisami' ? 'folderu z przepisami' : `folderu „${folderName}”`
  return `${who} nie ma dostępu do ${folder} na Dysku Google. ` +
    'Poproś właściciela folderu o udostępnienie go (Edytujący) albo wyloguj się z Google i zaloguj kontem, które ma dostęp.'
}

// Wybór źródła danych: Google (domyślnie) albo tryb demo (?demo w adresie).
import * as google from './google.js'
import * as demo from './demo.js'
import { isConfigured } from './auth.js'

export const isDemo = new URLSearchParams(location.search).has('demo')
export const backend = isDemo ? demo : google
export const canUseGoogle = isConfigured()

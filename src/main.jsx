import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import '@fontsource/libre-bodoni/400.css'
import '@fontsource/libre-bodoni/400-italic.css'
import '@fontsource/libre-bodoni/600.css'
import '@fontsource/public-sans/400.css'
import '@fontsource/public-sans/600.css'
import '@fontsource/caveat/500.css'
import '@fontsource/caveat/700.css'
import './styles/tokens.css'
import './styles/base.css'
import './styles/list.css'
import './styles/sheet.css'
import './styles/wizard.css'
import './styles/binder.css'
import './styles/cooking.css'
import './styles/print.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

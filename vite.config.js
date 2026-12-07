import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Na GitHub Pages aplikacja działa pod /ksiazka-kucharska-app/
export default defineConfig({
  plugins: [react()],
  base: '/ksiazka-kucharska-app/',
})

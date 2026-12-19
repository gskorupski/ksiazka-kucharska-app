import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// Na GitHub Pages aplikacja działa pod /ksiazka-kucharska-app/
export default defineConfig({
  base: '/ksiazka-kucharska-app/',
  plugins: [
    react(),
    // Strona „instalowalna” na telefonie (Dodaj do ekranu głównego).
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      // Czcionki: tylko podzbiory latin i latin-ext (pasują do polskich znaków).
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,ico,webp}', '**/*-latin-*.woff2'] },
      manifest: {
        name: 'Rodzinna książka kucharska',
        short_name: 'Przepisy',
        description: 'Rodzinne przepisy w jednym miejscu',
        lang: 'pl',
        theme_color: '#7a72dc',
        background_color: '#FCFAF4',
        display: 'standalone',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})

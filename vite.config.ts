import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'favicon.ico', 'apple-touch-icon-180x180.png'],
      manifest: {
        name: 'Recetario',
        short_name: 'Recetario',
        description: 'Recetas paso a paso para la Thermomix TM6',
        lang: 'es',
        start_url: '/',
        display: 'standalone',
        background_color: '#f7f3ee',
        theme_color: '#2f6b4f',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        navigateFallback: '/index.html',
        // Las llamadas al servidor nunca se sirven desde la caché.
        navigateFallbackDenylist: [/^\/api\//],
      },
    }),
  ],
  server: {
    // En desarrollo, /api lo atiende `npm run dev:api` (wrangler) en el puerto 8788.
    // 127.0.0.1 y no localhost: wrangler solo escucha en IPv4 y Node puede resolver localhost a ::1.
    proxy: { '/api': 'http://127.0.0.1:8788' },
    host: true,
  },
})

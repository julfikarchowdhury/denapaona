import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // Ask before updating so an open entry form is never reloaded.
      registerType: 'prompt',
      manifest: {
        id: '/',
        name: 'দেনা পাওনা - DenaPaona',
        short_name: 'DenaPaona',
        description: 'দোকানের বাকির সহজ হিসাব',
        lang: 'bn',
        start_url: '/',
        display: 'standalone',
        background_color: '#f6f7f5',
        theme_color: '#0b6b4f',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        navigateFallbackDenylist: [/^\/api\//],
      },
    }),
  ],
  server: {
    proxy: { '/api': 'http://127.0.0.1:8010' },
  },
})

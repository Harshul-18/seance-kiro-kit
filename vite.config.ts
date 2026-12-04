import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  base: '/seance-kiro-kit/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg'],
      manifest: {
        name: 'Seance',
        short_name: 'Seance',
        description: 'Talk through the dead zone: send messages via sound with no network',
        theme_color: '#1a1a1a',
        background_color: '#1a1a1a',
        display: 'standalone',
        icons: [
          {
            src: '/seance-kiro-kit/icon-192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: '/seance-kiro-kit/icon-512.png',
            sizes: '512x512',
            type: 'image/png'
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,wasm,mp3,woff,woff2}'],
        // The oracle's library (the WebLLM chunk, "lib-*.js", ~6 MB) loads only when
        // someone taps "Awaken the oracle", so it stays out of the precache and is
        // cached on first use instead. WebLLM caches the model weights itself.
        globIgnores: ['**/assets/lib-*.js'],
        runtimeCaching: [
          {
            urlPattern: /\/assets\/lib-[^/]+\.js$/,
            handler: 'CacheFirst',
            options: { cacheName: 'oracle-library', expiration: { maxEntries: 2 } },
          },
        ],
      }
    })
  ],
  test: {
    globals: true,
    environment: 'node'
  }
})

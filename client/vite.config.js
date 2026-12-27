import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// True only when started inside the Docker container (set via docker-compose env)
const isDocker = process.env.DOCKER === 'true'

// Port where the dev server will be exposed (inside container always 3000, but
// the host port can be different — read from HMR_PORT env or default to 4444)
const hmrPort = parseInt(process.env.HMR_PORT || '4444', 10)

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['apple-touch-icon.png', 'icon.svg'],
      manifest: {
        name: 'Dev Interview Prep',
        short_name: 'Interview Prep',
        description: 'Curated interview questions with spaced-repetition practice',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#060d1f',
        theme_color: '#060d1f',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        navigateFallback: '/index.html',
        // Never let the SPA fallback swallow Firebase auth handler routes
        navigateFallbackDenylist: [/^\/__\//],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net)\//,
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'cdn-assets', expiration: { maxEntries: 40, maxAgeSeconds: 60 * 60 * 24 * 30 } },
          },
        ],
      },
    }),
  ],
  server: {
    host: true,       // bind to 0.0.0.0 — required inside Docker
    port: 3000,
    strictPort: true,
    hmr: {
      // Explicitly tell the browser's HMR client which host/port to use for
      // the WebSocket. Without this, Vite derives the host from the server's
      // bind address (0.0.0.0 / container IP) — unreachable from the browser.
      host: 'localhost',
      clientPort: hmrPort,
    },
    watch: {
      // Polling is only needed inside Docker — macOS inotify events don't
      // cross the container boundary. Locally, keep the native FSEvents
      // watcher (instant, zero CPU overhead).
      usePolling: isDocker,
      interval: isDocker ? 100 : undefined,
    },
  },
  preview: {
    host: true,
    port: 3000,
  },
})





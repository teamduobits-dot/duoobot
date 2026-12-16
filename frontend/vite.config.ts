import { fileURLToPath, URL } from 'node:url'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// In dev, serve a self-unregistering service worker at /sw.js. If your browser
// still has a stale worker from an earlier production preview session, the
// browser will fetch this, install it, and the worker will remove itself and
// clear all caches — after that your page always serves from the dev server.
function devServiceWorkerSelfDestruct(): Plugin {
  return {
    name: 'dev-sw-self-destruct',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = (req.url ?? '').split('?')[0].split('#')[0]
        if (url !== '/sw.js') return next()
        res.statusCode = 200
        res.setHeader('Content-Type', 'text/javascript; charset=utf-8')
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate')
        res.setHeader('Pragma', 'no-cache')
        res.setHeader('Expires', '0')
        res.end([
          '// Self-destruct: remove any previously registered worker and clear caches.',
          'if (self.registration) self.registration.unregister().catch(() => {})',
          'if (self.caches) self.caches.keys().then((keys) => keys.forEach((k) => self.caches.delete(k))).catch(() => {})',
          'if (self.clients) self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {',
          '  for (const c of clients) c.postMessage({ type: "sw-self-destructed" })',
          '}).catch(() => {})'
        ].join('\n'))
      })
    }
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    devServiceWorkerSelfDestruct(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: ['robots.txt', 'icons/logo.svg'],
      manifest: {
        name: 'Mahalaxmi Multi Cuisine',
        short_name: 'Mahalaxmi',
        description:
          'Order food directly from Mahalaxmi Multi Cuisine — pizza, burgers, coffee and more.',
        theme_color: '#e23744',
        background_color: '#ffffff',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        scope: '/',
        icons: [
          { src: 'icons/logo.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
          { src: 'icons/logo.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'maskable' }
        ]
      },
      // Custom service worker (src/sw.ts) — registers push + offline caching.
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      injectManifest: {
        globPatterns: ['**/*.{js,css,html,svg,woff2,jpg,jpeg,png}'],
        globIgnores: ['**/*.map']
      },
      devOptions: {
        enabled: false
      }
    })
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  server: {
    port: 5173,
    host: true,
    // Allow any e2b.app preview host (the preview proxy rewrites the hostname).
    allowedHosts: ['.e2b.app', 'localhost', '127.0.0.1'],
    // During local dev, send /api/* to the FastAPI backend.
    proxy: {
      '/api': { target: 'http://localhost:8000', changeOrigin: true }
    }
  },
  preview: {
    port: 5173,
    host: true,
    // Preview the production build with the same /api proxy.
    proxy: {
      '/api': { target: 'http://localhost:8000', changeOrigin: true }
    }
  }
})

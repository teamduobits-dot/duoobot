import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { CartProvider } from './state/cart'
import { AuthProvider } from './state/auth'
import { registerSW } from 'virtual:pwa-register'

// Service worker: only in production. In dev we clear any stale worker/caches.
if (import.meta.env.PROD) {
  registerSW({ immediate: true })
} else {
  // Clear any stale worker/caches left by a previous production preview.
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker
      .getRegistrations()
      .then((registrations) => {
        if (registrations.length > 0 && !sessionStorage.getItem('sw-cleared-once')) {
          sessionStorage.setItem('sw-cleared-once', '1')
          for (const r of registrations) r.unregister()
          window.location.reload()
          return
        }
        for (const r of registrations) r.unregister()
      })
      .catch(() => undefined)
  }
  if ('caches' in window) {
    caches
      .keys()
      .then((keys) => keys.forEach((k) => caches.delete(k)))
      .catch(() => undefined)
  }
  // The self-destructing /sw.js (served by the dev server) tells any already-
  // loaded page that its worker is gone — reload once so the current build shows.
  window.addEventListener('message', (e) => {
    if (e?.data?.type !== 'sw-self-destructed') return
    if (sessionStorage.getItem('sw-cleared-once')) return
    sessionStorage.setItem('sw-cleared-once', '1')
    window.location.reload()
  })
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <CartProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </CartProvider>
    </BrowserRouter>
  </React.StrictMode>
)

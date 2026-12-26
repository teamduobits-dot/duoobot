/// <reference lib="webworker" />
// Mahalaxmi service worker — offline SPA caching + Web Push notifications.
import { clientsClaim } from 'workbox-core'
import { precacheAndRoute, createHandlerBoundToURL } from 'workbox-precaching'
import { registerRoute, setDefaultHandler } from 'workbox-routing'
import { NetworkOnly } from 'workbox-strategies'

// Precache the built assets (SPA shell + bundles).
precacheAndRoute(self.__WB_MANIFEST || [])
setDefaultHandler(createHandlerBoundToURL('/index.html'))

// Never cache API responses.
registerRoute(({ url }) => url.pathname.startsWith('/api'), new NetworkOnly())

// ---- Web Push ----------
self.addEventListener('push', (event) => {
  let data = { title: 'Mahalaxmi', body: 'You have a new notification' }
  try {
    // The payload was sent as JSON: {title, body, data:{url}}.
    if (event.data) {
      const parsed = event.data.json()
      if (parsed && typeof parsed === 'object') {
        data = {
          title: parsed.title ?? data.title,
          body: parsed.body ?? data.body,
          url: parsed.data?.url ?? '/'
        }
      }
    }
  } catch {
    // fall back to plain-text payload
    const text = event.data?.text?.()
    if (text) data = { title: 'Mahalaxmi', body: text, url: '/' }
  }

  const url = data.url || '/'
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: '/icons/logo.svg',
      badge: '/icons/logo.svg',
      data: { url },
      tag: 'mahalaxmi-order',
      renotify: true
    } as NotificationOptions)
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const targetUrl = (event.notification.data && event.notification.data.url) || '/'
  event.waitUntil(
    clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((windowClients) => {
        // Focus an existing tab or open a new one.
        for (const client of windowClients) {
          if ('focus' in client) {
            return client.focus()
          }
        }
        if (clients.openWindow) return clients.openWindow(targetUrl)
      })
  )
})

clientsClaim()

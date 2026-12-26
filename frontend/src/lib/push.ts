// Web Push subscription service.
//
// The owner subscribes from the admin dashboard. The browser gets a push
// subscription, registers it with the backend (idempotently), and then every
// order event (NEW_ORDER / STATUS_CHANGE) is delivered via the outbox
// (see backend/app/services/notifications.py).
//
// The VAPID public key is public-by-design; the backend never returns the
// private key. Nothing here touches secrets.

import {
  getPushPublicKey,
  subscribePush,
  unsubscribePush
} from '@/api/endpoints'

export type PushSupport = 'supported' | 'unsupported' | 'denied' | 'not_configured'

export interface PushState {
  support: PushSupport
  /** Whether the current browser already has an active push subscription. */
  subscribed: boolean
}

function getRegistrationSupport(): PushSupport {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return 'unsupported'
  if (typeof window === 'undefined' || !('PushManager' in window)) return 'unsupported'
  return 'supported'
}

/** Convert a base64url key to the Uint8Array the PushManager expects. */
function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const raw = atob(base64)
  const output = new Uint8Array(new Array(raw.length))
  for (let i = 0; i < raw.length; i++) output[i] = raw.charCodeAt(i)
  return output
}

async function getRegistration(): Promise<ServiceWorkerRegistration> {
  return (await navigator.serviceWorker.ready) as ServiceWorkerRegistration
}

async function getExistingSubscription(): Promise<PushSubscription | null> {
  if (typeof PushManager === 'undefined') return null
  const reg = await navigator.serviceWorker.ready
  const sub = await reg.pushManager.getSubscription()
  return sub
}

export async function pushState(): Promise<PushState> {
  const support = getRegistrationSupport()
  if (support !== 'supported') return { support, subscribed: false }
  if (typeof Notification !== 'undefined' && Notification.permission === 'denied') {
    return { support: 'denied', subscribed: false }
  }
  let configured = false
  try {
    const { configured: ok } = await getPushPublicKey()
    configured = ok
  } catch {
    return { support: 'not_configured', subscribed: false }
  }
  if (!configured) return { support: 'not_configured', subscribed: false }
  const existing = await getExistingSubscription()
  return { support, subscribed: !!existing }
}

export interface PushResult {
  ok: boolean
  message?: string
}

/**
 * Request permission and subscribe the browser to push. Resolves to ok:true
 * when a subscription is registered with the backend.
 */
export async function subscribeToPush(): Promise<PushResult> {
  const support = getRegistrationSupport()
  if (support !== 'supported') {
    return { ok: false, message: 'This browser does not support push notifications.' }
  }

  let publicKeyInfo: { public_key: string; configured: boolean }
  try {
    publicKeyInfo = await getPushPublicKey()
  } catch {
    return { ok: false, message: 'Could not reach the server to get the push key.' }
  }
  if (!publicKeyInfo.configured || !publicKeyInfo.public_key) {
    return {
      ok: false,
      message:
        'Push is not configured yet — the owner must generate VAPID keys (see backend/.env.example).'
    }
  }

  if (typeof Notification === 'undefined') {
    return { ok: false, message: 'This browser does not support notifications.' }
  }

  const permission = await Notification.requestPermission()
  if (permission !== 'granted') {
    return {
      ok: false,
      message:
        permission === 'denied'
          ? 'Notifications are blocked. Enable them in your browser settings or site settings, then try again.'
          : 'Notification permission was not granted.'
    }
  }

  const registration = await getRegistration()

  // Reuse an existing subscription if the browser still has one.
  let subscription = await registration.pushManager.getSubscription()
  if (!subscription) {
    try {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKeyInfo.public_key) as BufferSource
      })
    } catch (err) {
      return {
        ok: false,
        message: err instanceof Error ? err.message : 'Browser could not create a push subscription.'
      }
    }
  }

  const json = subscription.toJSON() as {
    endpoint?: string
    keys?: { p256dh?: string; auth?: string }
  }
  if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
    return { ok: false, message: 'The browser returned an incomplete push subscription.' }
  }

  try {
    await subscribePush(
      json.endpoint,
      json.keys.p256dh,
      json.keys.auth,
      typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 200) : ''
    )
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Network error registering subscription.'
    }
  }

  return { ok: true }
}

/** Unsubscribe the browser and remove it from the backend. */
export async function unsubscribeFromPush(): Promise<PushResult> {
  const support = getRegistrationSupport()
  if (support !== 'supported') return { ok: false, message: 'Push is not supported.' }

  const subscription = await getExistingSubscription()
  if (!subscription) return { ok: false, message: 'No active subscription to remove.' }

  const endpoint = subscription.endpoint
  try {
    await unsubscribePush(endpoint)
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Network error removing subscription.'
    }
  }
  // Remove the browser-side subscription too — the backend row is already gone.
  try {
    await subscription.unsubscribe()
  } catch {
    // Browser-side teardown is best-effort; the backend row is deleted either way.
  }
  return { ok: true }
}

import { useEffect, useState } from 'react'
import { Bell, BellOff, BellRing, Loader2 } from 'lucide-react'
import {
  pushState,
  subscribeToPush,
  unsubscribeFromPush,
  type PushSupport,
  type PushState
} from '@/lib/push'

export default function PushSubscribeButton({ variant = 'sidebar' }: { variant?: 'sidebar' | 'inline' }) {
  const [state, setState] = useState<PushState | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [messageTone, setMessageTone] = useState<'ok' | 'error'>('ok')

  const refresh = async () => {
    setState(await pushState())
  }

  useEffect(() => {
    refresh()
  }, [])

  const handleToggle = async () => {
    if (!state) return
    setBusy(true)
    setMessage(null)
    try {
      if (state.subscribed) {
        const res = await unsubscribeFromPush()
        setMessageTone(res.ok ? 'ok' : 'error')
        setMessage(res.ok ? 'Notifications turned off.' : res.message ?? 'Could not turn off.')
        await refresh()
      } else {
        const res = await subscribeToPush()
        setMessageTone(res.ok ? 'ok' : 'error')
        setMessage(res.ok ? 'Notifications on — you’ll be alerted on new orders.' : res.message ?? 'Could not turn on.')
        await refresh()
      }
    } finally {
      setBusy(false)
    }
  }

  const supportLabel = (s: PushSupport): string => {
    switch (s) {
      case 'unsupported':
        return 'Not supported'
      case 'denied':
        return 'Blocked'
      case 'not_configured':
        return 'Not configured'
      default:
        return ''
    }
  }

  const btnClass: Record<string, string> = {
    sidebar: 'push-toggle',
    inline: 'btn btn--ghost'
  }

  const toneClass: Record<string, string> = {
    sidebar: 'push-toggle__status',
    inline: 'push-toggle__status push-toggle__status--inline'
  }

  return (
    <div className={variant === 'sidebar' ? 'push-toggle push-toggle--sidebar' : 'push-toggle push-toggle--inline'}>
      <div className="push-toggle__row">
        {state?.subscribed ? <BellRing size={16} /> : <Bell size={16} />}
        <span className={toneClass[variant]}>
          {state === null
            ? 'Checking…'
            : state.subscribed
              ? 'Notifications on'
              : state.support === 'supported'
                ? 'Notifications off'
                : supportLabel(state.support)}
        </span>
      </div>

      {state?.support === 'supported' ? (
        <button
          type="button"
          className={`${btnClass[variant]} ${state.subscribed ? 'push-toggle__btn--off' : 'push-toggle__btn--on'}`}
          onClick={handleToggle}
          disabled={busy}
        >
          {busy ? (
            <Loader2 size={15} className="spin" />
          ) : state.subscribed ? (
            <>
              <BellOff size={15} /> Turn off
            </>
          ) : (
            <>
              <Bell size={15} /> Turn on
            </>
          )}
        </button>
      ) : (
        <p className="push-toggle__hint">
          {state?.support === 'denied'
            ? 'Browser notifications are blocked — allow notifications for this site to enable order alerts.'
            : state?.support === 'not_configured'
              ? 'The server has no VAPID keys configured — paste them into backend/.env to enable push.'
              : 'This browser does not support push notifications.'}
        </p>
      )}

      {message && (
        <p className={`push-toggle__message ${messageTone === 'error' ? 'push-toggle__message--error' : 'push-toggle__message--ok'}`}>
          {message}
        </p>
      )}
    </div>
  )
}

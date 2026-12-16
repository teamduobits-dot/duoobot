import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CheckCircle2, Loader2, CreditCard, ExternalLink, AlertCircle } from 'lucide-react'
import UpiQr from '@/components/UpiQr'
import { getRestaurantStatus } from '@/api/endpoints'
import { submitPaymentUtr } from '@/api/endpoints'
import { buildUpiUri } from '@/lib/upi'
import { formatPrice } from '@/lib/format'
import type { OrderCreated } from '@/api/endpoints'

export default function UpiConfirmation({ order }: { order: OrderCreated }) {
  const navigate = useNavigate()
  const [upiId, setUpiId] = useState<string>('')
  const [utr, setUtr] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(false)

  useEffect(() => {
    let active = true
    getRestaurantStatus()
      .then((s) => active && setUpiId(s.upi_id))
      .catch(() => active && setUpiId(''))
    return () => {
      active = false
    }
  }, [])

  const total = Number(order.total_amount)
  const upiUri = useMemo(
    () => (upiId ? buildUpiUri({ upiId, name: 'Mahalaxmi', amount: total, note: order.order_number }) : ''),
    [upiId, total, order.order_number]
  )

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    const ref = utr.trim()
    if (ref.length < 6) {
      setError('Enter the UTR (at least 6 characters) from your UPI app.')
      return
    }
    setSubmitting(true)
    try {
      const accessToken = (order as OrderCreated & { access_token: string }).access_token
      await submitPaymentUtr(order.order_number, accessToken, ref)
      setSubmitted(true)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Could not submit UTR.'
      setError(message)
    } finally {
      setSubmitting(false)
    }
  }

  if (submitted) {
    return (
      <div className="page">
        <div className="confirmation">
          <CheckCircle2 size={56} />
          <h1>UTR recorded</h1>
          <p className="confirmation__order">Order number: <strong>{order.order_number}</strong></p>
          <p className="confirmation__note">
            <CreditCard size={18} />
            <span>
              Thank you — your UTR has been saved. The owner will verify your UPI payment manually
              before preparing your order. Your order is <strong>PENDING</strong> until then.
            </span>
          </p>
          <div className="confirmation__actions">
            <button type="button" className="btn btn--primary" onClick={() => navigate(`/track/${order.order_number}`)}>
              Track this order
            </button>
            <button type="button" className="btn btn--ghost btn--outline" onClick={() => navigate('/menu')}>
              Back to menu
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="page">
      <div className="confirmation">
        <CheckCircle2 size={52} />
        <h1>Order placed!</h1>
        <p className="confirmation__order">Order number: <strong>{order.order_number}</strong></p>

        <div className="upi-panel">
          <h2 className="upi-panel__title">Pay via UPI</h2>
          <p className="upi-panel__hint">
            Scan the QR code or open the UPI link in your UPI app (GPay / PhonePe / Paytm).
          </p>

          {upiId ? (
            <UpiQr uri={upiUri} size={200} />
          ) : (
            <div className="upi-panel__no-id">
              <AlertCircle size={16} />
              <span>UPI ID is not configured yet. Ask the owner to set it in settings.</span>
            </div>
          )}

          <div className="upi-panel__amount">
            <span>Pay</span>
            <strong>{formatPrice(total)}</strong>
          </div>

          {upiId && (
            <a className="btn btn--primary upi-panel__pay" href={upiUri}>
              <CreditCard size={18} /> Pay {formatPrice(total)} via UPI <ExternalLink size={14} />
            </a>
          )}

          {upiId && (
            <p className="upi-panel__id">UPI: {upiId}</p>
          )}
        </div>

        <form onSubmit={handleSubmit} noValidate className="upi-utr">
          <label className="field">
            <span>Transaction reference (UTR) from your UPI app</span>
            <input
              type="text"
              value={utr}
              onChange={(e) => setUtr(e.target.value)}
              placeholder="e.g. 123456789012"
              aria-label="UTR"
            />
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button type="submit" className="btn btn--primary upi-utr__submit" disabled={submitting}>
            {submitting ? <><Loader2 size={18} className="spin" /> Recording…</> : 'Record payment details'}
          </button>
          <p className="upi-utr__hint">
            After you pay, enter the UTR here. The owner will verify your payment manually
            before preparing your order.
          </p>
        </form>

        <div className="confirmation__actions">
          <button type="button" className="btn btn--ghost btn--outline" onClick={() => navigate(`/track/${order.order_number}`)}>
            Track this order
          </button>
        </div>
      </div>
    </div>
  )
}

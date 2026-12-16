import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, XCircle, RefreshCw } from 'lucide-react'
import { getAdminOrders, getOrderPayment, verifyOrderPayment, type OrderSummary, type AdminPayment } from '@/api/admin'
import { formatPrice, statusLabel, formatDateTime } from '@/lib/admin'
import { Skeleton } from '@/components/Skeleton'

type Row = { order: OrderSummary; payment: AdminPayment | null }

export default function Payments() {
  const [rows, setRows] = useState<Row[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [utr, setUtr] = useState<Record<string, string>>({})

  const load = () => {
    setLoading(true)
    setError(null)
    // Load all orders, keep only UPI with pending/failed payment
    getAdminOrders({ limit: 100 })
      .then((orders) => {
        const upi = orders.filter((o) => o.payment_method === 'UPI' && (o.payment_status === 'PENDING' || o.payment_status === 'UNPAID'))
        return Promise.all(
          upi.map(async (o) => ({
            order: o,
            payment: await getOrderPayment(o.id).catch(() => null)
          }))
        )
      })
      .then((r) => setRows(r))
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const handleVerify = async (orderId: string, action: 'verify' | 'reject') => {
    setBusy(orderId)
    setMessage(null)
    try {
      const p = await verifyOrderPayment(orderId, action, utr[orderId] || undefined)
      setMessage(`Payment ${action === 'verify' ? 'verified' : 'rejected'}.`)
      setRows((prev) => prev.map((r) => (r.order.id === orderId ? { ...r, order: { ...r.order, payment_status: p.payment_status }, payment: p } : r)))
      setUtr((prev) => { const next = { ...prev }; delete next[orderId]; return next })
    } catch (err: unknown) {
      const m = err instanceof Error ? err.message : 'Action failed.'
      setMessage(m)
    } finally {
      setBusy(null)
    }
  }

  if (loading) {
    return (
      <div className="admin-page">
        <div className="admin-page__header" aria-hidden="true">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="skeleton skeleton--title" style={{ width: '36%' }} />
            <div className="skeleton skeleton--line" style={{ width: 260, height: 12 }} />
          </div>
        </div>
        <div className="admin-payments" aria-hidden="true">
          {[1, 2].map((i) => (
            <div className="sk-settings-card" key={i} style={{ maxWidth: 720 }}>
              <div className="sk-meta-row">
                <Skeleton className="sk-deal-card__line" style={{ width: 170, height: 13 }} />
                <Skeleton className="sk-deal-card__line" style={{ width: 64, height: 18, borderRadius: 6 }} />
              </div>
              <div className="sk-meta-row">
                <Skeleton className="sk-deal-card__line" style={{ width: 110, height: 11 }} />
                <Skeleton className="sk-deal-card__line" style={{ width: 84, height: 11 }} />
              </div>
              <div className="sk-meta-rows" style={{ borderTop: 'none', paddingTop: 0, margin: 0 }}>
                <Skeleton className="sk-deal-card__line" style={{ width: '82%', height: 12 }} />
                <Skeleton className="sk-deal-card__line" style={{ width: '40%', height: 12 }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <div>
          <h1 className="admin-page__title">Payments</h1>
          <p className="admin-page__sub">Manually verify UPI payments after checking the UTR in your bank app.</p>
        </div>
        <button type="button" className="btn btn--ghost btn--outline" onClick={load}><RefreshCw size={16} /> Refresh</button>
      </header>

      {error && <p className="form-error">{error}</p>}
      {message && <p className="admin-notice">{message}</p>}

      {rows.length === 0 ? (
        <div className="empty-state">
          <CheckCircle2 size={40} />
          <h2>All UPI payments settled</h2>
          <p>There are no pending UPI payments to verify.</p>
        </div>
      ) : (
        <div className="admin-payments">
          {rows.map((row) => {
            const o = row.order
            const p = row.payment
            const isPending = p ? p.payment_status === 'PENDING' || p.payment_status === 'UNPAID' : o.payment_status === 'PENDING' || o.payment_status === 'UNPAID'
            return (
              <div className="admin-payment-card" key={o.id}>
                <div className="admin-payment-card__row">
                  <div>
                    <Link to={`/admin/orders/${o.id}`} className="admin-payment-card__number">{o.order_number}</Link>
                    <p className="admin-payment-card__customer">{o.customer_name} · {o.customer_phone}</p>
                    <p className="admin-payment-card__meta">{formatDateTime(o.created_at)}</p>
                  </div>
                  <span className={`status-pill status-pill--${(p?.payment_status ?? o.payment_status).toLowerCase()}`}>{statusLabel(p?.payment_status ?? o.payment_status)}</span>
                </div>

                <div className="admin-payment-card__amount">
                  <span>Amount to verify</span>
                  <strong>{formatPrice(Number(o.total_amount))}</strong>
                </div>

                {isPending && (
                  <div className="admin-payment-card__action">
                    <label className="field">
                      <span>UTR / reference (optional)</span>
                      <input
                        type="text"
                        value={utr[o.id] ?? ''}
                        onChange={(e) => setUtr((prev) => ({ ...prev, [o.id]: e.target.value }))}
                        placeholder="e.g. 123456789012"
                        maxLength={120}
                      />
                    </label>
                    <div className="admin-actions">
                      <button type="button" className="btn btn--primary" disabled={busy === o.id} onClick={() => handleVerify(o.id, 'verify')}>
                        <CheckCircle2 size={16} /> Verify payment
                      </button>
                      <button type="button" className="btn btn--danger" disabled={busy === o.id} onClick={() => handleVerify(o.id, 'reject')}>
                        <XCircle size={16} /> Reject
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

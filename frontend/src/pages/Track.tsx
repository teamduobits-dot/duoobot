import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { CheckCircle2, Loader2, Package } from 'lucide-react'
import { trackOrder, submitPaymentUtr, getOrderNotifications, type OrderTracked, type OrderNotification } from '@/api/endpoints'
import { getTrackedOrders, type TrackedOrder } from '@/lib/orders'
import { formatPrice } from '@/lib/format'
import { SkeletonOrderDetail, Skeleton } from '@/components/Skeleton'

const STATUS_LABEL: Record<string, { label: string; step: number }> = {
  PLACED: { label: 'Order placed', step: 1 },
  ACCEPTED: { label: 'Confirmed by owner', step: 2 },
  PREPARING: { label: 'Preparing', step: 3 },
  READY: { label: 'Ready', step: 4 },
  OUT_FOR_DELIVERY: { label: 'Out for delivery', step: 5 },
  DELIVERED: { label: 'Delivered', step: 6 },
  REJECTED: { label: 'Rejected', step: 0 },
  CANCELLED: { label: 'Cancelled', step: 0 }
}


export default function Track() {
  const { orderId } = useParams<{ orderId: string }>()
  const [orders, setOrders] = useState<TrackedOrder[]>([])
  const [active, setActive] = useState<{ order: TrackedOrder; detail: OrderTracked | null; error: string | null; loading: boolean } | null>(null)
  const [utr, setUtr] = useState('')
  const [utrBusy, setUtrBusy] = useState(false)
  const [utrMessage, setUtrMessage] = useState<string | null>(null)
  const [notifications, setNotifications] = useState<OrderNotification[]>([])
  const [notifLoading, setNotifLoading] = useState(false)

  useEffect(() => {
    const list = getTrackedOrders()
    setOrders(list)

    if (orderId) {
      const match = list.find((o) => o.orderNumber === orderId)
      if (match) {
        loadDetail(match)
      } else {
        setActive({ order: { orderNumber: orderId, accessToken: '', createdAt: '', totalAmount: '', paymentMethod: '' }, detail: null, error: 'Order not found in this device.', loading: false })
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId])

  const loadNotifications = async (order: TrackedOrder) => {
    if (!order.accessToken) {
      setNotifications([])
      return
    }
    setNotifLoading(true)
    try {
      const list = await getOrderNotifications(order.orderNumber, order.accessToken)
      setNotifications(list)
    } catch {
      setNotifications([])
    } finally {
      setNotifLoading(false)
    }
  }

  const loadDetail = async (order: TrackedOrder) => {
    setActive({ order, detail: null, error: null, loading: true })
    try {
      const [detail] = await Promise.all([
        trackOrder(order.orderNumber, order.accessToken),
        loadNotifications(order)
      ])
      setActive({ order, detail, error: null, loading: false })
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Could not load order status.'
      setActive({ order, detail: null, error: message, loading: false })
    }
  }

  const handleUtrSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!active?.order.accessToken) return
    const ref = utr.trim()
    if (ref.length < 6) {
      setUtrMessage('Enter the UTR (at least 6 characters).')
      return
    }
    setUtrBusy(true)
    setUtrMessage(null)
    try {
      await submitPaymentUtr(active.order.orderNumber, active.order.accessToken, ref)
      setUtrMessage('UTR recorded. The owner will verify your payment shortly.')
      setUtr('')
      loadDetail(active.order)
      loadNotifications(active.order)
    } catch (err: unknown) {
      setUtrMessage(err instanceof Error ? err.message : 'Could not record UTR.')
    } finally {
      setUtrBusy(false)
    }
  }

  return (
    <div className="page">
      <header className="page__header">
        <h1 className="page__title">Track order</h1>
        <p className="page__sub">Order status updates in real time from the backend.</p>
      </header>

      {active && (
        <section className="order-detail">
          <div className="order-detail__head">
            <div>
              <p className="order-detail__number">{active.order.orderNumber}</p>
              {active.detail && (
                <p className="order-detail__time">
                  Placed {new Date(active.detail.created_at).toLocaleString()}
                </p>
              )}
            </div>
            <Link to="/menu" className="back-link">Shop more</Link>
          </div>

          {active.loading && <SkeletonOrderDetail />}
          {active.error && <p className="form-error">{active.error}</p>}

          {active.detail && (
            <>
              <StatusTimeline status={active.detail.order_status} />
              <div className="order-detail__meta">
                <div className="order-detail__meta-row">
                  <span>Payment</span>
                  <strong className={`status-pill status-pill--${active.detail.payment_status.toLowerCase()}`}>
                    {active.detail.payment_status}
                  </strong>
                </div>
                <div className="order-detail__meta-row">
                  <span>Method</span>
                  <strong>{active.detail.payment_method}</strong>
                </div>
                <div className="order-detail__meta-row">
                  <span>Total</span>
                  <strong>{formatPrice(Number(active.detail.total_amount))}</strong>
                </div>
              </div>
              <div className="order-detail__items">
                <h3>Items</h3>
                <ul>
                  {active.detail.items.map((it, i) => (
                    <li key={i}>
                      <span>{it.quantity}× {it.product_name_snapshot}{it.variant_name_snapshot ? ` (${it.variant_name_snapshot})` : ''}</span>
                      <span>{formatPrice(Number(it.item_total))}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button type="button" className="btn btn--ghost btn--outline" onClick={() => loadDetail(active.order)}>
                Refresh status
              </button>

              <section className="notif-history" aria-label="Order notifications">
                <h3 className="notif-history__title">Order notifications</h3>
                {notifLoading && (
                  <ul className="notif-history__list" aria-hidden="true">
                    {[1, 2].map((i) => (
                      <li key={i} className="notif-history__item">
                        <Skeleton className="sk-deal-card__line" style={{ width: '42%', height: 10 }} />
                        <Skeleton className="sk-deal-card__line" style={{ width: '86%', height: 12, marginTop: 8 }} />
                        <Skeleton className="sk-deal-card__line" style={{ width: '38%', height: 10, marginTop: 8 }} />
                      </li>
                    ))}
                  </ul>
                )}
                {!notifLoading && notifications.length === 0 && (
                  <p className="notif-history__empty">No notifications recorded yet.</p>
                )}
                {notifications.length > 0 && (
                  <ul className="notif-history__list">
                    {notifications.map((n) => (
                      <li key={n.id} className="notif-history__item">
                        <div className="notif-history__head">
                          <span className="notif-history__type">{n.notification_type.replace('_', ' ')}</span>
                          <span className={`notif-history__status notif-history__status--${n.delivery_status.toLowerCase()}`}>
                            {n.delivery_status}
                          </span>
                        </div>
                        <p className="notif-history__message">{n.message}</p>
                        <p className="notif-history__time">{new Date(n.created_at).toLocaleString()}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {active.detail.payment_method === 'UPI' && active.detail.payment_status === 'PENDING' && (
                <form onSubmit={handleUtrSubmit} className="upi-utr" noValidate>
                  <h3 className="upi-utr__title">Record your payment</h3>
                  <label className="field">
                    <span>UTR from your UPI app</span>
                    <input
                      type="text"
                      value={utr}
                      onChange={(e) => setUtr(e.target.value)}
                      placeholder="e.g. 123456789012"
                      aria-label="UTR"
                    />
                  </label>
                  {utrMessage && <p className="admin-notice">{utrMessage}</p>}
                  <button type="submit" className="btn btn--primary upi-utr__submit" disabled={utrBusy}>
                    {utrBusy ? <><Loader2 size={16} className="spin" /> Recording…</> : 'Record payment'}
                  </button>
                  <p className="upi-utr__hint">Enter the UTR after you pay. The owner verifies manually before preparing your order.</p>
                </form>
              )}
            </>
          )}
        </section>
      )}

      {!active && (
        <>
          {orders.length === 0 ? (
            <div className="empty-state">
              <Package size={44} />
              <h2>No orders yet</h2>
              <p>Place an order from the menu to track it here.</p>
              <Link to="/menu" className="btn btn--primary">Browse menu</Link>
            </div>
          ) : (
            <section className="order-list">
              <h2 className="section__title">Your recent orders</h2>
              <ul>
                {orders.map((o) => (
                  <li key={o.orderNumber}>
                    <button type="button" onClick={() => { setActive({ order: o, detail: null, error: null, loading: true }); loadDetail(o) }}>
                      <span className="order-list__number">{o.orderNumber}</span>
                      <span className="order-list__meta">
                        <span>{o.paymentMethod}</span>
                        <span>{formatPrice(Number(o.totalAmount))}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  )
}

function StatusTimeline({ status }: { status: string }) {
  const meta = STATUS_LABEL[status] ?? { label: status, step: 0 }
  const isRejected = status === 'REJECTED' || status === 'CANCELLED'
  const steps = ['Placed', 'Confirmed', 'Preparing', 'Ready', 'Out for delivery', 'Delivered']

  return (
    <div className="timeline">
      {steps.map((label, i) => {
        const stepNum = i + 1
        const done = !isRejected && stepNum <= meta.step
        const current = !isRejected && stepNum === meta.step
        return (
          <div key={label} className={`timeline__step ${done ? 'is-done' : ''} ${current ? 'is-current' : ''}`}>
            <span className="timeline__dot">{done ? <CheckCircle2 size={14} /> : null}</span>
            <span className="timeline__label">{label}</span>
          </div>
        )
      })}
      {isRejected && (
        <p className="timeline__terminal">Order {meta.label.toLowerCase()}</p>
      )}
      {status === 'DELIVERED' && (
        <p className="timeline__terminal timeline__terminal--ok">Delivered — enjoy your meal!</p>
      )}
    </div>
  )
}

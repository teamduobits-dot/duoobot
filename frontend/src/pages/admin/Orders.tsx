import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Phone, MapPin, FileText, Navigation } from 'lucide-react'
import {
  getAdminOrders,
  getAdminOrder,
  updateOrderStatus,
  getOrderPayment,
  type OrderSummary,
  type OrderDetail,
  type AdminPayment
} from '@/api/admin'
import { formatPrice, statusLabel, formatDateTime } from '@/lib/admin'
import { SkeletonAdminRows, SkeletonOrderDetail } from '@/components/Skeleton'

const STATUS_TABS: { key: string; label: string }[] = [
  { key: '', label: 'All' },
  { key: 'PLACED', label: 'Placed' },
  { key: 'ACCEPTED', label: 'Accepted' },
  { key: 'PREPARING', label: 'Preparing' },
  { key: 'READY', label: 'Ready' },
  { key: 'OUT_FOR_DELIVERY', label: 'Out for delivery' },
  { key: 'DELIVERED', label: 'Delivered' }
]

const NEXT_TRANSITIONS: Record<string, string[]> = {
  PLACED: ['ACCEPTED', 'REJECTED', 'CANCELLED'],
  ACCEPTED: ['PREPARING', 'REJECTED', 'CANCELLED'],
  PREPARING: ['READY', 'CANCELLED'],
  READY: ['OUT_FOR_DELIVERY', 'CANCELLED'],
  OUT_FOR_DELIVERY: ['DELIVERED'],
  DELIVERED: [],
  REJECTED: [],
  CANCELLED: []
}

const NEXT_LABEL: Record<string, string> = {
  ACCEPTED: 'Accept order',
  PREPARING: 'Start preparing',
  READY: 'Mark ready',
  OUT_FOR_DELIVERY: 'Out for delivery',
  DELIVERED: 'Mark delivered',
  REJECTED: 'Reject order',
  CANCELLED: 'Cancel order'
}


function buildMapsUrl(latitude: number | null, longitude: number | null, address: string): string {
  if (latitude !== null && longitude !== null) {
    return `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`
  }
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`
}

export default function Orders() {
  const { id } = useParams<{ id: string }>()
  return id ? <OrderDetail id={id} /> : <OrderList />
}

function OrderList() {
  const [orders, setOrders] = useState<OrderSummary[]>([])
  const [activeTab, setActiveTab] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = (status: string) => {
    setLoading(true)
    getAdminOrders({ status: status || undefined, limit: 100 })
      .then((o) => { setOrders(o); setError(null) })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load(activeTab) }, [activeTab])

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <h1 className="admin-page__title">Orders</h1>
        <p className="admin-page__sub">Accept, prepare, and deliver your orders.</p>
      </header>

      <nav className="admin-tabs" aria-label="Filter orders">
        {STATUS_TABS.map((t) => (
          <button key={t.key} type="button" className={`admin-tabs__tab ${activeTab === t.key ? 'is-active' : ''}`} onClick={() => setActiveTab(t.key)}>
            {t.label}
          </button>
        ))}
      </nav>

      {error && <p className="form-error">{error}</p>}

      {loading ? (
        <SkeletonAdminRows count={6} />
      ) : orders.length === 0 ? (
        <div className="empty-state"><p>No orders in this view.</p></div>
      ) : (
        <ul className="admin-list">
          {orders.map((o) => (
            <li key={o.id} className="admin-list__row">
              <Link to={`/admin/orders/${o.id}`} className="admin-list__link">
                <div>
                  <p className="admin-list__title">{o.order_number}</p>
                  <p className="admin-list__meta">{o.customer_name} · {formatDateTime(o.created_at)}</p>
                </div>
                <div className="admin-list__right">
                  <span className={`order-status-pill order-status-pill--${o.order_status.toLowerCase()}`}>{o.order_status}</span>
                  <span className="admin-list__price">{formatPrice(Number(o.total_amount))}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function OrderDetail({ id }: { id: string }) {
  const [order, setOrder] = useState<OrderDetail | null>(null)
  const [payment, setPayment] = useState<AdminPayment | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [transitioning, setTransitioning] = useState<string | null>(null)
  const [transitionError, setTransitionError] = useState<string | null>(null)

  const load = () => {
    setLoading(true)
    Promise.all([
      getAdminOrder(id),
      getOrderPayment(id).catch(() => null)
    ])
      .then(([o, p]) => { setOrder(o); setPayment(p); setError(null) })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [id])

  const handleTransition = async (newStatus: string) => {
    if (!order) return
    setTransitioning(newStatus)
    setTransitionError(null)
    try {
      const updated = await updateOrderStatus(order.id, newStatus, '')
      setOrder(updated)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Could not update status.'
      setTransitionError(message)
    } finally {
      setTransitioning(null)
    }
  }

  if (loading) {
    return (
      <div className="admin-page">
        <BackButton />
        <div className="admin-page__header" aria-hidden="true">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="skeleton skeleton--title" style={{ width: '42%' }} />
            <div className="skeleton skeleton--line" style={{ width: 180, height: 12 }} />
          </div>
        </div>
        <div className="sk-settings-card" style={{ maxWidth: 680 }}>
          <SkeletonOrderDetail />
        </div>
      </div>
    )
  }

  if (error || !order) {
    return (
      <div className="admin-page">
        <Link to="/admin/orders" className="back-link"><ArrowLeft size={16} /> Back to orders</Link>
        <div className="empty-state"><h2>Order not found</h2><p>{error ?? 'Could not load this order.'}</p></div>
      </div>
    )
  }

  const next = NEXT_TRANSITIONS[order.order_status] ?? []

  return (
    <div className="admin-page">
      <BackButton />

      <header className="admin-page__header">
        <div>
          <h1 className="admin-page__title">{order.order_number}</h1>
          <p className="admin-page__sub">{formatDateTime(order.created_at)}</p>
        </div>
        <span className={`order-status-pill order-status-pill--${order.order_status.toLowerCase()}`}>{statusLabel(order.order_status)}</span>
      </header>

      {transitionError && <p className="form-error">{transitionError}</p>}

      <div className="admin-detail-grid">
        <section className="admin-detail-card">
          <h2>Customer</h2>
          <p className="admin-detail-row"><strong>{order.customer_name}</strong></p>
          <p className="admin-detail-row"><Phone size={14} /> <a href={`tel:${order.customer_phone}`}>{order.customer_phone}</a></p>
          <p className="admin-detail-row"><MapPin size={14} /> {order.delivery_address}, {order.locality}{order.landmark ? ` · ${order.landmark}` : ''}</p>
          {order.customer_instructions && (
            <p className="admin-detail-row"><FileText size={14} /> {order.customer_instructions}</p>
          )}
          <a
            className="btn btn--ghost btn--outline"
            href={buildMapsUrl(order.latitude, order.longitude, `${order.delivery_address}, ${order.locality}`)}
            target="_blank"
            rel="noreferrer"
          >
            <Navigation size={16} /> Navigate to customer
          </a>
        </section>

        <section className="admin-detail-card">
          <h2>Payment</h2>
          <p className="admin-detail-row">Method: <strong>{order.payment_method}</strong></p>
          <p className="admin-detail-row">Status: <strong className={`status-pill status-pill--${order.payment_status.toLowerCase()}`}>{statusLabel(order.payment_status)}</strong></p>
          {payment && (
            <>
              <p className="admin-detail-row">Amount: <strong>{formatPrice(Number(payment.amount))}</strong></p>
              {payment.transaction_reference && (
                <p className="admin-detail-row">UTR/Ref: {payment.transaction_reference}</p>
              )}
              {payment.verified_by && <p className="admin-detail-row">Verified {formatDateTime(payment.verified_at)}</p>}
            </>
          )}
          <Link to={`/admin/payments`} className="admin-section__link">Manage payments →</Link>
        </section>
      </div>

      <section className="admin-detail-card">
        <h2>Items</h2>
        <ul className="admin-items">
          {order.items.map((it, i) => (
            <li key={i} className="admin-items__row">
              <div>
                <strong>{it.product_name_snapshot}</strong>
                {it.variant_name_snapshot && <span className="admin-items__variant"> · {it.variant_name_snapshot}</span>}
                {it.selected_addons_snapshot && it.selected_addons_snapshot.length > 0 && (
                  <span className="admin-items__addons"> + {it.selected_addons_snapshot.map((a) => a.name).join(', ')}</span>
                )}
              </div>
              <div className="admin-items__price">{it.quantity}× {formatPrice(Number(it.unit_price))} · {formatPrice(Number(it.item_total))}</div>
            </li>
          ))}
        </ul>
        <div className="admin-items__footer">
          <span>Subtotal {formatPrice(Number(order.subtotal))}</span>
          {Number(order.discount) > 0 && <span>Discount −{formatPrice(Number(order.discount))}</span>}
          {Number(order.delivery_charge) > 0 && <span>Delivery {formatPrice(Number(order.delivery_charge))}</span>}
          <strong>Total {formatPrice(Number(order.total_amount))}</strong>
        </div>
      </section>

      {next.length > 0 && (
        <section className="admin-detail-card">
          <h2>Update status</h2>
          <div className="admin-actions">
            {next.map((status) => (
              <button
                key={status}
                type="button"
                className={`btn ${status === 'REJECTED' || status === 'CANCELLED' ? 'btn--danger' : 'btn--primary'}`}
                disabled={transitioning !== null}
                onClick={() => handleTransition(status)}
              >
                {transitioning === status ? 'Updating…' : (NEXT_LABEL[status] ?? status)}
              </button>
            ))}
          </div>
        </section>
      )}

      {next.length === 0 && (
        <section className="admin-detail-card">
          <p className="admin-detail-note">This order is {statusLabel(order.order_status).toLowerCase()} and cannot be changed.</p>
        </section>
      )}
    </div>
  )
}

function BackButton() {
  return (
    <Link to="/admin/orders" className="back-link"><ArrowLeft size={16} /> Back to orders</Link>
  )
}

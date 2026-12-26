import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ShoppingBag, Wallet, CheckCircle2, Clock, ArrowRight } from 'lucide-react'
import { getAdminOrderStats, getAdminOrders, type OrderStats, type OrderSummary } from '@/api/admin'
import { formatPrice } from '@/lib/admin'
import { SkeletonKpiGrid, SkeletonAdminRows } from '@/components/Skeleton'

export default function Dashboard() {
  const [stats, setStats] = useState<OrderStats | null>(null)
  const [recent, setRecent] = useState<OrderSummary[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    Promise.all([getAdminOrderStats(), getAdminOrders({ limit: 5 })])
      .then(([s, r]) => {
        if (!active) return
        setStats(s)
        setRecent(r)
      })
      .catch((e: Error) => active && setError(e.message))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [])

  if (loading) {
    return (
      <div className="admin-page">
        <div className="admin-page__header" aria-hidden="true">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="skeleton skeleton--title" style={{ width: '34%' }} />
            <div className="skeleton skeleton--line" style={{ width: 210, height: 12 }} />
          </div>
        </div>
        <SkeletonKpiGrid />
        <h2 className="admin-section__title" aria-hidden="true">Recent orders</h2>
        <SkeletonAdminRows count={5} />
      </div>
    )
  }

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <h1 className="admin-page__title">Overview</h1>
        <p className="admin-page__sub">Live snapshot of your restaurant.</p>
      </header>

      {error && <p className="form-error">{error}</p>}

      <div className="kpi-grid">
        <div className="kpi-card">
          <ShoppingBag size={22} />
          <span className="kpi-card__label">Total orders</span>
          <span className="kpi-card__value">{stats?.total_orders ?? 0}</span>
        </div>
        <div className="kpi-card">
          <Clock size={22} />
          <span className="kpi-card__label">Pending</span>
          <span className="kpi-card__value">{stats?.pending_orders ?? 0}</span>
        </div>
        <div className="kpi-card">
          <CheckCircle2 size={22} />
          <span className="kpi-card__label">Delivered</span>
          <span className="kpi-card__value">{stats?.delivered_orders ?? 0}</span>
        </div>
        <div className="kpi-card kpi-card--revenue">
          <Wallet size={22} />
          <span className="kpi-card__label">Revenue</span>
          <span className="kpi-card__value">{formatPrice(stats?.total_revenue ?? 0)}</span>
        </div>
      </div>

      <h2 className="admin-section__title">Recent orders</h2>
      {recent.length > 0 ? (
        <ul className="admin-list">
          {recent.map((o) => (
            <li key={o.id} className="admin-list__row">
              <Link to={`/admin/orders/${o.id}`} className="admin-list__link">
                <div>
                  <p className="admin-list__title">{o.order_number}</p>
                  <p className="admin-list__meta">
                    {o.customer_name} · {o.customer_phone}
                  </p>
                </div>
                <div className="admin-list__right">
                  <span className={`order-status-pill order-status-pill--${o.order_status.toLowerCase()}`}>
                    {o.order_status}
                  </span>
                  <span className="admin-list__price">{formatPrice(Number(o.total_amount))}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="empty-state">
          <p>No orders yet. Place an order from the customer site to see it here.</p>
        </div>
      )}

      <Link to="/admin/orders" className="admin-section__link">
        View all orders <ArrowRight size={16} />
      </Link>
    </div>
  )
}

import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Navigate } from 'react-router-dom'
import { LayoutDashboard, ShoppingBag, CreditCard, UtensilsCrossed, Settings, LogOut, ShieldAlert } from 'lucide-react'
import { useAuth } from '@/state/auth'
import PushSubscribeButton from './PushSubscribeButton'

const NAV = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/admin/payments', label: 'Payments', icon: CreditCard },
  { to: '/admin/products', label: 'Products', icon: UtensilsCrossed },
  { to: '/admin/settings', label: 'Settings', icon: Settings }
]

export default function AdminShell() {
  const { admin, logout } = useAuth()
  const navigate = useNavigate()

  // Guard: unauthenticated users are sent to login.
  if (!admin) {
    return <Navigate to="/admin/login" replace />
  }

  const handleLogout = () => {
    logout()
    navigate('/admin/login', { replace: true })
  }

  return (
    <div className="admin-app">
      <aside className="admin-sidebar">
        <Link to="/admin" className="admin-sidebar__brand">
          <ShieldAlert size={20} />
          <span>Admin</span>
        </Link>
        <nav className="admin-sidebar__nav" aria-label="Admin">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `admin-sidebar__link ${isActive ? 'is-active' : ''}`}>
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="admin-sidebar__footer">
          <p className="admin-sidebar__user">{admin.full_name || admin.username}</p>
          <p className="admin-sidebar__role">{admin.role}</p>
          <PushSubscribeButton variant="sidebar" />
          <button type="button" className="admin-sidebar__logout" onClick={handleLogout}>
            <LogOut size={16} /> Log out
          </button>
        </div>
      </aside>

      <div className="admin-content">
        <header className="admin-topbar">
          <Link to="/" className="admin-topbar__link">← View customer site</Link>
          <span className="admin-topbar__name">{admin.full_name || admin.username}</span>
        </header>
        <main className="admin-main">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

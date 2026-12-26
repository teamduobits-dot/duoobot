import { Link, useLocation } from 'react-router-dom'
import { Home, UtensilsCrossed, ShoppingCart, Package } from 'lucide-react'
import { useCart } from '@/state/cart'

const TABS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/menu', label: 'Menu', icon: UtensilsCrossed },
  { to: '/cart', label: 'Cart', icon: ShoppingCart },
  { to: '/track', label: 'Track', icon: Package },
]

export default function BottomNav() {
  const { pathname } = useLocation()
  const { itemCount } = useCart()

  return (
    <nav className="bottom-nav" aria-label="Primary">
      <ul className="bottom-nav__list">
        {TABS.map(({ to, label, icon: Icon, end }) => {
          const active = end ? pathname === '/' : pathname.startsWith(to)
          return (
            <li key={to}>
              <Link to={to} className={`bottom-nav__tab ${active ? 'is-active' : ''}`}>
                <Icon size={22} strokeWidth={active ? 2.4 : 1.9} />
                <span>{label}</span>
                {label === 'Cart' && itemCount > 0 && (
                  <span className="bottom-nav__badge" aria-label={`${itemCount} items`}>
                    {itemCount}
                  </span>
                )}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

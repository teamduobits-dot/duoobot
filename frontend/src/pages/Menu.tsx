import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { getMenu, type MenuCategory } from '@/api/endpoints'
import { SkeletonMenuTabs, SkeletonProductGrid } from '@/components/Skeleton'
import FoodImage from '@/components/FoodImage'
import { formatPrice, normalizePrice } from '@/lib/format'

export default function Menu() {
  const [menu, setMenu] = useState<MenuCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeSlug, setActiveSlug] = useState<string | null>(null)
  const location = useLocation()

  useEffect(() => {
    let active = true
    setLoading(true)
    getMenu(true)
      .then((data) => {
        if (!active) return
        setMenu(data)
        setError(null)
        // Honor #slug hash so category cards from the home page deep-link here.
        const hash = location.hash.replace('#', '')
        const match = data.find((c) => c.slug === hash)
        setActiveSlug(match ? match.slug : (data[0]?.slug ?? null))
      })
      .catch((e: Error) => active && setError(e.message))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.hash])

  const active = useMemo(
    () => menu.find((c) => c.slug === activeSlug) ?? menu[0] ?? null,
    [menu, activeSlug]
  )

  if (loading) {
    return (
      <div className="page">
        <div className="page__header" aria-hidden="true">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="skeleton skeleton--title" />
            <div className="skeleton skeleton--line" style={{ width: 260, height: 12 }} />
          </div>
        </div>
        <SkeletonMenuTabs count={3} />
        <SkeletonProductGrid count={6} />
      </div>
    )
  }

  return (
    <div className="page">
      <header className="page__header">
        <div>
          <h1 className="page__title">Menu</h1>
          <p className="page__sub">Browse categories and tap a dish to customise it.</p>
        </div>
      </header>

      {error && <p className="status-bar__error">{error}</p>}

      {menu.length > 0 && (
        <nav className="menu-tabs" aria-label="Categories">
          {menu.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`menu-tabs__tab ${c.slug === active?.slug ? 'is-active' : ''}`}
              onClick={() => setActiveSlug(c.slug)}
            >
              {c.name}
              <span className="menu-tabs__count">{c.products.length}</span>
            </button>
          ))}
        </nav>
      )}

      {active && (
        <section className="food-grid" aria-label={active.name}>
          {active.products.map((p) => (
            <Link to={`/product/${p.id}`} className="food-card" key={p.id}>
              <FoodImage src={p.image_url} alt={p.name} className="food-card__img">
                {p.is_bestseller && <span className="food-card__badge">Bestseller</span>}
              </FoodImage>
              <div className="food-card__body">
                {p.is_vegetarian && <span className="food-card__veg">Veg</span>}
                <h3 className="food-card__name">{p.name}</h3>
                <p className="food-card__desc">{p.description}</p>
                <div className="food-card__footer">
                  <span className="food-card__price">
                    {p.min_variant_price !== null
                      ? `from ${formatPrice(normalizePrice(p.min_variant_price))}`
                      : formatPrice(normalizePrice(p.base_price))}
                  </span>
                  <span className="food-card__cta">
                    View <ArrowRight size={14} />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </section>
      )}

      {!active && !loading && !error && (
        <div className="empty-state">
          <h2>Menu is empty</h2>
          <p>No categories or products available yet. Check back soon.</p>
        </div>
      )}
    </div>
  )
}

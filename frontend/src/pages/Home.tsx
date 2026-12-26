import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import {
  MapPin, Search, Mic, ChevronDown, SlidersHorizontal,
  Store, UtensilsCrossed
} from 'lucide-react'
import { getMenu, type MenuCategory, type ProductSummary } from '@/api/endpoints'
import { formatPrice, normalizePrice } from '@/lib/format'
import FoodImage from '@/components/FoodImage'
import { SkeletonCategoryRow, SkeletonDealGrid } from '@/components/Skeleton'

function productPrice(p: ProductSummary): number {
  return normalizePrice(p.min_variant_price ?? p.base_price)
}

export default function Home() {
  const [menu, setMenu] = useState<MenuCategory[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const [search, setSearch] = useState('')
  const [vegOnly, setVegOnly] = useState(false)
  const [under250, setUnder250] = useState(false)
  const [filtersOpen, setFiltersOpen] = useState(false)

  useEffect(() => {
    let active = true
    getMenu(true)
      .catch(() => [] as MenuCategory[])
      .then((m) => {
        if (!active) return
        setMenu(m)
        if (m.length === 0) setError('Could not load menu data')
      })
      .finally(() => active && setLoading(false))
    return () => { active = false }
  }, [])

  const allProducts = useMemo(() => menu.flatMap((c) => c.products), [menu])

  const filters = useMemo(() => ({ search, vegOnly, under250 }), [search, vegOnly, under250])

  const filtered = useMemo(() => {
    const needle = filters.search.trim().toLowerCase()
    return allProducts.filter((p) => {
      if (filters.vegOnly && p.is_vegetarian !== true) return false
      if (filters.under250 && productPrice(p) >= 250) return false
      if (needle && !(p.name.toLowerCase().includes(needle) || p.description.toLowerCase().includes(needle))) return false
      return true
    })
  }, [allProducts, filters])

  // Bestsellers first, then the rest (deterministic).
  const recommended = useMemo(() => {
    return [...filtered].sort((a, b) => {
      if (a.is_bestseller !== b.is_bestseller) return a.is_bestseller ? -1 : 1
      return 0
    })
  }, [filtered])

  const activeFilters = [vegOnly, under250].filter(Boolean).length + (search.trim() ? 1 : 0)
  const clearFilters = () => {
    setSearch('')
    setVegOnly(false)
    setUnder250(false)
  }

  return (
    <div className="home-app">
      {/* ---- Top header on sky-blue ---- */}
      <header className="home-app__top">
        <div className="home-app__topbar">
          <div className="home-app__loc">
            <button type="button" className="home-app__loc-row" aria-label="Delivery location">
              <MapPin size={16} strokeWidth={2.4} />
              <span>Home</span>
              <ChevronDown size={14} strokeWidth={2.4} />
            </button>
          </div>
          <Link to="/" className="home-app__brand" aria-label="Mahalaxmi Multi Cuisine home">
            <span className="home-app__logo"><Store size={20} /></span>
            <span className="home-app__name">Mahalaxmi</span>
            <span className="home-app__avatar" aria-hidden="true">M</span>
          </Link>
        </div>

        <div className="home-app__search-row">
          <label className="home-app__search">
            <Search size={19} strokeWidth={2.2} aria-hidden="true" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search your favourite food…"
              aria-label="Search dishes"
            />
            <Mic size={17} strokeWidth={2.2} aria-hidden="true" />
          </label>
          <button
            type="button"
            className={`home-app__veg-toggle ${vegOnly ? 'is-on' : ''}`}
            role="switch"
            aria-checked={vegOnly}
            onClick={() => setVegOnly((v) => !v)}
            title="Vegetarian only"
          >
            <span className="home-app__veg-label">VEG</span>
            <span className="home-app__switch">
              <span className="home-app__switch-knob" />
            </span>
          </button>
        </div>

      </header>

      {/* ---- Categories ---- */}
      {loading ? (
        <SkeletonCategoryRow count={4} />
      ) : (
        <section className="cat-row" aria-label="Categories">
          <Link to="/menu" className="cat-chip cat-chip--all">
            <span className="cat-chip__img cat-chip__img--all"><UtensilsCrossed size={22} strokeWidth={1.9} /></span>
            <span>All</span>
          </Link>
          {menu.map((c) => (
            <Link
              key={c.id}
              to={`/menu#${c.slug}`}
              className="cat-chip"
            >
              <FoodImage src={c.image_url} alt="" className="cat-chip__img" />
              <span>{c.name}</span>
            </Link>
          ))}
        </section>
      )}

      {/* ---- Filters ---- */}
      <div className="filter-row">
        <button
          type="button"
          className={`filter-chip filter-chip--filters ${filtersOpen ? 'is-active' : ''}`}
          aria-expanded={filtersOpen}
          onClick={() => setFiltersOpen((o) => !o)}
        >
          <SlidersHorizontal size={15} />
          Filters
          <ChevronDown size={14} strokeWidth={2.4} className={`filter-chip__chevron ${filtersOpen ? 'is-open' : ''}`} />
        </button>
        <button
          type="button"
          className={`filter-chip ${under250 ? 'is-active' : ''}`}
          onClick={() => setUnder250((v) => !v)}
        >
          Under ₹250
        </button>
        {activeFilters > 0 && (
          <button type="button" className="filter-chip filter-chip--clear" onClick={clearFilters}>
            Clear ({activeFilters})
          </button>
        )}

        {filtersOpen && (
          <div className="filter-panel" role="dialog" aria-label="More filters">
            <label className="filter-panel__row">
              <input
                type="checkbox"
                checked={vegOnly}
                onChange={() => setVegOnly((v) => !v)}
              />
              <span className="filter-panel__veg-dot" aria-hidden="true" />
              <span>Vegetarian only</span>
            </label>
            <label className="filter-panel__row">
              <input
                type="checkbox"
                checked={under250}
                onChange={() => setUnder250((v) => !v)}
              />
              <span>Under ₹250</span>
            </label>
            <button type="button" className="filter-panel__clear" onClick={clearFilters}>
              Reset all
            </button>
          </div>
        )}
      </div>

      {/* ---- Recommended ---- */}
      <section className="rec-section" aria-label="Recommended dishes">
        <h2 className="rec-section__title">
          {loading || recommended.length > 0 ? 'Recommended' : 'No dishes match'}
          {activeFilters > 0 && <span className="rec-section__count">· {recommended.length}</span>}
        </h2>

        {error && !loading && <p className="status-bar__error">{error}</p>}

        {loading ? (
          <SkeletonDealGrid count={6} />
        ) : (
          <div className="deal-grid">
            {recommended.map((p, i) => (
              <Link
                to={`/product/${p.id}`}
                className="deal-card"
                key={p.id}
                style={{ '--i': i } as CSSProperties}
              >
                <FoodImage src={p.image_url} alt={p.name} className="deal-card__img">
                  {p.is_bestseller && <span className="deal-card__badge">Bestseller</span>}
                </FoodImage>
                <div className="deal-card__body">
                  <div className="deal-card__meta">
                    {p.is_vegetarian ? (
                      <span className="deal-card__veg">Veg</span>
                    ) : (
                      <span className="deal-card__nonveg">Non-veg</span>
                    )}
                    <span className="deal-card__price">{formatPrice(productPrice(p))}</span>
                  </div>
                  <h3 className="deal-card__name">{p.name}</h3>
                  <p className="deal-card__desc">{p.description}</p>
                </div>
              </Link>
            ))}
          </div>
        )}

        {!loading && recommended.length === 0 && (
          <div className="empty-state empty-state--sm">
            <h3>Nothing matches your filters</h3>
            <p>Try clearing the filters or browse the full menu.</p>
            <button type="button" className="btn btn--primary" onClick={clearFilters}>
              Clear filters
            </button>
          </div>
        )}
      </section>
    </div>
  )
}

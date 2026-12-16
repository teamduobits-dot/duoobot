import type { CSSProperties } from 'react'

/** Base shimmer block. Pass className for the modifier (e.g. "skeleton--pill"). */
export function Skeleton({
  className = '',
  style,
  ariaLabel = 'Loading'
}: {
  className?: string
  style?: CSSProperties
  ariaLabel?: string
}) {
  return (
    <div
      className={`skeleton ${className}`.trim()}
      style={style}
      role="status"
      aria-label={ariaLabel}
    />
  )
}

/** Full-width text line. */
export function SkeletonLine({ className = '', style }: { className?: string; style?: CSSProperties }) {
  return <Skeleton className={`skeleton--line ${className}`.trim()} style={style} ariaLabel="Loading" />
}

/* ------------------------------------------------------------------ */
/* Landing page                                                        */
/* ------------------------------------------------------------------ */

export function SkeletonCategoryRow({ count = 4 }: { count?: number }) {
  return (
    <div className="sk-cat-row" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="sk-cat-chip">
          <Skeleton className="sk-cat-chip__img" />
          <Skeleton className="sk-cat-chip__label" />
        </div>
      ))}
    </div>
  )
}

export function SkeletonDealCard() {
  return (
    <div className="sk-deal-card" aria-hidden="true">
      <Skeleton className="sk-deal-card__img" ariaLabel="Loading" />
      <div className="sk-deal-card__body">
        <div className="sk-deal-card__meta">
          <Skeleton className="sk-deal-card__line" style={{ width: 54, height: 20, borderRadius: 6 }} />
          <Skeleton className="sk-deal-card__line" style={{ width: 70 }} />
        </div>
        <Skeleton className="sk-deal-card__line" style={{ width: '72%', height: 15 }} />
        <Skeleton className="sk-deal-card__line" style={{ width: '92%', height: 11 }} />
        <Skeleton className="sk-deal-card__line" style={{ width: '58%', height: 11 }} />
      </div>
    </div>
  )
}

export function SkeletonDealGrid({ count = 6 }: { count?: number }) {
  return (
    <div className="sk-home-grid" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonDealCard key={i} />
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Menu                                                                */
/* ------------------------------------------------------------------ */

export function SkeletonMenuTabs({ count = 3 }: { count?: number }) {
  const widths = [120, 96, 112, 100, 110]
  return (
    <nav className="sk-tabs" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} className="skeleton--pill" style={{ width: widths[i % widths.length] }} />
      ))}
    </nav>
  )
}

export function SkeletonFoodCard() {
  return (
    <div className="food-card" aria-hidden="true">
      <Skeleton className="food-card__img sk-deal-card__img" ariaLabel="Loading" />
      <div className="food-card__body">
        <Skeleton className="sk-deal-card__line" style={{ width: 54, height: 18, borderRadius: 6 }} />
        <Skeleton className="sk-deal-card__line" style={{ width: '68%', height: 16 }} />
        <Skeleton className="sk-deal-card__line" style={{ width: '92%', height: 11 }} />
        <div className="food-card__footer">
          <Skeleton className="sk-deal-card__line" style={{ width: 90, height: 15 }} />
        </div>
      </div>
    </div>
  )
}

export function SkeletonProductGrid({ count = 6 }: { count?: number }) {
  return (
    <div className="food-grid" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonFoodCard key={i} />
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Product detail                                                      */
/* ------------------------------------------------------------------ */

export function SkeletonProductDetail() {
  return (
    <div className="sk-product-detail" aria-hidden="true">
      <Skeleton className="sk-product-media" ariaLabel="Loading" />
      <div className="sk-product-body">
        <Skeleton className="skeleton--title" style={{ width: '55%' }} />
        <SkeletonLine className="sk-deal-card__line" style={{ width: '95%', height: 13 }} />
        <SkeletonLine className="sk-deal-card__line" style={{ width: '70%', height: 13 }} />
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="skeleton--pill" style={{ width: 110 }} />
          ))}
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 8 }}>
          <Skeleton className="skeleton--pill" style={{ width: 64, height: 38 }} />
          <Skeleton className="skeleton--pill" style={{ flex: 1, height: 40 }} />
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Track order                                                         */
/* ------------------------------------------------------------------ */

export function SkeletonOrderDetail() {
  return (
    <div className="sk-order-body" aria-hidden="true">
      <div className="sk-timeline">
        {[1, 2, 3].map((i) => (
          <div key={i} className="sk-timeline__row">
            <Skeleton className="sk-timeline__dot" />
            <Skeleton className="sk-timeline__line" style={{ width: `${68 - i * 12}%` }} />
          </div>
        ))}
      </div>
      <div className="sk-meta-rows">
        {[1, 2, 3].map((i) => (
          <div key={i} className="sk-meta-row">
            <Skeleton className="sk-deal-card__line" style={{ width: 68 }} />
            <Skeleton className="sk-deal-card__line" style={{ width: 96 }} />
          </div>
        ))}
      </div>
      <Skeleton className="skeleton--pill" style={{ width: 130, height: 38 }} />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Admin                                                              */
/* ------------------------------------------------------------------ */

export function SkeletonKpiGrid() {
  return (
    <div className="sk-kpi-grid" aria-hidden="true">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="sk-kpi">
          <Skeleton className="sk-deal-card__line" style={{ width: 22, height: 22 }} />
          <Skeleton className="sk-deal-card__line" style={{ width: 70, height: 10 }} />
          <Skeleton className="sk-deal-card__line" style={{ width: 96, height: 20 }} />
        </div>
      ))}
    </div>
  )
}

export function SkeletonAdminRows({ count = 6 }: { count?: number }) {
  return (
    <ul className="admin-list" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <li key={i} className="admin-list__row">
          <div className="sk-admin-row" />
        </li>
      ))}
    </ul>
  )
}

export function SkeletonSettingsForm() {
  return (
    <div className="sk-settings-form" aria-hidden="true">
      <div className="sk-settings-card">
        <SkeletonLine style={{ width: '40%', height: 14 }} />
        <Skeleton className="sk-settings-card__field" style={{ height: 46, borderRadius: 11 }} />
        <Skeleton className="sk-settings-card__field" style={{ height: 46, borderRadius: 11 }} />
        <Skeleton className="sk-settings-card__field" style={{ height: 46, borderRadius: 11 }} />
      </div>
      <div className="sk-settings-card">
        <SkeletonLine style={{ width: '34%', height: 14 }} />
        <Skeleton className="sk-settings-card__field" style={{ height: 46, borderRadius: 11 }} />
        <Skeleton className="sk-settings-card__field" style={{ height: 46, borderRadius: 11 }} />
      </div>
      <Skeleton className="skeleton--pill" style={{ width: 150, height: 42, alignSelf: 'flex-start' }} />
    </div>
  )
}

/** Wrapper for a page title + subtitle while the data loads. */
export function SkeletonPageHeader() {
  return (
    <div className="page__header" aria-hidden="true">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <Skeleton className="skeleton--title" />
        <Skeleton className="sk-deal-card__line" style={{ width: 240, height: 12 }} />
      </div>
    </div>
  )
}

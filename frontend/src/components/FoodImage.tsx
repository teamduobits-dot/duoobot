import { useState, type ReactNode } from 'react'
import { UtensilsCrossed } from 'lucide-react'

interface FoodImageProps {
  src: string
  alt: string
  className?: string
  eager?: boolean
  children?: ReactNode
}

/**
 * Renders a product/category image with a graceful fallback.
 *
 * - Missing / empty src → the gradient placeholder + icon (never a broken image).
 * - Broken src (network error) → same placeholder.
 * - Children are overlaid on top of the image (badges, etc.).
 */
export default function FoodImage({ src, alt, className = '', eager = false, children }: FoodImageProps) {
  const [failed, setFailed] = useState(false)

  const showImage = Boolean(src) && !failed

  return (
    <div className={`food-img ${className}`}>
      {showImage ? (
        <img
          src={src}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          onError={() => setFailed(true)}
        />
      ) : (
        <span className="food-img__fallback" aria-hidden="true">
          <UtensilsCrossed size={28} strokeWidth={1.6} />
        </span>
      )}
      {children}
    </div>
  )
}

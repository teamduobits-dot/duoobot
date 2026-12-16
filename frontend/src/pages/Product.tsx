import { useEffect, useMemo, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ArrowLeft, Check, ShoppingCart, Minus, Plus } from 'lucide-react'
import { getProduct, type ProductDetail, type ProductVariant, type ProductAddon } from '@/api/endpoints'
import FoodImage from '@/components/FoodImage'
import { useCart } from '@/state/cart'
import { formatPrice, normalizePrice } from '@/lib/format'
import { SkeletonProductDetail } from '@/components/Skeleton'

export default function Product() {
  const { id } = useParams<{ id: string }>()
  const { addItem } = useCart()

  const [product, setProduct] = useState<ProductDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [variantId, setVariantId] = useState<string | null>(null)
  const [addonIds, setAddonIds] = useState<string[]>([])
  const [quantity, setQuantity] = useState(1)
  const [justAdded, setJustAdded] = useState(false)

  useEffect(() => {
    if (!id) return
    let active = true
    setLoading(true)
    getProduct(id)
      .then((p) => {
        if (!active) return
        setProduct(p)
        // Default variant: leave null (base) unless the product has a single available variant
        const avail = p.variants.filter((v) => v.is_available)
        if (avail.length === 1) setVariantId(avail[0].id)
        // Default add-ons: any required ones
        setAddonIds(p.addons.filter((a) => a.is_required && a.is_available).map((a) => a.id))
        setError(null)
      })
      .catch((e: Error) => active && setError(e.message))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [id])

  const selectedVariant = useMemo<ProductVariant | null>(
    () => (product?.variants.find((v) => v.id === variantId) ?? null),
    [product, variantId]
  )

  const unitPrice = useMemo(() => {
    if (!product) return 0
    const base = selectedVariant ? normalizePrice(selectedVariant.price) : normalizePrice(product.base_price)
    const addons = product.addons
      .filter((a) => addonIds.includes(a.id))
      .reduce((sum, a) => sum + normalizePrice(a.additional_price), 0)
    return base + addons
  }, [product, selectedVariant, addonIds])

  const toggleAddon = (addon: ProductAddon) => {
    if (!addon.is_available) return
    // Enforce required add-ons
    if (addon.is_required) {
      // keep required always selected
      if (!addonIds.includes(addon.id)) setAddonIds((prev) => [...prev, addon.id])
      return
    }
    setAddonIds((prev) =>
      prev.includes(addon.id) ? prev.filter((x) => x !== addon.id) : [...prev, addon.id]
    )
  }

  const handleAdd = () => {
    if (!product) return
    // Validate required addons
    const requiredIds = product.addons.filter((a) => a.is_required && a.is_available).map((a) => a.id)
    const missing = requiredIds.filter((r) => !addonIds.includes(r))
    if (missing.length > 0) {
      setError(`Required add-on missing: ${missing.length}`)
      return
    }
    addItem(product, selectedVariant, addonIds, quantity)
    setJustAdded(true)
    setTimeout(() => setJustAdded(false), 1500)
  }

  if (loading) {
    return (
      <div className="page">
        <SkeletonProductDetail />
      </div>
    )
  }

  if (error && !product) {
    return (
      <div className="page">
        <Link to="/menu" className="btn btn--ghost btn--outline"><ArrowLeft size={16} /> Back to menu</Link>
        <div className="empty-state">
          <h2>Could not load dish</h2>
          <p>{error}</p>
        </div>
      </div>
    )
  }

  if (!product) return null

  return (
    <div className="page">
      <Link to="/menu" className="back-link"><ArrowLeft size={18} /> Back to menu</Link>

      <div className="product">
        <FoodImage src={product.image_url} alt={product.name} eager className="product__media">
          {product.is_bestseller && <span className="product__badge">Bestseller</span>}
          {product.is_vegetarian && <span className="product__veg">Veg</span>}
        </FoodImage>

        <div className="product__body">
          <h1 className="product__name">{product.name}</h1>
          <p className="product__desc">{product.description}</p>

          {!product.is_available && (
            <p className="status-bar__error">This dish is currently unavailable.</p>
          )}

          {product.variants.length > 0 && (
            <fieldset className="product__group">
              <legend>Size</legend>
              <div className="product__options">
                <button
                  type="button"
                  className={`option-btn ${variantId === null ? 'is-active' : ''}`}
                  onClick={() => setVariantId(null)}
                >
                  <span>{'Base'}</span>
                  <span className="option-btn__price">{formatPrice(normalizePrice(product.base_price))}</span>
                </button>
                {product.variants.filter((v) => v.is_available).map((v) => (
                  <button
                    type="button"
                    key={v.id}
                    className={`option-btn ${variantId === v.id ? 'is-active' : ''}`}
                    onClick={() => setVariantId(v.id)}
                  >
                    <span>{v.name}</span>
                    <span className="option-btn__price">{formatPrice(normalizePrice(v.price))}</span>
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          {product.addons.length > 0 && (
            <fieldset className="product__group">
              <legend>Add-ons</legend>
              <div className="product__addons">
                {product.addons.filter((a) => a.is_available).map((a) => {
                  const required = a.is_required
                  const checked = addonIds.includes(a.id)
                  return (
                    <label key={a.id} className={`addon-row ${checked ? 'is-checked' : ''} ${required ? 'is-required' : ''}`}>
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={required}
                        onChange={() => toggleAddon(a)}
                      />
                      <span className="addon-row__name">
                        {a.name}
                        {required && <span className="addon-row__tag">Required</span>}
                      </span>
                      <span className="addon-row__price">+{formatPrice(normalizePrice(a.additional_price))}</span>
                    </label>
                  )
                })}
              </div>
            </fieldset>
          )}

          <div className="product__qty">
            <button type="button" onClick={() => setQuantity((q) => Math.max(1, q - 1))} disabled={quantity <= 1} aria-label="Decrease">
              <Minus size={16} />
            </button>
            <span className="product__qty-value">{quantity}</span>
            <button type="button" onClick={() => setQuantity((q) => Math.min(20, q + 1))} aria-label="Increase">
              <Plus size={16} />
            </button>
          </div>

          <div className="product__footer">
            <div className="product__total">
              <span className="product__total-label">Total</span>
              <span className="product__total-value">{formatPrice(unitPrice * quantity)}</span>
            </div>
            <button
              type="button"
              className="btn btn--primary product__add"
              disabled={!product.is_available}
              onClick={handleAdd}
            >
              {justAdded ? (
                <><Check size={18} /> Added</>
              ) : (
                <><ShoppingCart size={18} /> Add to cart</>
              )}
            </button>
          </div>

          {error && <p className="status-bar__error">{error}</p>}
        </div>
      </div>
    </div>
  )
}

import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Plus, Minus, Trash2, ShoppingBag } from 'lucide-react'
import { useCart, cartUnitPrice } from '@/state/cart'
import { formatPrice } from '@/lib/format'

export default function Cart() {
  const { items, subtotal, updateQuantity, removeItem, clear } = useCart()
  const navigate = useNavigate()

  if (items.length === 0) {
    return (
      <div className="page">
        <header className="page__header">
          <h1 className="page__title">Your cart</h1>
        </header>
        <div className="empty-state">
          <ShoppingBag size={44} />
          <h2>Your cart is empty</h2>
          <p>Browse the menu and add dishes to get started.</p>
          <Link to="/menu" className="btn btn--primary">Browse menu</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="page">
      <header className="page__header">
        <h1 className="page__title">Your cart</h1>
        <button type="button" className="link-btn" onClick={() => { clear() }}>Clear all</button>
      </header>

      <ul className="cart-list">
        {items.map((item) => {
          const addonIds = item.addons.map((a) => a.id)
          const uid = `${item.productId}|${item.variantId ?? 'base'}|${addonIds.sort().join(',')}`
          return (
            <li className="cart-item" key={uid}>
              <div className="cart-item__img" aria-hidden="true" />
              <div className="cart-item__body">
                <div className="cart-item__top">
                  <div>
                    <h3 className="cart-item__name">{item.productName}</h3>
                    {item.variantName && (
                      <p className="cart-item__variant">{item.variantName}</p>
                    )}
                    {item.addons.length > 0 && (
                      <p className="cart-item__addons">
                        + {item.addons.map((a) => a.name).join(', ')}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label="Remove item"
                    onClick={() => removeItem(item.productId, item.variantId, addonIds)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
                <div className="cart-item__controls">
                  <div className="qty">
                    <button type="button" aria-label="Decrease" onClick={() => updateQuantity(item.productId, item.variantId, addonIds, item.quantity - 1)}>
                      <Minus size={14} />
                    </button>
                    <span>{item.quantity}</span>
                    <button type="button" aria-label="Increase" onClick={() => updateQuantity(item.productId, item.variantId, addonIds, Math.min(20, item.quantity + 1))}>
                      <Plus size={14} />
                    </button>
                  </div>
                  <span className="cart-item__price">
                    {formatPrice(cartUnitPrice(item) * item.quantity)}
                  </span>
                </div>
              </div>
            </li>
          )
        })}
      </ul>

      <div className="cart-summary">
        <div className="cart-summary__row">
          <span>Subtotal</span>
          <span>{formatPrice(subtotal)}</span>
        </div>
        <div className="cart-summary__note">
          Delivery fee and discounts are calculated at checkout.
        </div>
        <button type="button" className="btn btn--primary cart-summary__checkout" onClick={() => navigate('/checkout')}>
          Proceed to checkout
        </button>
        <Link to="/menu" className="back-link"><ArrowLeft size={16} /> Add more items</Link>
      </div>
    </div>
  )
}

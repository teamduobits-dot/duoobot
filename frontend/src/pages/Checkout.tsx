import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, MapPin, User, FileText, CreditCard, CheckCircle2, Loader2 } from 'lucide-react'
import { placeOrder, type OrderCreated } from '@/api/endpoints'
import { useCart } from '@/state/cart'
import { formatPrice, idempotencyKey } from '@/lib/format'
import { saveTrackedOrder } from '@/lib/orders'
import UpiConfirmation from '@/components/UpiConfirmation'

export default function Checkout() {
  const { items, subtotal, clear } = useCart()
  const navigate = useNavigate()

  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [deliveryAddress, setDeliveryAddress] = useState('')
  const [locality, setLocality] = useState('')
  const [landmark, setLandmark] = useState('')
  const [instructions, setInstructions] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'UPI'>('COD')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [placed, setPlaced] = useState<OrderCreated | null>(null)
  const [lat, setLat] = useState<number | null>(null)
  const [lng, setLng] = useState<number | null>(null)
  const [locating, setLocating] = useState(false)
  const [locationError, setLocationError] = useState<string | null>(null)

  const idemKey = useMemo(() => idempotencyKey(), [])

  const handleUseLocation = () => {
    setLocationError(null)
    if (!('geolocation' in navigator)) {
      setLocationError('Your browser does not support location.')
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude)
        setLng(pos.coords.longitude)
        setLocating(false)
      },
      () => {
        setLocationError('Could not access your location — the order will be placed without a radius check.')
        setLocating(false)
      },
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }

  const validate = (): boolean => {
    const errs: Record<string, string> = {}
    if (customerName.trim().length < 2) errs.customer_name = 'Please enter your full name'
    if (customerPhone.trim().length < 10) errs.customer_phone = 'Enter a valid phone number'
    if (deliveryAddress.trim().length < 5) errs.delivery_address = 'Enter a complete delivery address'
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)
    if (!validate()) return
    if (items.length === 0) {
      setFormError('Your cart is empty. Add items before checkout.')
      return
    }

    setSubmitting(true)
    try {
      const order = await placeOrder({
        idempotency_key: idemKey,
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
        delivery_address: deliveryAddress.trim(),
        locality: locality.trim(),
        landmark: landmark.trim(),
        latitude: lat,
        longitude: lng,
        payment_method: paymentMethod,
        customer_instructions: instructions.trim(),
        coupon_code: '',
        items: items.map((i) => ({
          product_id: i.productId,
          variant_id: i.variantId,
          quantity: i.quantity,
          addon_ids: i.addons.map((a) => a.id)
        }))
      })

      saveTrackedOrder({
        orderNumber: order.order_number,
        accessToken: order.access_token,
        createdAt: order.created_at,
        totalAmount: order.total_amount,
        paymentMethod: order.payment_method
      })
      clear()
      setPlaced(order)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Could not place the order. Please try again.'
      setFormError(message)
    } finally {
      setSubmitting(false)
    }
  }

  // ---- Confirmation screen ----
  if (placed) {
    if (placed.payment_method === 'UPI') {
      return <UpiConfirmation order={placed} />
    }
    return (
      <div className="page">
        <div className="confirmation">
          <CheckCircle2 size={56} />
          <h1>Order placed!</h1>
          <p className="confirmation__order">Order number: <strong>{placed.order_number}</strong></p>
          <p className="confirmation__note">
            Payment method: <strong>Cash on Delivery (COD)</strong>. Pay when your order arrives.
          </p>
          <div className="confirmation__total">
            <span>Total</span>
            <strong>{formatPrice(Number(placed.total_amount))}</strong>
          </div>
          <div className="confirmation__actions">
            <button type="button" className="btn btn--primary" onClick={() => navigate(`/track/${placed.order_number}`)}>
              Track this order
            </button>
            <button type="button" className="btn btn--ghost btn--outline" onClick={() => navigate('/menu')}>
              Back to menu
            </button>
          </div>
          <p className="confirmation__hint">
            Keep this screen open for the order number. Save your order number — it is required to track.
          </p>
        </div>
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="page">
        <header className="page__header"><h1 className="page__title">Checkout</h1></header>
        <div className="empty-state">
          <h2>No items to check out</h2>
          <p>Add items to your cart first.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="page">
      <header className="page__header">
        <h1 className="page__title">Checkout</h1>
        <button type="button" className="back-link" onClick={() => navigate('/cart')}>
          <ArrowLeft size={16} /> Back to cart
        </button>
      </header>

      <form onSubmit={handleSubmit} noValidate className="checkout">
        <section className="checkout__section">
          <h2 className="checkout__heading"><User size={18} /> Customer details</h2>
          <label className="field">
            <span>Full name</span>
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="e.g. Priya Sharma"
              aria-invalid={Boolean(errors.customer_name)}
            />
            {errors.customer_name && <span className="field__error">{errors.customer_name}</span>}
          </label>
          <label className="field">
            <span>Phone number</span>
            <input
              type="tel"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="+91 98765 43210"
              aria-invalid={Boolean(errors.customer_phone)}
            />
            {errors.customer_phone && <span className="field__error">{errors.customer_phone}</span>}
          </label>
        </section>

        <section className="checkout__section">
          <h2 className="checkout__heading"><MapPin size={18} /> Delivery address</h2>
          <div className="checkout__location-row">
            <button
              type="button"
              className="btn btn--ghost btn--outline"
              onClick={handleUseLocation}
              disabled={locating}
            >
              <MapPin size={16} /> {locating ? 'Locating…' : lat ? 'Location set ✓' : 'Use my location'}
            </button>
            {lat !== null && <span className="checkout__location-note">{lat.toFixed(4)}, {lng ? lng.toFixed(4) : ''}</span>}
          </div>
          {locationError && <p className="status-bar__error">{locationError}</p>}
          <label className="field">
            <span>Address</span>
            <input
              type="text"
              value={deliveryAddress}
              onChange={(e) => setDeliveryAddress(e.target.value)}
              placeholder="Street, building, flat number"
              aria-invalid={Boolean(errors.delivery_address)}
            />
            {errors.delivery_address && <span className="field__error">{errors.delivery_address}</span>}
          </label>
          <div className="checkout__split">
            <label className="field">
              <span>Locality</span>
              <input type="text" value={locality} onChange={(e) => setLocality(e.target.value)} placeholder="e.g. Chikhali" />
            </label>
            <label className="field">
              <span>Landmark</span>
              <input type="text" value={landmark} onChange={(e) => setLandmark(e.target.value)} placeholder="Optional" />
            </label>
          </div>
        </section>

        <section className="checkout__section">
          <h2 className="checkout__heading"><FileText size={18} /> Instructions</h2>
          <label className="field">
            <span>Order instructions</span>
            <textarea
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="e.g. Leave at front desk"
              rows={2}
              maxLength={500}
            />
          </label>
        </section>

        <section className="checkout__section">
          <h2 className="checkout__heading"><CreditCard size={18} /> Payment method</h2>
          <div className="payment-options">
            <label className={`payment-option ${paymentMethod === 'COD' ? 'is-active' : ''}`}>
              <input type="radio" name="payment" value="COD" checked={paymentMethod === 'COD'} onChange={() => setPaymentMethod('COD')} />
              <span className="payment-option__icon">₹</span>
              <span className="payment-option__body">
                <strong>Cash on Delivery</strong>
                <small>Pay when your order arrives</small>
              </span>
            </label>
            <label className={`payment-option ${paymentMethod === 'UPI' ? 'is-active' : ''}`}>
              <input type="radio" name="payment" value="UPI" checked={paymentMethod === 'UPI'} onChange={() => setPaymentMethod('UPI')} />
              <span className="payment-option__icon">UPI</span>
              <span className="payment-option__body">
                <strong>UPI</strong>
                <small>Pay via UPI — <strong>verified manually</strong> after you submit</small>
              </span>
            </label>
          </div>
          {paymentMethod === 'UPI' && (
            <p className="payment-note">
              After submitting, the owner will verify your UPI payment manually before preparing your order.
            </p>
          )}
        </section>

        <div className="cart-summary">
          <div className="cart-summary__row"><span>Items subtotal</span><span>{formatPrice(subtotal)}</span></div>
          <div className="cart-summary__note">Final delivery charge &amp; coupons are applied by the backend.</div>

          {formError && <p className="form-error">{formError}</p>}

          <button type="submit" className="btn btn--primary checkout__submit" disabled={submitting}>
            {submitting ? (
              <><Loader2 size={18} className="spin" /> Placing order…</>
            ) : (
              <>Place order — {formatPrice(subtotal)}</>
            )}
          </button>
        </div>
      </form>
    </div>
  )
}

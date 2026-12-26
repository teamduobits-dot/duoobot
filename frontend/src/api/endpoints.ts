import { api } from './client'

// ===================== Public types =====================

export interface RestaurantStatus {
  name: string
  is_open: boolean
  location: string
  delivery: {
    available: boolean
    radius_km: number
    base_fee: number
    free_delivery_threshold: number | null
    min_order_value: number
  }
  payment_methods: string[]
  upi_id: string
  contact: { phone: string; email: string }
  currency: string
}

export interface ProductVariant {
  id: string
  name: string
  price: string
  is_available: boolean
}

export interface ProductAddon {
  id: string
  name: string
  additional_price: string
  is_available: boolean
  is_required: boolean
  max_select: number
}

export interface ProductSummary {
  id: string
  category_id: string
  name: string
  description: string
  image_url: string
  base_price: string
  is_available: boolean
  is_bestseller: boolean
  is_vegetarian: boolean | null
  display_order: number
  min_variant_price: string | null
}

export interface MenuCategory {
  id: string
  name: string
  slug: string
  description: string
  image_url: string
  display_order: number
  products: ProductSummary[]
}

export interface ProductDetail extends Omit<ProductSummary, 'min_variant_price'> {
  variants: ProductVariant[]
  addons: ProductAddon[]
}

export interface Category {
  id: string
  name: string
  slug: string
  description: string
  image_url: string
  display_order: number
  is_active: boolean
  product_count: number
}

// ===================== Public endpoints =====================

export async function getRestaurantStatus(): Promise<RestaurantStatus> {
  const { data } = await api.get<RestaurantStatus>('/restaurant/status')
  return data
}

export async function getHealth(): Promise<unknown> {
  const { data } = await api.get('/health')
  return data
}

export async function getMenu(onlyAvailable = true): Promise<MenuCategory[]> {
  const { data } = await api.get<MenuCategory[]>('/menu', {
    params: { only_available: onlyAvailable }
  })
  return data
}

export async function getCategories(): Promise<Category[]> {
  const { data } = await api.get<Category[]>('/categories')
  return data
}

export async function getProduct(id: string): Promise<ProductDetail> {
  const { data } = await api.get<ProductDetail>(`/products/${id}`)
  return data
}

// ===================== Orders =====================

export interface OrderItemInput {
  product_id: string
  variant_id: string | null
  quantity: number
  addon_ids: string[]
}

export interface OrderCreatePayload {
  idempotency_key: string
  customer_name: string
  customer_phone: string
  delivery_address: string
  locality: string
  landmark: string
  latitude: number | null
  longitude: number | null
  payment_method: 'COD' | 'UPI'
  customer_instructions: string
  coupon_code: string
  items: OrderItemInput[]
}

export interface OrderItemSnapshot {
  product_name_snapshot: string
  variant_name_snapshot: string
  quantity: number
  unit_price: string
  selected_addons_snapshot: { id: string; name: string; price: number }[]
  item_total: string
}

export interface OrderCreated {
  id: string
  order_number: string
  customer_name: string
  customer_phone: string
  delivery_address: string
  locality: string
  landmark: string
  subtotal: string
  delivery_charge: string
  discount: string
  total_amount: string
  payment_method: string
  payment_status: string
  order_status: string
  items: OrderItemSnapshot[]
  created_at: string
  access_token: string
}

export interface OrderTracked {
  order_number: string
  order_status: string
  payment_method: string
  payment_status: string
  items: OrderItemSnapshot[]
  subtotal: string
  delivery_charge: string
  discount: string
  total_amount: string
  created_at: string
}

export async function placeOrder(payload: OrderCreatePayload): Promise<OrderCreated> {
  const { data } = await api.post<OrderCreated>('/orders', payload)
  return data
}

export async function trackOrder(
  orderNumber: string,
  accessToken: string
): Promise<OrderTracked> {
  const { data } = await api.get<OrderTracked>(`/orders/${orderNumber}`, {
    params: { access_token: accessToken }
  })
  return data
}

export interface PaymentUtrSubmitted {
  order_number: string
  transaction_reference: string
  payment_status: string
  message: string
}

export async function submitPaymentUtr(
  orderNumber: string,
  accessToken: string,
  transactionReference: string
): Promise<PaymentUtrSubmitted> {
  const { data } = await api.post<PaymentUtrSubmitted>(
    `/orders/${orderNumber}/payments/submit`,
    { transaction_reference: transactionReference },
    { params: { access_token: accessToken } }
  )
  return data
}

// ===================== Push notifications =====================

export interface PushPublicKey {
  public_key: string
  configured: boolean
}

export async function getPushPublicKey(): Promise<PushPublicKey> {
  const { data } = await api.get<PushPublicKey>('/push/public-key')
  return data
}

export async function subscribePush(
  endpoint: string,
  p256dh: string,
  auth: string,
  userAgent: string
): Promise<{ status: string; id: string }> {
  const { data } = await api.post<{ status: string; id: string }>('/push/subscriptions', {
    endpoint,
    p256dh,
    auth,
    user_agent: userAgent
  })
  return data
}

export async function unsubscribePush(endpoint: string): Promise<void> {
  await api.delete('/push/subscriptions', { params: { endpoint } })
}

// ===================== Notification history =====================

export interface OrderNotification {
  id: string
  notification_type: string
  title: string
  message: string
  delivery_status: string
  created_at: string
}

export async function getOrderNotifications(
  orderNumber: string,
  accessToken: string
): Promise<OrderNotification[]> {
  const { data } = await api.get<OrderNotification[]>(`/orders/${orderNumber}/notifications`, {
    params: { access_token: accessToken }
  })
  return data
}

import { api } from './client'

// ===================== Admin types =====================

export interface AdminRead {
  id: string
  username: string
  full_name: string
  role: string
  is_active: boolean
}

export interface AdminLoginResponse {
  access_token: string
  token_type: string
  expires_in_minutes: number
  admin: AdminRead
}

export interface OrderSummary {
  id: string
  order_number: string
  customer_name: string
  customer_phone: string
  total_amount: string
  order_status: string
  payment_method: string
  payment_status: string
  created_at: string
}

export interface OrderDetail {
  id: string
  order_number: string
  customer_name: string
  customer_phone: string
  delivery_address: string
  locality: string
  landmark: string
  latitude: number | null
  longitude: number | null
  subtotal: string
  delivery_charge: string
  discount: string
  total_amount: string
  payment_method: string
  payment_status: string
  order_status: string
  customer_instructions: string
  items: {
    product_name_snapshot: string
    variant_name_snapshot: string
    quantity: number
    unit_price: string
    selected_addons_snapshot: { id: string; name: string; price: number }[]
    item_total: string
  }[]
  created_at: string
}

export interface OrderStats {
  total_orders: number
  pending_orders: number
  delivered_orders: number
  total_revenue: number
}

export interface AdminPayment {
  id: string
  order_id: string
  payment_method: string
  amount: string
  transaction_reference: string
  payment_status: string
  verified_by: string | null
  verified_at: string | null
}

export interface CategoryRead {
  id: string
  name: string
  slug: string
  description: string
  image_url: string
  display_order: number
  is_active: boolean
  product_count: number
}

export interface AdminProduct {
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
  variants: { id: string; name: string; price: string; is_available: boolean }[]
  addons: { id: string; name: string; additional_price: string; is_available: boolean; is_required: boolean; max_select: number }[]
}

export interface AdminRestaurantSettings {
  id: number
  name: string
  address: string
  latitude: number | null
  longitude: number | null
  is_open: boolean
  delivery_radius_km: string
  delivery_base_fee: string
  free_delivery_threshold: string | null
  min_order_value: string
  upi_id: string
  currency: string
  contact_phone: string
  contact_email: string
}

export interface AdminLoginRequest {
  username: string
  password: string
}

// ===================== Admin endpoints =====================

export async function adminLogin(payload: AdminLoginRequest): Promise<AdminLoginResponse> {
  const { data } = await api.post<AdminLoginResponse>('/auth/login', payload)
  return data
}

export async function getAdminOrders(
  opts: { status?: string; limit?: number; offset?: number } = {}
): Promise<OrderSummary[]> {
  const { data } = await api.get<OrderSummary[]>('/admin/orders', { params: opts })
  return data
}

export async function getAdminOrderStats(): Promise<OrderStats> {
  const { data } = await api.get<OrderStats>('/admin/orders/stats')
  return data
}

export async function getAdminOrder(id: string): Promise<OrderDetail> {
  const { data } = await api.get<OrderDetail>(`/admin/orders/${id}`)
  return data
}

export async function updateOrderStatus(
  id: string,
  newStatus: string,
  reason = ''
): Promise<OrderDetail> {
  const { data } = await api.patch<OrderDetail>(`/admin/orders/${id}/status`, {
    new_status: newStatus,
    reason
  })
  return data
}

export async function getOrderPayment(orderId: string): Promise<AdminPayment> {
  const { data } = await api.get<AdminPayment>(`/admin/orders/${orderId}/payment`)
  return data
}

export async function verifyOrderPayment(
  orderId: string,
  action: 'verify' | 'reject',
  transactionReference?: string
): Promise<AdminPayment> {
  const { data } = await api.post<AdminPayment>(`/admin/orders/${orderId}/payment/verify`, {
    action,
    transaction_reference: transactionReference || null
  })
  return data
}

export async function getCategories(): Promise<CategoryRead[]> {
  const { data } = await api.get<CategoryRead[]>('/categories')
  return data
}

export async function createCategory(payload: {
  name: string
  description?: string
  display_order?: number
}): Promise<CategoryRead> {
  const { data } = await api.post<CategoryRead>('/admin/categories', payload)
  return data
}

export async function updateCategory(
  id: string,
  payload: { name?: string; description?: string; display_order?: number; is_active?: boolean }
): Promise<CategoryRead> {
  const { data } = await api.patch<CategoryRead>(`/admin/categories/${id}`, payload)
  return data
}

export async function deleteCategory(id: string): Promise<void> {
  await api.delete(`/admin/categories/${id}`)
}

export async function createProduct(payload: {
  category_id: string
  name: string
  description?: string
  base_price: number
  is_available?: boolean
  is_bestseller?: boolean
  is_vegetarian?: boolean | null
  display_order?: number
  variants?: { name: string; price: number; is_available?: boolean }[]
  addons?: { name: string; additional_price: number; is_available?: boolean; is_required?: boolean; max_select?: number }[]
}): Promise<AdminProduct> {
  const { data } = await api.post<AdminProduct>('/admin/products', payload)
  return data
}

export async function updateProduct(
  id: string,
  payload: Partial<{
    name: string
    description: string
    base_price: number
    is_available: boolean
    is_bestseller: boolean
    is_vegetarian: boolean | null
    display_order: number
  }>
): Promise<AdminProduct> {
  const { data } = await api.patch<AdminProduct>(`/admin/products/${id}`, payload)
  return data
}

export async function addVariant(
  productId: string,
  payload: { name: string; price: number; is_available?: boolean }
): Promise<unknown> {
  const { data } = await api.post(`/admin/products/${productId}/variants`, payload)
  return data
}

export async function addAddon(
  productId: string,
  payload: { name: string; additional_price: number; is_available?: boolean; is_required?: boolean; max_select?: number }
): Promise<unknown> {
  const { data } = await api.post(`/admin/products/${productId}/addons`, payload)
  return data
}

export async function getAdminSettings(): Promise<AdminRestaurantSettings> {
  const { data } = await api.get<AdminRestaurantSettings>('/admin/settings')
  return data
}

export async function updateAdminSettings(
  payload: Partial<AdminRestaurantSettings>
): Promise<AdminRestaurantSettings> {
  const { data } = await api.put<AdminRestaurantSettings>('/admin/settings', payload)
  return data
}

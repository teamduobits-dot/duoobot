// Order-history storage: the access token is returned once at order creation time.
// Persisting it locally (never in the DB) lets the customer re-track their order.

export interface TrackedOrder {
  orderNumber: string
  accessToken: string
  createdAt: string
  totalAmount: string
  paymentMethod: string
}

const STORAGE_KEY = 'mahalaxmi_orders_v1'

export function getTrackedOrders(): TrackedOrder[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as TrackedOrder[]) : []
  } catch {
    return []
  }
}

export function saveTrackedOrder(order: TrackedOrder): void {
  const list = getTrackedOrders().filter((o) => o.orderNumber !== order.orderNumber)
  list.unshift(order)
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 20)))
  } catch {
    // storage blocked — history is best-effort
  }
}

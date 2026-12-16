// Formatting helpers for the admin dashboard (reuses customer formatting).
export { formatPrice, normalizePrice } from '@/lib/format'

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString()
}

export function statusLabel(status: string): string {
  const map: Record<string, string> = {
    PLACED: 'Placed',
    ACCEPTED: 'Accepted',
    PREPARING: 'Preparing',
    READY: 'Ready',
    OUT_FOR_DELIVERY: 'Out for delivery',
    DELIVERED: 'Delivered',
    REJECTED: 'Rejected',
    CANCELLED: 'Cancelled',
    PAID: 'Paid',
    PENDING: 'Pending',
    UNPAID: 'Unpaid',
    FAILED: 'Failed',
    REFUNDED: 'Refunded'
  }
  return map[status] ?? status
}

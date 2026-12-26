// Formatting helpers shared across pages. Prices come as strings from the API
// (Decimal), so normalise before math.

export function normalizePrice(value: string | number | null | undefined): number {
  if (value === null || value === undefined) return 0
  const n = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(n) ? n : 0
}

export function formatPrice(value: number, currency = '₹'): string {
  return `${currency}${value.toFixed(2)}`
}

// Derive a stable-ish idempotency key. The same key replayed (e.g. on
// double-submit or retry) returns the same order instead of duplicating it.
export function idempotencyKey(): string {
  // crypto.randomUUID is available in all modern browsers (including mobile PWA).
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

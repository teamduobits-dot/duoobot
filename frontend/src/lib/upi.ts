// UPI deep-link + QR helpers.
// Builds a `upi://pay` deep link from the restaurant's configured UPI id, and lets
// the browser encode it into a scannable QR via the `qrcode` library (offline, ₹0).

export interface UpiLinkParams {
  upiId: string
  name: string
  amount: number
  currency?: string
  note?: string
}

export function buildUpiUri({ upiId, name, amount, currency = 'INR', note }: UpiLinkParams): string {
  // The UPI deep-link scheme used by all major Indian UPI apps.
  const params = new URLSearchParams({
    pa: upiId,
    pn: name,
    am: amount.toFixed(2),
    cu: currency
  })
  if (note) params.set('tn', note)
  return `upi://pay?${params.toString()}`
}


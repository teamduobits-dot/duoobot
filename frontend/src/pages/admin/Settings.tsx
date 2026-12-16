import { useEffect, useState } from 'react'
import { getAdminSettings, updateAdminSettings, type AdminRestaurantSettings } from '@/api/admin'
import { SkeletonSettingsForm } from '@/components/Skeleton'

export default function Settings() {
  const [settings, setSettings] = useState<AdminRestaurantSettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const load = () => {
    setLoading(true)
    getAdminSettings()
      .then((s) => { setSettings(s); setError(null) })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  if (loading) {
    return (
      <div className="admin-page">
        <div className="admin-page__header" aria-hidden="true">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="skeleton skeleton--title" style={{ width: '42%' }} />
            <div className="skeleton skeleton--line" style={{ width: 260, height: 12 }} />
          </div>
        </div>
        <SkeletonSettingsForm />
      </div>
    )
  }
  if (error || !settings) return <div className="admin-page"><p className="form-error">{error ?? 'Could not load settings.'}</p></div>

  const update = (patch: Partial<AdminRestaurantSettings>) => setSettings({ ...settings, ...patch })

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setNotice(null)
    try {
      const updated = await updateAdminSettings({
        name: settings.name,
        address: settings.address,
        is_open: settings.is_open,
        delivery_radius_km: settings.delivery_radius_km,
        delivery_base_fee: settings.delivery_base_fee,
        free_delivery_threshold: settings.free_delivery_threshold,
        min_order_value: settings.min_order_value,
        upi_id: settings.upi_id,
        contact_phone: settings.contact_phone,
        contact_email: settings.contact_email
      })
      setSettings(updated)
      setNotice('Settings saved.')
    } catch (err: unknown) {
      setNotice(err instanceof Error ? err.message : 'Could not save settings.')
    } finally { setSaving(false) }
  }

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <h1 className="admin-page__title">Restaurant settings</h1>
        <p className="admin-page__sub">Configuration shown to customers on the home page and status bar.</p>
      </header>

      {notice && <p className="admin-notice">{notice}</p>}

      <form onSubmit={handleSave} className="admin-detail-card">
        <h2>Identity</h2>
        <label className="field"><span>Name</span><input value={settings.name} onChange={(e) => update({ name: e.target.value })} /></label>
        <label className="field"><span>Address</span><input value={settings.address} onChange={(e) => update({ address: e.target.value })} /></label>

        <h2 style={{ marginTop: 18 }}>Availability</h2>
        <label className="field field--checkbox">
          <input type="checkbox" checked={settings.is_open} onChange={(e) => update({ is_open: e.target.checked })} />
          <span>Restaurant is open and accepting orders</span>
        </label>

        <h2 style={{ marginTop: 18 }}>Delivery</h2>
        <div className="admin-grid-2">
          <label className="field"><span>Radius (km)</span><input type="number" min={0} step="0.5" value={settings.delivery_radius_km} onChange={(e) => update({ delivery_radius_km: e.target.value })} /></label>
          <label className="field"><span>Base fee (₹)</span><input type="number" min={0} step="0.01" value={settings.delivery_base_fee} onChange={(e) => update({ delivery_base_fee: e.target.value })} /></label>
          <label className="field"><span>Free delivery above (₹)</span><input type="number" min={0} step="0.01" value={settings.free_delivery_threshold ?? ''} placeholder="None" onChange={(e) => update({ free_delivery_threshold: e.target.value || null })} /></label>
          <label className="field"><span>Min order (₹)</span><input type="number" min={0} step="0.01" value={settings.min_order_value} onChange={(e) => update({ min_order_value: e.target.value })} /></label>
        </div>

        <h2 style={{ marginTop: 18 }}>Payments & contact</h2>
        <label className="field"><span>UPI ID</span><input value={settings.upi_id} onChange={(e) => update({ upi_id: e.target.value })} placeholder="merchant@upi" /></label>
        <div className="admin-grid-2">
          <label className="field"><span>Contact phone</span><input value={settings.contact_phone} onChange={(e) => update({ contact_phone: e.target.value })} placeholder="+91 98765 43210" /></label>
          <label className="field"><span>Contact email</span><input value={settings.contact_email} onChange={(e) => update({ contact_email: e.target.value })} placeholder="owner@example.com" /></label>
        </div>

        <button type="submit" className="btn btn--primary" disabled={saving} style={{ marginTop: 18 }}>{saving ? 'Saving…' : 'Save settings'}</button>
      </form>
    </div>
  )
}

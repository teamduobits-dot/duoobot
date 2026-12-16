import { useEffect, useMemo, useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import {
  getCategories,
  createProduct,
  updateProduct,
  createCategory,
  deleteCategory,
  type CategoryRead,
  type AdminProduct
} from '@/api/admin'
import { getMenu, type MenuCategory } from '@/api/endpoints'
import { Skeleton } from '@/components/Skeleton'
import { formatPrice, normalizePrice } from '@/lib/format'

type AdminProductList = { category: CategoryRead; products: AdminProduct[] }

export default function Products() {
  const [categories, setCategories] = useState<CategoryRead[]>([])
  const [menu, setMenu] = useState<MenuCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

  const [catName, setCatName] = useState('')
  const [catDesc, setCatDesc] = useState('')

  const [prodCategory, setProdCategory] = useState('')
  const [prodName, setProdName] = useState('')
  const [prodDesc, setProdDesc] = useState('')
  const [prodPrice, setProdPrice] = useState('')
  const [prodVeg, setProdVeg] = useState(false)
  const [prodBest, setProdBest] = useState(false)

  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editPrice, setEditPrice] = useState('')
  const [editDesc, setEditDesc] = useState('')

  const load = () => {
    setLoading(true)
    Promise.all([getCategories(), getMenu(false)])
      .then(([cats, m]) => {
        setCategories(cats.filter((c) => c.is_active))
        setMenu(m)
        setError(null)
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const grouped: AdminProductList[] = useMemo(() => {
    return categories.map((cat) => {
      const menuCat = menu.find((m) => m.slug === cat.slug)
      const products: AdminProduct[] = (menuCat?.products ?? []).map((p) => ({
        id: p.id,
        category_id: p.category_id,
        name: p.name,
        description: p.description,
        image_url: p.image_url,
        base_price: p.base_price,
        is_available: p.is_available,
        is_bestseller: p.is_bestseller,
        is_vegetarian: p.is_vegetarian,
        display_order: p.display_order,
        variants: [],
        addons: []
      }))
      return { category: cat, products }
    })
  }, [categories, menu])

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!catName.trim()) return
    setSaving(true)
    try {
      await createCategory({ name: catName.trim(), description: catDesc.trim() })
      setCatName(''); setCatDesc(''); setNotice('Category created.')
      load()
    } catch (err: unknown) {
      setNotice(err instanceof Error ? err.message : 'Could not create category.')
    } finally { setSaving(false) }
  }

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!prodName.trim() || !prodPrice) return
    setSaving(true)
    try {
      const categoryId = prodCategory || categories[0]?.id
      if (!categoryId) { setNotice('Create a category first.'); return }
      await createProduct({
        category_id: categoryId,
        name: prodName.trim(),
        description: prodDesc.trim(),
        base_price: Number(prodPrice),
        is_vegetarian: prodVeg,
        is_bestseller: prodBest,
        is_available: true,
        display_order: 0
      })
      setProdName(''); setProdDesc(''); setProdPrice(''); setProdVeg(false); setProdBest(false)
      setNotice('Product created.')
      load()
    } catch (err: unknown) {
      setNotice(err instanceof Error ? err.message : 'Could not create product.')
    } finally { setSaving(false) }
  }

  const startEdit = (p: AdminProduct) => {
    setEditingId(p.id)
    setEditName(p.name)
    setEditPrice(String(normalizePrice(p.base_price)))
    setEditDesc(p.description)
  }

  const saveEdit = async (id: string) => {
    setSaving(true)
    try {
      await updateProduct(id, { name: editName, description: editDesc, base_price: Number(editPrice) })
      setEditingId(null)
      setNotice('Product updated.')
      load()
    } catch (err: unknown) {
      setNotice(err instanceof Error ? err.message : 'Could not update product.')
    } finally { setSaving(false) }
  }

  const toggleAvailability = async (p: AdminProduct) => {
    setSaving(true)
    try {
      await updateProduct(p.id, { is_available: !p.is_available })
      load()
    } catch (err: unknown) {
      setNotice(err instanceof Error ? err.message : 'Could not update availability.')
    } finally { setSaving(false) }
  }

  const handleDeleteCategory = async (id: string, name: string) => {
    if (!window.confirm(`Deactivate category "${name}"? Hidden from the customer menu.`)) return
    setSaving(true)
    try { await deleteCategory(id); setNotice('Category deactivated.'); load() }
    catch (err: unknown) { setNotice(err instanceof Error ? err.message : 'Could not deactivate category.') }
    finally { setSaving(false) }
  }

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <h1 className="admin-page__title">Menu & Products</h1>
        <p className="admin-page__sub">Add dishes and manage availability.</p>
      </header>

      {error && <p className="form-error">{error}</p>}
      {notice && <p className="admin-notice">{notice}</p>}

      {/* Category management */}
      <section className="admin-detail-card">
        <h2>Add category</h2>
        <form onSubmit={handleCreateCategory} className="admin-inline-form">
          <label className="field"><span>Name</span><input value={catName} onChange={(e) => setCatName(e.target.value)} placeholder="e.g. Pizza" required /></label>
          <label className="field"><span>Description</span><input value={catDesc} onChange={(e) => setCatDesc(e.target.value)} placeholder="Optional" /></label>
          <button type="submit" className="btn btn--primary" disabled={saving}><Plus size={16} /> Add category</button>
        </form>
      </section>

      {/* Product management */}
      <section className="admin-detail-card">
        <h2>Add product</h2>
        <form onSubmit={handleCreateProduct} className="admin-inline-form">
          <label className="field"><span>Category</span>
            <select value={prodCategory} onChange={(e) => setProdCategory(e.target.value)} required>
              {categories.length === 0 && <option value="">No categories</option>}
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label className="field"><span>Name</span><input value={prodName} onChange={(e) => setProdName(e.target.value)} placeholder="e.g. Margherita Pizza" required /></label>
          <label className="field"><span>Description</span><input value={prodDesc} onChange={(e) => setProdDesc(e.target.value)} placeholder="Optional" /></label>
          <label className="field"><span>Price (₹)</span><input type="number" min={0} step="0.01" value={prodPrice} onChange={(e) => setProdPrice(e.target.value)} placeholder="199.00" required /></label>
          <label className="field field--checkbox"><input type="checkbox" checked={prodVeg} onChange={(e) => setProdVeg(e.target.checked)} /><span>Vegetarian</span></label>
          <label className="field field--checkbox"><input type="checkbox" checked={prodBest} onChange={(e) => setProdBest(e.target.checked)} /><span>Bestseller</span></label>
          <button type="submit" className="btn btn--primary" disabled={saving}><Plus size={16} /> Add product</button>
        </form>
      </section>

      {/* Category + product list */}
      {loading ? (
        <div className="admin-detail-card" aria-hidden="true">
          <div className="admin-cat-head">
            <Skeleton className="sk-deal-card__line" style={{ width: 130, height: 17 }} />
          </div>
          {[1, 2, 3].map((i) => (
            <div className="admin-product-row" key={i}><Skeleton className="sk-product-row" style={{ height: 52 }} /></div>
          ))}
        </div>
      ) : grouped.map(({ category, products }) => (
        <section className="admin-detail-card" key={category.id}>
          <div className="admin-cat-head">
            <h2>{category.name} <span className="admin-cat-count">{products.length} items</span></h2>
            <button type="button" className="link-btn" onClick={() => handleDeleteCategory(category.id, category.name)}><Trash2 size={14} /> Deactivate</button>
          </div>
          <ul className="admin-product-list">
            {products.map((p) => (
              <li key={p.id} className="admin-product-row">
                {editingId === p.id ? (
                  <div className="admin-product-edit">
                    <input value={editName} onChange={(e) => setEditName(e.target.value)} aria-label="Name" />
                    <input value={editDesc} onChange={(e) => setEditDesc(e.target.value)} placeholder="Description" aria-label="Description" />
                    <input type="number" min={0} step="0.01" value={editPrice} onChange={(e) => setEditPrice(e.target.value)} aria-label="Price" />
                    <div className="admin-actions">
                      <button type="button" className="btn btn--primary btn--sm" onClick={() => saveEdit(p.id)} disabled={saving}>Save</button>
                      <button type="button" className="btn btn--ghost btn--sm" onClick={() => setEditingId(null)}>Cancel</button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="admin-product-row__main">
                      <div>
                        <p className="admin-product-row__name">{p.name} {p.is_vegetarian && <span className="food-card__veg">Veg</span>} {p.is_bestseller && <span className="food-card__badge">Bestseller</span>}</p>
                        <p className="admin-product-row__meta">{p.description}</p>
                      </div>
                      <div className="admin-product-row__right">
                        <span className="admin-product-row__price">{formatPrice(normalizePrice(p.base_price))}</span>
                        <button type="button" className="btn btn--ghost btn--sm" onClick={() => startEdit(p)}><Pencil size={14} /> Edit</button>
                        <button type="button" className={`btn btn--sm ${p.is_available ? 'btn--danger' : 'btn--primary'}`} onClick={() => toggleAvailability(p)} disabled={saving}>
                          {p.is_available ? 'Disable' : 'Enable'}
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </li>
            ))}
            {products.length === 0 && <li className="admin-product-empty">No products in this category.</li>}
          </ul>
        </section>
      ))}
    </div>
  )
}

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode
} from 'react'
import type { ProductDetail, ProductVariant, ProductAddon } from '@/api/endpoints'

export interface CartAddon {
  id: string
  name: string
  price: number
}

export interface CartItem {
  productId: string
  productName: string
  imageUrl: string
  variantId: string | null
  variantName: string
  variantPrice: number | null // variant-specific price (null = base price)
  basePrice: number
  addons: CartAddon[]
  quantity: number
}

const STORAGE_KEY = 'mahalaxmi_cart_v1'

function loadInitial(): CartItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as CartItem[]) : []
  } catch {
    return []
  }
}

function persist(items: CartItem[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
  } catch {
    // storage full/blocked — cart stays in memory
  }
}

function unitPrice(item: CartItem): number {
  const price = item.variantPrice !== null ? item.variantPrice : item.basePrice
  const addons = item.addons.reduce((sum, a) => sum + a.price, 0)
  return price + addons
}

interface CartContextValue {
  items: CartItem[]
  itemCount: number
  subtotal: number
  addItem: (
    product: ProductDetail,
    variant: ProductVariant | null,
    addonIds: string[],
    quantity: number
  ) => void
  removeItem: (productId: string, variantId: string | null, addonIds: string[]) => void
  updateQuantity: (productId: string, variantId: string | null, addonIds: string[], quantity: number) => void
  clear: () => void
}

const CartContext = createContext<CartContextValue | null>(null)

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(loadInitial)

  useEffect(() => {
    persist(items)
  }, [items])

  const addItem = (
    product: ProductDetail,
    variant: ProductVariant | null,
    addonIds: string[],
    quantity: number
  ) => {
    const addons: CartAddon[] = addonIds
      .map((id) => product.addons.find((a) => a.id === id))
      .filter((a): a is ProductAddon => Boolean(a))
      .map((a) => ({ id: a.id, name: a.name, price: Number(a.additional_price) }))

    setItems((prev) => {
      const idx = prev.findIndex(
        (i) =>
          i.productId === product.id &&
          i.variantId === (variant?.id ?? null) &&
          JSON.stringify(i.addons.map((a) => a.id).sort()) ===
            JSON.stringify([...addonIds].sort())
      )
      if (idx >= 0) {
        const next = [...prev]
        next[idx] = { ...next[idx], quantity: next[idx].quantity + quantity }
        return next
      }
      const basePrice = Number(product.base_price)
      return [
        ...prev,
        {
          productId: product.id,
          productName: product.name,
          imageUrl: product.image_url,
          variantId: variant?.id ?? null,
          variantName: variant?.name ?? '',
          // Variant price wins over base price (matches backend rule)
          variantPrice: variant ? Number(variant.price) : null,
          basePrice,
          addons,
          quantity
        }
      ]
    })
  }

  const removeItem = (productId: string, variantId: string | null, addonIds: string[]) => {
    setItems((prev) =>
      prev.filter(
        (i) =>
          !(
            i.productId === productId &&
            i.variantId === variantId &&
            JSON.stringify(i.addons.map((a) => a.id).sort()) ===
              JSON.stringify([...addonIds].sort())
          )
      )
    )
  }

  const updateQuantity = (
    productId: string,
    variantId: string | null,
    addonIds: string[],
    quantity: number
  ) => {
    setItems((prev) =>
      quantity <= 0
        ? prev.filter(
            (i) =>
              !(
                i.productId === productId &&
                i.variantId === variantId &&
                JSON.stringify(i.addons.map((a) => a.id).sort()) ===
                  JSON.stringify([...addonIds].sort())
              )
          )
        : prev.map((i) =>
            i.productId === productId &&
            i.variantId === variantId &&
            JSON.stringify(i.addons.map((a) => a.id).sort()) ===
              JSON.stringify([...addonIds].sort())
              ? { ...i, quantity }
              : i
          )
    )
  }

  const clear = () => setItems([])

  const value = useMemo<CartContextValue>(() => {
    const itemCount = items.reduce((sum, i) => sum + i.quantity, 0)
    const subtotal = items.reduce((sum, i) => sum + unitPrice(i) * i.quantity, 0)
    return { items, itemCount, subtotal, addItem, removeItem, updateQuantity, clear }
  }, [items])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used within CartProvider')
  return ctx
}

export function cartUnitPrice(item: CartItem): number {
  return unitPrice(item)
}

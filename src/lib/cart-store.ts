import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { CartItem } from '@/types'

interface CartStore {
  items: CartItem[]
  addItem: (item: Omit<CartItem, 'cartId'>) => void
  removeItem: (cartId: string) => void
  updateQuantity: (cartId: string, quantity: number) => void
  clearCart: () => void
  total: number
  itemCount: number
}

export const useCart = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      get total() {
        return get().items.reduce((sum, i) => sum + i.subtotal, 0)
      },
      get itemCount() {
        return get().items.reduce((sum, i) => sum + i.quantity, 0)
      },
      addItem: (item) => {
        const cartId = crypto.randomUUID()
        set((state) => ({ items: [...state.items, { ...item, cartId }] }))
      },
      removeItem: (cartId) => {
        set((state) => ({ items: state.items.filter((i) => i.cartId !== cartId) }))
      },
      updateQuantity: (cartId, quantity) => {
        if (quantity <= 0) {
          get().removeItem(cartId)
          return
        }
        set((state) => ({
          items: state.items.map((i) =>
            i.cartId === cartId
              ? { ...i, quantity, subtotal: i.unitPrice * quantity }
              : i
          ),
        }))
      },
      clearCart: () => set({ items: [] }),
    }),
    { name: 'frietkotje-cart' }
  )
)

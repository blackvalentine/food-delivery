import { create } from 'zustand'
import { CartItem } from '@food-delivery/types'

interface CartStore {
  items: CartItem[]
  restaurantId: string | null
  restaurantName: string | null
  addItem: (item: Omit<CartItem, 'quantity'>) => void
  removeItem: (id: string) => void
  incrementItem: (id: string) => void
  decrementItem: (id: string) => void
  clearCart: () => void

  totalItems: () => number
  totalPrice: () => number
}

export const useCartStore = create<CartStore>((set, get) => ({
  items: [],
  restaurantId: null,
  restaurantName: null,
  addItem: (item) => {
    const { items, restaurantId } = get()
    // if the item is already in the cart, increment the quantity
    if (restaurantId === item.restaurantId) {
      const existingItem = items.find((i) => i.id === item.id)
      if (existingItem) {
        set({
          items: items.map((i) =>
            i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i,
          ),
        })
      } else {
        set({ items: [...items, { ...item, quantity: 1 }] })
      }
      return
    }

    // different restaurant - caller must confirm before calling this
    // cart is cleared and new item replaces it
    set({
      items: [{ ...item, quantity: 1 }],
      restaurantId: item.restaurantId,
      restaurantName: item.restaurantName,
    })
  },
  removeItem: (id) =>
    set((state) => ({ items: state.items.filter((item) => item.id !== id) })),
  incrementItem: (id) =>
    set((state) => ({
      items: state.items.map((item) =>
        item.id === id ? { ...item, quantity: item.quantity + 1 } : item,
      ),
    })),
  decrementItem: (id) => {
    const { items } = get()
    const existingItem = items.find((i) => i.id === id)
    if (!existingItem) return
    if (existingItem.quantity === 1) {
      set((state) => ({ items: state.items.filter((item) => item.id !== id) }))
    } else {
      set({
        items: items.map((i) =>
          i.id === id ? { ...i, quantity: i.quantity - 1 } : i,
        ),
      })
    }
  },
  clearCart: () => set({ items: [], restaurantId: null, restaurantName: null }),
  totalItems: () => get().items.reduce((acc, item) => acc + item.quantity, 0),
  totalPrice: () =>
    get().items.reduce(
      (acc, item) => acc + parseFloat(item.price) * item.quantity,
      0,
    ),
}))

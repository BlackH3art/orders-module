import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { MAX_LINE_QUANTITY } from '@constants/cart.constants.ts';
import { STORAGE_KEYS } from '@constants/storage.constants.ts';
import type { CartItem } from '@interfaces/cart-item.interface.ts';

interface CartStoreState {
  items: CartItem[];
}

interface CartStoreActions {
  add: (productId: string) => void;
  setQuantity: (productId: string, quantity: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
}

export const useCartStore = create<CartStoreState & CartStoreActions>()(
  persist(
    (set, get) => ({
      items: [],
      add: (productId) => {
        const existing = get().items.find((item) => item.productId === productId);

        if (existing) {
          get().setQuantity(productId, existing.quantity + 1);

          return;
        }

        set({ items: [...get().items, { productId, quantity: 1 }] });
      },
      setQuantity: (productId, quantity) => {
        if (quantity < 1) {
          get().remove(productId);

          return;
        }

        const capped = Math.min(quantity, MAX_LINE_QUANTITY);

        set({
          items: get().items.map((item) =>
            item.productId === productId ? { ...item, quantity: capped } : item,
          ),
        });
      },
      remove: (productId) => {
        set({ items: get().items.filter((item) => item.productId !== productId) });
      },
      clear: () => set({ items: [] }),
    }),
    { name: STORAGE_KEYS.cart, partialize: ({ items }) => ({ items }) },
  ),
);

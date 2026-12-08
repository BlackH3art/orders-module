import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { STORAGE_KEYS } from '@constants/storage.constants.ts';

interface CustomerState {
  email: string | null;
  setEmail: (email: string) => void;
  clear: () => void;
}

export const useCustomerStore = create<CustomerState>()(
  persist(
    (set) => ({
      email: null,
      setEmail: (email) => set({ email: email.trim().toLowerCase() }),
      clear: () => set({ email: null }),
    }),
    { name: STORAGE_KEYS.customer, partialize: ({ email }) => ({ email }) },
  ),
);

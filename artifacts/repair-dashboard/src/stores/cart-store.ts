import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface CartItem {
  deviceId: number;
  deviceDisplayName: string;
  repairTypeId: number;
  repairTypeName: string;
  partTier: "oem" | "premium" | "standard";
  shippingSpeed: "overnight" | "two_day" | "ground";
  estimatedTotal: number;
  issueDescription?: string;
}

interface CartState {
  items: CartItem[];
  promoCode: string;
  addItem: (item: CartItem) => void;
  removeItem: (index: number) => void;
  setPromoCode: (code: string) => void;
  clear: () => void;
  total: () => number;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      promoCode: "",
      addItem: (item) => set((s) => ({ items: [...s.items, item] })),
      removeItem: (index) => set((s) => ({ items: s.items.filter((_, i) => i !== index) })),
      setPromoCode: (code) => set({ promoCode: code }),
      clear: () => set({ items: [], promoCode: "" }),
      total: () => get().items.reduce((sum, i) => sum + i.estimatedTotal, 0),
    }),
    { name: "swiftfix-cart" },
  ),
);
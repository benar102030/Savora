import { createContext, useContext, useState, ReactNode } from "react";
import type { MenuItem } from "@workspace/api-client-react";

export interface CartItem {
  menuItem: MenuItem;
  quantity: number;
  notes?: string;
}

interface CartContextType {
  items: CartItem[];
  addItem: (item: MenuItem, quantity?: number, notes?: string) => void;
  removeItem: (menuItemId: number) => void;
  updateQuantity: (menuItemId: number, quantity: number) => void;
  replaceCart: (items: CartItem[]) => void;
  clearCart: () => void;
  subtotal: number;
  total: number;
  discountAmount: number;
  setDiscountAmount: (amount: number) => void;
  discountCode: string | undefined;
  setDiscountCode: (code: string | undefined) => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [discountCode, setDiscountCode] = useState<string | undefined>();

  const addItem = (menuItem: MenuItem, quantity = 1, notes?: string) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.menuItem.id === menuItem.id);
      if (existing) {
        return prev.map((i) =>
          i.menuItem.id === menuItem.id
            ? { ...i, quantity: i.quantity + quantity, notes: notes || i.notes }
            : i
        );
      }
      return [...prev, { menuItem, quantity, notes }];
    });
  };

  const removeItem = (menuItemId: number) => {
    setItems((prev) => prev.filter((i) => i.menuItem.id !== menuItemId));
  };

  const updateQuantity = (menuItemId: number, quantity: number) => {
    if (quantity <= 0) {
      removeItem(menuItemId);
      return;
    }
    setItems((prev) =>
      prev.map((i) => (i.menuItem.id === menuItemId ? { ...i, quantity } : i))
    );
  };

  const replaceCart = (nextItems: CartItem[]) => {
    setItems(nextItems);
    setDiscountAmount(0);
    setDiscountCode(undefined);
  };

  const clearCart = () => {
    setItems([]);
    setDiscountAmount(0);
    setDiscountCode(undefined);
  };

  const subtotal = items.reduce((sum, item) => sum + Number(item.menuItem.price) * item.quantity, 0);
  const total = Math.max(0, subtotal - discountAmount);

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        removeItem,
        updateQuantity,
        replaceCart,
        clearCart,
        subtotal,
        total,
        discountAmount,
        setDiscountAmount,
        discountCode,
        setDiscountCode,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}

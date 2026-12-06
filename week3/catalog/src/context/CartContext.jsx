import { createContext, useContext, useEffect, useMemo, useReducer } from 'react';

const CartContext = createContext(null);
const STORAGE_KEY = 'aurum.cart';
const MAX_QTY = 10;

// Cart items are stored as { id, title, price, image, emoji, qty }
function cartReducer(items, action) {
  switch (action.type) {
    case 'add': {
      const { product, qty } = action;
      const existing = items.find(i => i.id === product.id);
      if (existing) {
        return items.map(i => (i.id === product.id ? { ...i, qty: Math.min(MAX_QTY, i.qty + qty) } : i));
      }
      const { id, title, price, image, emoji } = product;
      return [...items, { id, title, price, image, emoji, qty: Math.min(MAX_QTY, qty) }];
    }
    case 'setQty':
      return items.map(i => (i.id === action.id ? { ...i, qty: Math.max(1, Math.min(MAX_QTY, action.qty)) } : i));
    case 'remove':
      return items.filter(i => i.id !== action.id);
    case 'clear':
      return [];
    default:
      return items;
  }
}

function loadCart() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [items, dispatch] = useReducer(cartReducer, undefined, loadCart);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* storage blocked: cart still works for this visit */
    }
  }, [items]);

  const value = useMemo(() => ({
    items,
    count: items.reduce((sum, i) => sum + i.qty, 0),
    total: items.reduce((sum, i) => sum + i.price * i.qty, 0),
    addItem: (product, qty = 1) => dispatch({ type: 'add', product, qty }),
    setQty: (id, qty) => dispatch({ type: 'setQty', id, qty }),
    removeItem: id => dispatch({ type: 'remove', id }),
    clearCart: () => dispatch({ type: 'clear' }),
  }), [items]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>');
  return ctx;
}

export const money = n => `$${n.toFixed(2)}`;
export { MAX_QTY };

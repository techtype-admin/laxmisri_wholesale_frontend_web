import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'laxmisri_store_cart_v1';
const CartContext = createContext(null);

export const getProductTitle = (product) =>
  product?.productName ||
  product?.title ||
  product?.name ||
  product?.sku ||
  'Untitled Product';

export const getAvailableStock = (product) => {
  if (!product) return 0;
  if (typeof product.stockQty === 'number') return Math.max(0, product.stockQty);
  if (typeof product.stock === 'number') return Math.max(0, product.stock);
  return 99;
};

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items]);

  const addToCart = (product, qty = 1) => {
    if (!product?.sku) return;
    const maxStock = getAvailableStock(product);
    if (maxStock <= 0) return;

    const addQty = Math.max(1, Number(qty) || 1);
    const primaryImage =
      Array.isArray(product.images) && product.images.length > 0
        ? product.images[0]
        : '';

    setItems((prev) => {
      const idx = prev.findIndex((i) => i.sku === product.sku);
      if (idx > -1) {
        const nextQty = Math.min(maxStock, prev[idx].qty + addQty);
        const copy = [...prev];
        copy[idx] = {
          ...copy[idx],
          qty: nextQty,
          maxStock,
          price: Number(product.price ?? copy[idx].price ?? 0),
          productName: getProductTitle(product),
          ProductCategory:
            product.ProductCategory ||
            product.category ||
            copy[idx].ProductCategory ||
            '',
          image: primaryImage || copy[idx].image || '',
        };
        return copy;
      }

      return [
        ...prev,
        {
          sku: product.sku,
          productName: getProductTitle(product),
          ProductCategory: product.ProductCategory || product.category || '',
          price: Number(product.price || 0),
          image: primaryImage,
          qty: Math.min(maxStock, addQty),
          maxStock,
        },
      ];
    });
  };

  const updateQty = (sku, qty) => {
    const nextQty = Number(qty);
    if (!sku) return;
    if (nextQty <= 0) {
      removeFromCart(sku);
      return;
    }
    setItems((prev) =>
      prev.map((item) => {
        if (item.sku !== sku) return item;
        const cap = item.maxStock > 0 ? item.maxStock : nextQty;
        return { ...item, qty: Math.min(cap, nextQty) };
      })
    );
  };

  const removeFromCart = (sku) => {
    setItems((prev) => prev.filter((item) => item.sku !== sku));
  };

  const clearCart = () => setItems([]);

  const totalCount = useMemo(
    () => items.reduce((sum, item) => sum + Number(item.qty || 0), 0),
    [items]
  );

  const subtotal = useMemo(
    () =>
      items.reduce(
        (sum, item) => sum + Number(item.price || 0) * Number(item.qty || 0),
        0
      ),
    [items]
  );

  const value = {
    items,
    totalCount,
    subtotal,
    addToCart,
    updateQty,
    removeFromCart,
    clearCart,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
}
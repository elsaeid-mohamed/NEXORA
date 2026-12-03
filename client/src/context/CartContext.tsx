import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, ApiError } from '../lib/api';
import { Cart, CartOption, Product } from '../types';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const emptyCart: Cart = {
  id: null,
  items: [],
  itemCount: 0,
  subtotal: 0,
  discount: 0,
  total: 0,
  coupon: null,
};

interface CartContextValue {
  cart: Cart;
  wishlist: Product[];
  wishlistIds: Set<string>;
  isLoading: boolean;
  refreshCart: () => Promise<void>;
  refreshWishlist: () => Promise<void>;
  addToCart: (productId: string, quantity?: number, options?: CartOption[]) => Promise<boolean>;
  updateItemQuantity: (itemId: string, quantity: number) => Promise<void>;
  removeItem: (itemId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  applyCoupon: (code: string) => Promise<void>;
  removeCoupon: () => Promise<void>;
  toggleWishlist: (productId: string) => Promise<boolean>;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [cart, setCart] = useState<Cart>(emptyCart);
  const [wishlist, setWishlist] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const refreshCart = useCallback(async () => {
    if (!user) {
      setCart(emptyCart);
      return;
    }
    try {
      const data = await apiRequest<Cart>('/cart');
      setCart(data);
    } catch {
      setCart(emptyCart);
    }
  }, [user]);

  const refreshWishlist = useCallback(async () => {
    if (!user) {
      setWishlist([]);
      return;
    }
    try {
      const data = await apiRequest<{ products?: Product[] } | Product[]>('/wishlist');
      const items = Array.isArray(data) ? data : (data.products ?? []);
      setWishlist(items);
    } catch {
      setWishlist([]);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      setIsLoading(true);
      Promise.all([refreshCart(), refreshWishlist()]).finally(() => setIsLoading(false));
    } else {
      setCart(emptyCart);
      setWishlist([]);
    }
  }, [user, refreshCart, refreshWishlist]);

  const addToCart = useCallback(
    async (productId: string, quantity = 1, options: CartOption[] = []) => {
      if (!user) {
        showToast('Please sign in to add items to your bag', 'info');
        return false;
      }
      try {
        const updated = await apiRequest<Cart>('/cart/items', {
          method: 'POST',
          body: { productId, quantity, options },
        });
        setCart(updated);
        showToast('Added to your bag', 'success');
        return true;
      } catch (err) {
        showToast(err instanceof ApiError ? err.message : 'Could not add item to bag', 'error');
        return false;
      }
    },
    [user, showToast],
  );

  const updateItemQuantity = useCallback(
    async (itemId: string, quantity: number) => {
      try {
        const updated = await apiRequest<Cart>(`/cart/items/${itemId}`, {
          method: 'PATCH',
          body: { quantity },
        });
        setCart(updated);
      } catch (err) {
        showToast(err instanceof ApiError ? err.message : 'Could not update quantity', 'error');
      }
    },
    [showToast],
  );

  const removeItem = useCallback(
    async (itemId: string) => {
      try {
        const updated = await apiRequest<Cart>(`/cart/items/${itemId}`, {
          method: 'DELETE',
        });
        setCart(updated);
        showToast('Removed from bag', 'info');
      } catch (err) {
        showToast(err instanceof ApiError ? err.message : 'Could not remove item', 'error');
      }
    },
    [showToast],
  );

  const clearCart = useCallback(async () => {
    try {
      await apiRequest('/cart', { method: 'DELETE' });
      setCart(emptyCart);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Could not clear bag', 'error');
    }
  }, [showToast]);

  const applyCoupon = useCallback(
    async (code: string) => {
      const updated = await apiRequest<Cart>('/cart/coupon', {
        method: 'POST',
        body: { code },
      });
      setCart(updated);
      if (updated.coupon?.valid) {
        showToast(`Coupon ${updated.coupon.code} applied`, 'success');
      } else if (updated.coupon?.reason) {
        showToast(updated.coupon.reason, 'error');
      }
    },
    [showToast],
  );

  const removeCoupon = useCallback(async () => {
    const updated = await apiRequest<Cart>('/cart/coupon', { method: 'DELETE' });
    setCart(updated);
    showToast('Coupon removed', 'info');
  }, [showToast]);

  const wishlistIds = new Set(wishlist.map((p) => p.id));

  const toggleWishlist = useCallback(
    async (productId: string) => {
      if (!user) {
        showToast('Please sign in to save items to your wishlist', 'info');
        return false;
      }
      const isSaved = wishlist.some((p) => p.id === productId);
      try {
        if (isSaved) {
          await apiRequest(`/wishlist/${productId}`, { method: 'DELETE' });
          setWishlist((prev) => prev.filter((p) => p.id !== productId));
          showToast('Removed from wishlist', 'info');
        } else {
          await apiRequest(`/wishlist/${productId}`, { method: 'POST' });
          await refreshWishlist();
          showToast('Saved to wishlist', 'success');
        }
        return true;
      } catch (err) {
        showToast(err instanceof ApiError ? err.message : 'Wishlist update failed', 'error');
        return false;
      }
    },
    [user, wishlist, refreshWishlist, showToast],
  );

  return (
    <CartContext.Provider
      value={{
        cart,
        wishlist,
        wishlistIds,
        isLoading,
        refreshCart,
        refreshWishlist,
        addToCart,
        updateItemQuantity,
        removeItem,
        clearCart,
        applyCoupon,
        removeCoupon,
        toggleWishlist,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within CartProvider');
  }
  return ctx;
}

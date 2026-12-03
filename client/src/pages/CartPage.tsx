import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2 } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { ApiError } from '../lib/api';

export function CartPage() {
  const { user } = useAuth();
  const { cart, updateItemQuantity, removeItem, clearCart, applyCoupon, removeCoupon } = useCart();
  const { showToast } = useToast();

  const [couponCode, setCouponCode] = useState('');
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20">
        <EmptyState
          icon={<ShoppingBag className="h-6 w-6" />}
          title="Sign in to view your bag"
          description="Your shopping bag syncs securely across sessions once you sign in."
          actionLabel="Sign In"
          actionTo="/login?redirect=/cart"
        />
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20">
        <EmptyState
          icon={<ShoppingBag className="h-6 w-6" />}
          title="Your bag is empty"
          description="Explore the NEXORA collection to add minimalist essentials to your bag."
          actionLabel="Explore Catalog"
          actionTo="/catalog"
        />
      </div>
    );
  }

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    setApplyingCoupon(true);
    try {
      await applyCoupon(couponCode.trim());
      setCouponCode('');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Invalid coupon code', 'error');
    } finally {
      setApplyingCoupon(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="flex items-end justify-between border-b border-zinc-200 pb-6">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">Your Selection</p>
          <h1 className="font-display text-3xl font-semibold text-zinc-950 mt-1">
            Shopping Bag ({cart.itemCount})
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setConfirmClear(true)}
          className="text-xs font-medium text-zinc-500 hover:text-rose-600 transition-colors cursor-pointer"
        >
          Clear Bag
        </button>
      </div>

      <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
        <div className="lg:col-span-8 divide-y divide-zinc-200">
          {cart.items.map((line) => (
            <div key={line.id} className="flex gap-4 sm:gap-6 py-6 first:pt-0">
              <Link
                to={`/products/${line.product.id}`}
                className="h-28 w-24 sm:h-32 sm:w-28 shrink-0 overflow-hidden rounded-2xl bg-zinc-100"
              >
                {line.product.image ? (
                  <img
                    src={line.product.image}
                    alt={line.product.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-zinc-400">
                    NEXORA
                  </div>
                )}
              </Link>

              <div className="flex flex-1 flex-col justify-between">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <Link
                      to={`/products/${line.product.id}`}
                      className="font-medium text-zinc-950 hover:underline underline-offset-4"
                    >
                      {line.product.name}
                    </Link>
                    {line.options.length > 0 && (
                      <p className="mt-1 text-xs text-zinc-500">
                        {line.options.map((o) => `${o.name}: ${o.value}`).join(' · ')}
                      </p>
                    )}
                    {!line.available && (
                      <p className="mt-1 text-xs text-rose-600 font-medium">
                        Only {line.product.stock} left in stock
                      </p>
                    )}
                  </div>
                  <p className="font-semibold text-zinc-950">${line.lineTotal.toFixed(2)}</p>
                </div>

                <div className="mt-4 flex items-center justify-between">
                  <div className="inline-flex h-9 items-center rounded-full border border-zinc-200 px-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        line.quantity > 1
                          ? updateItemQuantity(line.id, line.quantity - 1)
                          : removeItem(line.id)
                      }
                      className="p-1.5 text-zinc-600 hover:text-zinc-950 cursor-pointer"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-7 text-center text-xs font-medium">{line.quantity}</span>
                    <button
                      type="button"
                      disabled={line.quantity >= line.product.stock}
                      onClick={() => updateItemQuantity(line.id, line.quantity + 1)}
                      className="p-1.5 text-zinc-600 hover:text-zinc-950 disabled:opacity-40 cursor-pointer"
                      aria-label="Increase quantity"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeItem(line.id)}
                    className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-rose-600 transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <aside className="lg:col-span-4">
          <div className="rounded-3xl border border-zinc-200 bg-zinc-50/70 p-6 sm:p-7 space-y-6">
            <h2 className="font-display text-lg font-semibold text-zinc-950">Order Summary</h2>

            <form onSubmit={handleApplyCoupon} className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="h-4 w-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  placeholder="Promo code"
                  className="h-10 w-full rounded-full border border-zinc-200 bg-white pl-9 pr-3 text-xs focus:border-zinc-950 focus:outline-none"
                />
              </div>
              <Button type="submit" size="sm" variant="outline" loading={applyingCoupon}>
                Apply
              </Button>
            </form>

            {cart.coupon && (
              <div className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-xs">
                <div>
                  <span className="font-semibold text-zinc-950">{cart.coupon.code}</span>
                  <span className="ml-2 text-zinc-500">
                    {cart.coupon.valid ? `-$${cart.coupon.discount.toFixed(2)}` : cart.coupon.reason}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={removeCoupon}
                  className="text-zinc-400 hover:text-rose-600 cursor-pointer"
                >
                  Remove
                </button>
              </div>
            )}

            <div className="space-y-3 border-t border-zinc-200 pt-4 text-sm">
              <div className="flex justify-between text-zinc-600">
                <span>Subtotal</span>
                <span>${cart.subtotal.toFixed(2)}</span>
              </div>
              {cart.discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount</span>
                  <span>-${cart.discount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-zinc-600">
                <span>Shipping</span>
                <span>{cart.subtotal >= 150 ? 'Complimentary' : 'Calculated at checkout'}</span>
              </div>
              <div className="flex justify-between border-t border-zinc-200 pt-3 text-base font-semibold text-zinc-950">
                <span>Estimated Total</span>
                <span>${cart.total.toFixed(2)}</span>
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <Link to="/checkout" className="block">
                <Button size="lg" className="w-full">
                  Proceed to Checkout
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/catalog" className="block">
                <Button size="lg" variant="outline" className="w-full">
                  Continue Shopping
                </Button>
              </Link>
            </div>
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmClear}
        title="Clear shopping bag?"
        description="This will remove all items from your bag. You can add them again later."
        confirmLabel="Clear Bag"
        onConfirm={async () => {
          await clearCart();
          setConfirmClear(false);
        }}
        onCancel={() => setConfirmClear(false)}
      />
    </div>
  );
}

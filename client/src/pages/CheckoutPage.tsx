import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Banknote, CheckCircle2, CreditCard, Lock, ShieldCheck } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Input } from '../components/ui/Input';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { apiRequest, ApiError } from '../lib/api';
import { Order, PaymentMethod } from '../types';

export function CheckoutPage() {
  const { user } = useAuth();
  const { cart, refreshCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [shipping, setShipping] = useState({
    fullName: user ? `${user.firstName} ${user.lastName}` : '',
    phone: user?.phone || '',
    addressLine: '',
    city: '',
    country: 'United States',
    postalCode: '',
  });
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card');
  const [cardMode, setCardMode] = useState<'test' | 'hosted'>('test');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user?.savedAddresses && user.savedAddresses.length > 0) {
      const def = user.savedAddresses.find((a) => a.isDefault) ?? user.savedAddresses[0];
      setShipping({
        fullName: def.fullName,
        phone: def.phone,
        addressLine: def.addressLine,
        city: def.city,
        country: def.country,
        postalCode: def.postalCode ?? '',
      });
    } else if (user) {
      setShipping((prev) => ({
        ...prev,
        fullName: prev.fullName || `${user.firstName} ${user.lastName}`,
        phone: prev.phone || user.phone || '',
      }));
    }
  }, [user]);

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20">
        <EmptyState
          icon={<Lock className="h-6 w-6" />}
          title="Sign in to checkout"
          description="Please sign in to complete your order securely."
          actionLabel="Sign In"
          actionTo="/login?redirect=/checkout"
        />
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20">
        <EmptyState
          icon={<CheckCircle2 className="h-6 w-6" />}
          title="Your bag is empty"
          description="Add items to your bag before proceeding to checkout."
          actionLabel="Browse Catalog"
          actionTo="/catalog"
        />
      </div>
    );
  }

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const order = await apiRequest<Order>('/orders', {
        method: 'POST',
        body: {
          shippingAddress: {
            fullName: shipping.fullName.trim(),
            phone: shipping.phone.trim(),
            addressLine: shipping.addressLine.trim(),
            city: shipping.city.trim(),
            country: shipping.country.trim() || 'United States',
            postalCode: shipping.postalCode.trim() || undefined,
          },
          paymentMethod,
        },
      });

      await refreshCart();

      if (paymentMethod === 'cash') {
        showToast('Order placed successfully', 'success');
        navigate(`/orders/${order.id}/success`);
        return;
      }

      if (cardMode === 'hosted') {
        const session = await apiRequest<{ sessionId: string; url: string }>(
          `/orders/${order.id}/checkout`,
          { method: 'POST' },
        );
        window.location.href = session.url;
        return;
      }

      await apiRequest(`/orders/${order.id}/payment-intent`, { method: 'POST' });
      const confirmation = await apiRequest<{ status: string; paid: boolean }>(
        `/orders/${order.id}/confirm-payment`,
        { method: 'POST' },
      );

      if (confirmation.paid) {
        showToast('Stripe test payment confirmed', 'success');
        navigate(`/orders/${order.id}/success`);
      } else {
        setError(`Payment status: ${confirmation.status}`);
      }
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Checkout failed. Please try again.';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="border-b border-zinc-200 pb-6 mb-10">
        <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">Secure Checkout</p>
        <h1 className="font-display text-3xl font-semibold text-zinc-950 mt-1">
          Shipping &amp; Payment
        </h1>
      </div>

      <form onSubmit={handleCheckout} className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
        <div className="lg:col-span-7 space-y-8">
          {error && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
              {error}
            </div>
          )}

          {user.savedAddresses && user.savedAddresses.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">
                Saved Addresses
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {user.savedAddresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() =>
                      setShipping({
                        fullName: addr.fullName,
                        phone: addr.phone,
                        addressLine: addr.addressLine,
                        city: addr.city,
                        country: addr.country,
                        postalCode: addr.postalCode ?? '',
                      })
                    }
                    className="rounded-2xl border border-zinc-200 p-4 text-left hover:border-zinc-950 transition-colors cursor-pointer"
                  >
                    <p className="text-xs font-semibold uppercase tracking-wider text-zinc-950">
                      {addr.label}
                    </p>
                    <p className="text-sm text-zinc-700 mt-1">{addr.fullName}</p>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      {addr.addressLine}, {addr.city}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-3xl border border-zinc-200 p-6 sm:p-8 space-y-5">
            <h2 className="font-display text-lg font-semibold text-zinc-950">Shipping Address</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Full Name"
                required
                value={shipping.fullName}
                onChange={(e) => setShipping((p) => ({ ...p, fullName: e.target.value }))}
              />
              <Input
                label="Phone Number"
                required
                value={shipping.phone}
                onChange={(e) => setShipping((p) => ({ ...p, phone: e.target.value }))}
                placeholder="+201001234567"
              />
            </div>
            <Input
              label="Street Address"
              required
              value={shipping.addressLine}
              onChange={(e) => setShipping((p) => ({ ...p, addressLine: e.target.value }))}
              placeholder="123 Minimalist Ave, Suite 4B"
            />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                label="City"
                required
                value={shipping.city}
                onChange={(e) => setShipping((p) => ({ ...p, city: e.target.value }))}
              />
              <Input
                label="Country"
                required
                value={shipping.country}
                onChange={(e) => setShipping((p) => ({ ...p, country: e.target.value }))}
              />
              <Input
                label="Postal Code"
                value={shipping.postalCode}
                onChange={(e) => setShipping((p) => ({ ...p, postalCode: e.target.value }))}
              />
            </div>
          </div>

          <div className="rounded-3xl border border-zinc-200 p-6 sm:p-8 space-y-5">
            <h2 className="font-display text-lg font-semibold text-zinc-950">Payment Method</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPaymentMethod('card')}
                className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                  paymentMethod === 'card'
                    ? 'border-zinc-950 bg-zinc-950 text-white'
                    : 'border-zinc-200 bg-white text-zinc-950 hover:border-zinc-400'
                }`}
              >
                <CreditCard className="h-5 w-5 shrink-0" />
                <div>
                  <p className="text-sm font-medium">Card (Stripe)</p>
                  <p
                    className={`text-xs ${
                      paymentMethod === 'card' ? 'text-zinc-300' : 'text-zinc-500'
                    }`}
                  >
                    Instant secure payment
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('cash')}
                className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                  paymentMethod === 'cash'
                    ? 'border-zinc-950 bg-zinc-950 text-white'
                    : 'border-zinc-200 bg-white text-zinc-950 hover:border-zinc-400'
                }`}
              >
                <Banknote className="h-5 w-5 shrink-0" />
                <div>
                  <p className="text-sm font-medium">Cash on Delivery</p>
                  <p
                    className={`text-xs ${
                      paymentMethod === 'cash' ? 'text-zinc-300' : 'text-zinc-500'
                    }`}
                  >
                    Pay upon arrival
                  </p>
                </div>
              </button>
            </div>

            {paymentMethod === 'card' && (
              <div className="rounded-2xl bg-zinc-50 border border-zinc-200 p-4 space-y-3">
                <p className="text-xs font-medium text-zinc-700">Stripe Processing Mode</p>
                <div className="flex flex-wrap gap-3 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="cardMode"
                      checked={cardMode === 'test'}
                      onChange={() => setCardMode('test')}
                      className="accent-zinc-950"
                    />
                    <span>Stripe Test Card (pm_card_visa)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="cardMode"
                      checked={cardMode === 'hosted'}
                      onChange={() => setCardMode('hosted')}
                      className="accent-zinc-950"
                    />
                    <span>Stripe Hosted Checkout Page</span>
                  </label>
                </div>
              </div>
            )}
          </div>
        </div>

        <aside className="lg:col-span-5">
          <div className="rounded-3xl border border-zinc-200 bg-zinc-50/70 p-6 sm:p-8 space-y-6 sticky top-24">
            <h2 className="font-display text-lg font-semibold text-zinc-950">Order Summary</h2>

            <div className="divide-y divide-zinc-200 max-h-72 overflow-y-auto pr-1">
              {cart.items.map((line) => (
                <div key={line.id} className="flex items-center gap-3 py-3 first:pt-0">
                  <div className="h-14 w-12 shrink-0 overflow-hidden rounded-xl bg-zinc-200">
                    {line.product.image && (
                      <img
                        src={line.product.image}
                        alt={line.product.name}
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-zinc-950 truncate">
                      {line.product.name}
                    </p>
                    <p className="text-xs text-zinc-500">Qty {line.quantity}</p>
                  </div>
                  <span className="text-sm font-medium text-zinc-950">
                    ${line.lineTotal.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-2.5 border-t border-zinc-200 pt-4 text-sm">
              <div className="flex justify-between text-zinc-600">
                <span>Subtotal</span>
                <span>${cart.subtotal.toFixed(2)}</span>
              </div>
              {cart.discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount ({cart.coupon?.code})</span>
                  <span>-${cart.discount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-zinc-600">
                <span>Shipping</span>
                <span>Complimentary</span>
              </div>
              <div className="flex justify-between border-t border-zinc-200 pt-3 text-base font-semibold text-zinc-950">
                <span>Total</span>
                <span>${cart.total.toFixed(2)}</span>
              </div>
            </div>

            <Button type="submit" size="lg" className="w-full" loading={submitting}>
              {paymentMethod === 'card' ? `Pay $${cart.total.toFixed(2)}` : 'Place Order'}
            </Button>

            <div className="flex items-center justify-center gap-2 text-xs text-zinc-500">
              <ShieldCheck className="h-4 w-4 text-zinc-700" />
              <span>Encrypted &amp; verified by NEXORA Checkout</span>
            </div>

            <div className="text-center">
              <Link to="/cart" className="text-xs text-zinc-500 hover:text-zinc-950 underline">
                Return to Shopping Bag
              </Link>
            </div>
          </div>
        </aside>
      </form>
    </div>
  );
}

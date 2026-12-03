import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Package } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { apiRequest } from '../lib/api';
import { Order } from '../types';

export function OrderSuccessPage() {
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    apiRequest<Order>(`/orders/${id}`)
      .then(setOrder)
      .catch(() => setOrder(null))
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:py-24 text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-zinc-950 text-white mb-6">
        <CheckCircle2 className="h-8 w-8 text-emerald-400" />
      </div>
      <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">Order Confirmed</p>
      <h1 className="font-display text-3xl sm:text-4xl font-semibold text-zinc-950 mt-2">
        Thank you for your order.
      </h1>

      {loading ? (
        <p className="mt-4 text-sm text-zinc-500">Loading order details...</p>
      ) : order ? (
        <div className="mt-8 rounded-3xl border border-zinc-200 bg-zinc-50/70 p-6 sm:p-8 text-left space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 pb-4">
            <div>
              <p className="text-xs text-zinc-500">Order Number</p>
              <p className="font-display font-semibold text-zinc-950">{order.orderNumber}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-zinc-500">Total</p>
              <p className="font-semibold text-zinc-950">${order.total.toFixed(2)}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-zinc-500">Status</p>
              <p className="font-medium capitalize text-zinc-950">{order.status}</p>
            </div>
            <div>
              <p className="text-xs text-zinc-500">Payment</p>
              <p className="font-medium capitalize text-zinc-950">
                {order.paymentMethod} ({order.paymentStatus})
              </p>
            </div>
          </div>

          <div className="border-t border-zinc-200 pt-4 space-y-2">
            {order.items.map((item, idx) => (
              <div key={idx} className="flex justify-between text-sm">
                <span className="text-zinc-700">
                  {item.name} &times; {item.quantity}
                </span>
                <span className="font-medium text-zinc-950">${item.lineTotal.toFixed(2)}</span>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link to="/account?tab=orders">
          <Button variant="outline">
            <Package className="h-4 w-4" />
            View Order History
          </Button>
        </Link>
        <Link to="/catalog">
          <Button>Continue Shopping</Button>
        </Link>
      </div>
    </div>
  );
}

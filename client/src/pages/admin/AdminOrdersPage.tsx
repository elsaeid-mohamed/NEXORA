import { useEffect, useState } from 'react';
import { Eye, X } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { apiRequest, ApiError, buildQuery } from '../../lib/api';
import { Order, OrderStatus, PaginatedResult } from '../../types';

const statuses: OrderStatus[] = [
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
];

export function AdminOrdersPage() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [filterStatus, setFilterStatus] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<PaginatedResult<Order>>(
        `/orders/all${buildQuery({ status: filterStatus, limit: 50 })}`,
      );
      setOrders(res.items);
    } catch {
      showToast('Failed to load orders', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, [filterStatus]);

  const handleStatusChange = async (orderId: string, status: OrderStatus) => {
    try {
      const updated = await apiRequest<Order>(`/orders/${orderId}/status`, {
        method: 'PATCH',
        body: { status },
      });
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
      if (selectedOrder?.id === updated.id) setSelectedOrder(updated);
      showToast(`Order updated to ${status}`, 'success');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Status update failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">Fulfillment</p>
          <h1 className="font-display text-2xl font-semibold text-zinc-950 mt-1">Orders</h1>
        </div>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="h-10 rounded-full border border-zinc-200 bg-white px-4 text-sm focus:border-zinc-950 focus:outline-none"
        >
          <option value="">All Statuses</option>
          {statuses.map((s) => (
            <option key={s} value={s} className="capitalize">
              {s}
            </option>
          ))}
        </select>
      </div>

      <div className="rounded-2xl border border-zinc-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500">
                <th className="py-3.5 px-4">Order</th>
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-4">Date</th>
                <th className="py-3.5 px-4">Payment</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Total</th>
                <th className="py-3.5 px-4 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-zinc-500">
                    Loading orders...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-zinc-500">
                    No orders found.
                  </td>
                </tr>
              ) : (
                orders.map((order) => (
                  <tr key={order.id} className="hover:bg-zinc-50/70">
                    <td className="py-3.5 px-4 font-medium text-zinc-950">{order.orderNumber}</td>
                    <td className="py-3.5 px-4 text-zinc-600">{order.shippingAddress.fullName}</td>
                    <td className="py-3.5 px-4 text-zinc-500">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-4 capitalize">
                      {order.paymentMethod} ·{' '}
                      <span
                        className={
                          order.paymentStatus === 'paid'
                            ? 'text-emerald-700 font-medium'
                            : 'text-zinc-600'
                        }
                      >
                        {order.paymentStatus}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        value={order.status}
                        onChange={(e) =>
                          handleStatusChange(order.id, e.target.value as OrderStatus)
                        }
                        className="h-8 rounded-full border border-zinc-200 bg-white px-3 text-xs capitalize focus:border-zinc-950 focus:outline-none"
                      >
                        {statuses.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-4 font-semibold">${order.total.toFixed(2)}</td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(order)}
                        className="p-2 rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-950 cursor-pointer"
                        aria-label="View order details"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 sm:p-8 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-4">
              <div>
                <h2 className="font-display text-lg font-semibold">
                  Order {selectedOrder.orderNumber}
                </h2>
                <p className="text-xs text-zinc-500">
                  {new Date(selectedOrder.createdAt).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="p-1.5 rounded-lg hover:bg-zinc-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="text-sm space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Shipping Destination
              </p>
              <p className="font-medium text-zinc-950">{selectedOrder.shippingAddress.fullName}</p>
              <p className="text-zinc-600">{selectedOrder.shippingAddress.phone}</p>
              <p className="text-zinc-600">
                {selectedOrder.shippingAddress.addressLine}, {selectedOrder.shippingAddress.city},{' '}
                {selectedOrder.shippingAddress.country}
              </p>
            </div>

            <div className="border-t border-zinc-100 pt-4 space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Items</p>
              {selectedOrder.items.map((item, i) => (
                <div key={i} className="flex justify-between text-sm">
                  <span className="text-zinc-700">
                    {item.name} &times; {item.quantity}
                  </span>
                  <span className="font-medium">${item.lineTotal.toFixed(2)}</span>
                </div>
              ))}
              <div className="flex justify-between border-t border-zinc-100 pt-3 font-semibold text-zinc-950">
                <span>Total</span>
                <span>${selectedOrder.total.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

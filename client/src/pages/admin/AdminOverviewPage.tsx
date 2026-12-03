import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { DollarSign, Package, ShoppingCart, Users } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { DashboardOverview, Order, PaginatedResult, SalesPoint, TopProduct } from '../../types';

export function AdminOverviewPage() {
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [sales, setSales] = useState<SalesPoint[]>([]);
  const [topProducts, setTopProducts] = useState<TopProduct[]>([]);
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiRequest<DashboardOverview>('/admin/dashboard/overview'),
      apiRequest<SalesPoint[]>('/admin/dashboard/sales?days=14'),
      apiRequest<TopProduct[]>('/admin/dashboard/top-products?limit=5'),
      apiRequest<PaginatedResult<Order>>('/orders/all?limit=5'),
    ])
      .then(([ov, sl, tp, ord]) => {
        setOverview(ov);
        setSales(sl);
        setTopProducts(tp);
        setRecentOrders(ord.items);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="py-12 text-sm text-zinc-500">Loading dashboard metrics...</div>;
  }

  const maxRevenue = Math.max(1, ...sales.map((s) => s.revenue));

  const kpis = [
    {
      label: 'Total Revenue',
      value: `$${(overview?.revenue.total ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
      sub: `$${(overview?.revenue.last30Days ?? 0).toFixed(2)} last 30d`,
      icon: DollarSign,
    },
    {
      label: 'Total Orders',
      value: String(overview?.orders.total ?? 0),
      sub: `${overview?.revenue.paidOrders ?? 0} paid orders`,
      icon: ShoppingCart,
    },
    {
      label: 'Total Customers',
      value: String(overview?.users.byRole?.customer ?? overview?.users.total ?? 0),
      sub: `${overview?.users.total ?? 0} total accounts`,
      icon: Users,
    },
    {
      label: 'Total Products',
      value: String(overview?.products.total ?? 0),
      sub: `${overview?.products.lowStock ?? 0} low stock · ${overview?.products.outOfStock ?? 0} out`,
      icon: Package,
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">Control Center</p>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-zinc-950 mt-1">
          Dashboard Overview
        </h1>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-2xl border border-zinc-200 bg-white p-5 space-y-3"
            >
              <div className="flex items-center justify-between text-zinc-500">
                <span className="text-xs font-medium uppercase tracking-wider">{kpi.label}</span>
                <Icon className="h-4 w-4 text-zinc-950" />
              </div>
              <p className="font-display text-2xl font-semibold text-zinc-950">{kpi.value}</p>
              <p className="text-xs text-zinc-500">{kpi.sub}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-zinc-200 bg-white p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="font-display text-base font-semibold text-zinc-950">
                Revenue (Last 14 Days)
              </h2>
              <p className="text-xs text-zinc-500">
                Average order value: ${(overview?.revenue.averageOrderValue ?? 0).toFixed(2)}
              </p>
            </div>
          </div>

          <div className="flex items-end gap-2 h-48 pt-4">
            {sales.map((point) => {
              const heightPct = Math.max(4, Math.round((point.revenue / maxRevenue) * 100));
              return (
                <div
                  key={point.date}
                  className="flex-1 flex flex-col items-center gap-2 group"
                  title={`${point.date}: $${point.revenue.toFixed(2)} (${point.orders} orders)`}
                >
                  <div className="w-full flex items-end justify-center h-36">
                    <div
                      style={{ height: `${heightPct}%` }}
                      className="w-full max-w-[26px] rounded-t-md bg-zinc-950 group-hover:bg-zinc-600 transition-colors"
                    />
                  </div>
                  <span className="text-[10px] text-zinc-400">
                    {point.date.slice(5)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-zinc-200 bg-white p-6">
          <h2 className="font-display text-base font-semibold text-zinc-950 mb-4">
            Best-Selling Products
          </h2>
          {topProducts.length === 0 ? (
            <p className="text-sm text-zinc-500 py-8">No paid sales recorded yet.</p>
          ) : (
            <div className="divide-y divide-zinc-100">
              {topProducts.map((item) => (
                <div key={item.productId} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-zinc-950 truncate">{item.name}</p>
                    <p className="text-xs text-zinc-500">{item.quantitySold} units sold</p>
                  </div>
                  <span className="text-sm font-semibold text-zinc-950">
                    ${item.revenue.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-zinc-200 bg-white p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-base font-semibold text-zinc-950">Recent Orders</h2>
          <Link to="/admin/orders" className="text-xs font-medium text-zinc-950 hover:underline">
            View All Orders
          </Link>
        </div>
        {recentOrders.length === 0 ? (
          <p className="text-sm text-zinc-500 py-6">No orders yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-zinc-200 text-xs uppercase tracking-wider text-zinc-400">
                  <th className="pb-3 pr-4">Order</th>
                  <th className="pb-3 pr-4">Date</th>
                  <th className="pb-3 pr-4">Status</th>
                  <th className="pb-3 pr-4">Payment</th>
                  <th className="pb-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {recentOrders.map((order) => (
                  <tr key={order.id}>
                    <td className="py-3 pr-4 font-medium text-zinc-950">{order.orderNumber}</td>
                    <td className="py-3 pr-4 text-zinc-500">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 pr-4 capitalize">{order.status}</td>
                    <td className="py-3 pr-4 capitalize">{order.paymentStatus}</td>
                    <td className="py-3 text-right font-semibold">${order.total.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

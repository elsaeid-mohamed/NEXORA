import { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { useToast } from '../../context/ToastContext';
import { apiRequest, ApiError } from '../../lib/api';
import { LowStockProduct, PaginatedResult } from '../../types';

export function AdminInventoryPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<LowStockProduct[]>([]);
  const [stockEdits, setStockEdits] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  const loadLowStock = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<PaginatedResult<LowStockProduct>>(
        '/admin/dashboard/low-stock?threshold=15&limit=50',
      );
      setItems(res.items);
      const map: Record<string, string> = {};
      res.items.forEach((p) => {
        map[p.id] = String(p.stock);
      });
      setStockEdits(map);
    } catch {
      showToast('Failed to load inventory', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLowStock();
  }, []);

  const updateStock = async (id: string) => {
    const nextStock = Number(stockEdits[id]);
    if (!Number.isInteger(nextStock) || nextStock < 0) {
      showToast('Enter a valid non-negative integer', 'error');
      return;
    }
    try {
      await apiRequest(`/products/${id}`, {
        method: 'PATCH',
        body: { stock: nextStock },
      });
      showToast('Inventory updated', 'success');
      await loadLowStock();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Stock update failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">Stock Control</p>
        <h1 className="font-display text-2xl font-semibold text-zinc-950 mt-1">
          Inventory &amp; Low-Stock Alerts
        </h1>
      </div>

      <div className="rounded-2xl border border-zinc-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500">
                <th className="py-3.5 px-4">Product</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Units Sold</th>
                <th className="py-3.5 px-4">Stock Level</th>
                <th className="py-3.5 px-4 text-right">Update</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-zinc-500">
                    Loading inventory...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-zinc-500">
                    All products are well stocked.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id}>
                    <td className="py-3.5 px-4 font-medium text-zinc-950">{item.name}</td>
                    <td className="py-3.5 px-4">
                      {item.stock === 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-medium text-rose-700">
                          <AlertTriangle className="h-3 w-3" /> Out of Stock
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                          Low Stock ({item.stock})
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-zinc-600">{item.sold}</td>
                    <td className="py-3.5 px-4">
                      <input
                        type="number"
                        min={0}
                        value={stockEdits[item.id] ?? ''}
                        onChange={(e) =>
                          setStockEdits((prev) => ({ ...prev, [item.id]: e.target.value }))
                        }
                        className="h-9 w-24 rounded-xl border border-zinc-200 px-3 text-sm focus:border-zinc-950 focus:outline-none"
                      />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <Button size="sm" variant="outline" onClick={() => updateStock(item.id)}>
                        Save
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

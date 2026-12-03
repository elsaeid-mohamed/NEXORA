import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useToast } from '../../context/ToastContext';
import { apiRequest, ApiError } from '../../lib/api';
import { Coupon, PaginatedResult } from '../../types';

export function AdminCouponsPage() {
  const { showToast } = useToast();
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [form, setForm] = useState({
    code: '',
    type: 'percentage' as 'percentage' | 'fixed',
    value: '10',
    minOrderAmount: '0',
    expiresAt: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
  });
  const [saving, setSaving] = useState(false);

  const loadCoupons = async () => {
    try {
      const res = await apiRequest<PaginatedResult<Coupon>>('/coupons?limit=50');
      setCoupons(res.items);
    } catch {
      showToast('Failed to load coupons', 'error');
    }
  };

  useEffect(() => {
    loadCoupons();
  }, []);

  const createCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/coupons', {
        method: 'POST',
        body: {
          code: form.code.trim().toUpperCase(),
          type: form.type,
          value: Number(form.value),
          minOrderAmount: Number(form.minOrderAmount || 0),
          expiresAt: new Date(form.expiresAt).toISOString(),
        },
      });
      setForm((p) => ({ ...p, code: '' }));
      showToast('Coupon created', 'success');
      await loadCoupons();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to create coupon', 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (c: Coupon) => {
    try {
      await apiRequest(`/coupons/${c.id}`, {
        method: 'PATCH',
        body: { isActive: !c.isActive },
      });
      await loadCoupons();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Update failed', 'error');
    }
  };

  const deleteCoupon = async (id: string) => {
    try {
      await apiRequest(`/coupons/${id}`, { method: 'DELETE' });
      showToast('Coupon removed', 'info');
      await loadCoupons();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Delete failed', 'error');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">Promotions</p>
        <h1 className="font-display text-2xl font-semibold text-zinc-950 mt-1">Coupons</h1>
      </div>

      <form
        onSubmit={createCoupon}
        className="rounded-2xl border border-zinc-200 bg-white p-6 grid grid-cols-1 sm:grid-cols-5 gap-4 items-end"
      >
        <Input
          label="Code"
          required
          value={form.code}
          onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))}
          placeholder="NEXORA20"
        />
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-medium uppercase tracking-wider text-zinc-600">Type</label>
          <select
            value={form.type}
            onChange={(e) => setForm((p) => ({ ...p, type: e.target.value as 'percentage' | 'fixed' }))}
            className="h-11 rounded-xl border border-zinc-200 bg-white px-3 text-sm"
          >
            <option value="percentage">Percentage (%)</option>
            <option value="fixed">Fixed ($)</option>
          </select>
        </div>
        <Input
          label="Value"
          type="number"
          min="1"
          required
          value={form.value}
          onChange={(e) => setForm((p) => ({ ...p, value: e.target.value }))}
        />
        <Input
          label="Expires"
          type="date"
          required
          value={form.expiresAt}
          onChange={(e) => setForm((p) => ({ ...p, expiresAt: e.target.value }))}
        />
        <Button type="submit" loading={saving}>
          <Plus className="h-4 w-4" /> Create
        </Button>
      </form>

      <div className="rounded-2xl border border-zinc-200 bg-white overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500">
              <th className="py-3.5 px-4">Code</th>
              <th className="py-3.5 px-4">Discount</th>
              <th className="py-3.5 px-4">Used</th>
              <th className="py-3.5 px-4">Expires</th>
              <th className="py-3.5 px-4">Status</th>
              <th className="py-3.5 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {coupons.map((c) => (
              <tr key={c.id}>
                <td className="py-3.5 px-4 font-semibold text-zinc-950">{c.code}</td>
                <td className="py-3.5 px-4">
                  {c.type === 'percentage' ? `${c.value}%` : `$${c.value}`}
                </td>
                <td className="py-3.5 px-4 text-zinc-600">{c.usedCount}</td>
                <td className="py-3.5 px-4 text-zinc-500">
                  {new Date(c.expiresAt).toLocaleDateString()}
                </td>
                <td className="py-3.5 px-4">
                  <button
                    type="button"
                    onClick={() => toggleActive(c)}
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium cursor-pointer ${
                      c.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-zinc-100 text-zinc-500'
                    }`}
                  >
                    {c.isActive ? 'Active' : 'Paused'}
                  </button>
                </td>
                <td className="py-3.5 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => deleteCoupon(c.id)}
                    className="p-2 text-zinc-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

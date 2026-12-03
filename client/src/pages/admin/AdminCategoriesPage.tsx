import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Input } from '../../components/ui/Input';
import { useToast } from '../../context/ToastContext';
import { apiRequest, ApiError } from '../../lib/api';
import { Brand, Category, PaginatedResult } from '../../types';

export function AdminCategoriesPage() {
  const { showToast } = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);

  const [catName, setCatName] = useState('');
  const [catFile, setCatFile] = useState<File | null>(null);
  const [brandName, setBrandName] = useState('');
  const [brandFile, setBrandFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const [deleteItem, setDeleteItem] = useState<{ type: 'category' | 'brand'; id: string; name: string } | null>(null);

  const loadAll = async () => {
    try {
      const [c, b] = await Promise.all([
        apiRequest<PaginatedResult<Category>>('/categories?limit=50'),
        apiRequest<PaginatedResult<Brand>>('/brands?limit=50'),
      ]);
      setCategories(c.items);
      setBrands(b.items);
    } catch {
      showToast('Failed to load catalog taxonomy', 'error');
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const createCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('name', catName.trim());
      if (catFile) fd.append('image', catFile);
      await apiRequest('/categories', { method: 'POST', body: fd });
      setCatName('');
      setCatFile(null);
      showToast('Category created', 'success');
      await loadAll();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to create category', 'error');
    } finally {
      setSaving(false);
    }
  };

  const createBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!brandName.trim()) return;
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('name', brandName.trim());
      if (brandFile) fd.append('logo', brandFile);
      await apiRequest('/brands', { method: 'POST', body: fd });
      setBrandName('');
      setBrandFile(null);
      showToast('Brand created', 'success');
      await loadAll();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to create brand', 'error');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteItem) return;
    try {
      const endpoint =
        deleteItem.type === 'category'
          ? `/categories/${deleteItem.id}`
          : `/brands/${deleteItem.id}`;
      await apiRequest(endpoint, { method: 'DELETE' });
      showToast(`${deleteItem.name} deleted`, 'info');
      setDeleteItem(null);
      await loadAll();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Delete failed', 'error');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">Taxonomy</p>
        <h1 className="font-display text-2xl font-semibold text-zinc-950 mt-1">
          Categories &amp; Brands
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Categories */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 space-y-6">
          <h2 className="font-display text-lg font-semibold">Categories ({categories.length})</h2>
          <form onSubmit={createCategory} className="space-y-3 border-b border-zinc-100 pb-5">
            <Input
              label="New Category Name"
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="e.g. Audio & Acoustics"
            />
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setCatFile(e.target.files?.[0] ?? null)}
              className="block text-xs text-zinc-500 file:mr-3 file:rounded-full file:border-0 file:bg-zinc-100 file:px-3 file:py-1.5 file:text-xs file:font-medium"
            />
            <Button type="submit" size="sm" loading={saving}>
              <Plus className="h-4 w-4" /> Add Category
            </Button>
          </form>

          <div className="divide-y divide-zinc-100">
            {categories.map((cat) => (
              <div key={cat.id} className="py-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-lg bg-zinc-100 overflow-hidden">
                    {cat.image && <img src={cat.image} alt="" className="h-full w-full object-cover" />}
                  </div>
                  <span className="text-sm font-medium text-zinc-950">{cat.name}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setDeleteItem({ type: 'category', id: cat.id, name: cat.name })}
                  className="p-1.5 text-zinc-400 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Brands */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 space-y-6">
          <h2 className="font-display text-lg font-semibold">Brands ({brands.length})</h2>
          <form onSubmit={createBrand} className="space-y-3 border-b border-zinc-100 pb-5">
            <Input
              label="New Brand Name"
              required
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              placeholder="e.g. Sony, Braun, Apple"
            />
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setBrandFile(e.target.files?.[0] ?? null)}
              className="block text-xs text-zinc-500 file:mr-3 file:rounded-full file:border-0 file:bg-zinc-100 file:px-3 file:py-1.5 file:text-xs file:font-medium"
            />
            <Button type="submit" size="sm" loading={saving}>
              <Plus className="h-4 w-4" /> Add Brand
            </Button>
          </form>

          <div className="divide-y divide-zinc-100">
            {brands.map((b) => (
              <div key={b.id} className="py-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-lg bg-zinc-100 overflow-hidden">
                    {b.logo && <img src={b.logo} alt="" className="h-full w-full object-cover" />}
                  </div>
                  <span className="text-sm font-medium text-zinc-950">{b.name}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setDeleteItem({ type: 'brand', id: b.id, name: b.name })}
                  className="p-1.5 text-zinc-400 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteItem)}
        title={`Delete ${deleteItem?.type}?`}
        description={`Remove "${deleteItem?.name ?? ''}" permanently?`}
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteItem(null)}
      />
    </div>
  );
}

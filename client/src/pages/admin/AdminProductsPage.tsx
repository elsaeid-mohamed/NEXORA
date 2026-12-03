import React, { useEffect, useState } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Input } from '../../components/ui/Input';
import { useToast } from '../../context/ToastContext';
import { apiRequest, ApiError, buildQuery } from '../../lib/api';
import { Brand, Category, PaginatedResult, Product } from '../../types';

export function AdminProductsPage() {
  const { showToast } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: '',
    description: '',
    price: '',
    discountPercent: '0',
    stock: '10',
    category: '',
    brand: '',
    attributesText: '',
  });
  const [files, setFiles] = useState<FileList | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [prodRes, catRes, brandRes] = await Promise.all([
        apiRequest<PaginatedResult<Product>>(
          `/products${buildQuery({ search: search.trim(), limit: 50 })}`,
        ),
        apiRequest<PaginatedResult<Category>>('/categories?limit=50'),
        apiRequest<PaginatedResult<Brand>>('/brands?limit=50'),
      ]);
      setProducts(prodRes.items);
      setCategories(catRes.items);
      setBrands(brandRes.items);
    } catch {
      showToast('Failed to load products', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [search]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: '',
      description: '',
      price: '',
      discountPercent: '0',
      stock: '10',
      category: categories[0]?.id ?? '',
      brand: brands[0]?.id ?? '',
      attributesText: '',
    });
    setFiles(null);
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({
      name: p.name,
      description: p.description,
      price: String(p.price),
      discountPercent: String(p.discountPercent),
      stock: String(p.stock),
      category: p.category?.id ?? '',
      brand: p.brand?.id ?? '',
      attributesText: p.attributes.map((a) => `${a.name}: ${a.values.join(', ')}`).join('\n'),
    });
    setFiles(null);
    setModalOpen(true);
  };

  const parseAttributes = (text: string) => {
    return text
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [name, vals] = line.split(':');
        return {
          name: (name ?? '').trim(),
          values: (vals ?? '')
            .split(',')
            .map((v) => v.trim())
            .filter(Boolean),
        };
      })
      .filter((a) => a.name && a.values.length > 0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('name', form.name.trim());
      fd.append('description', form.description.trim());
      fd.append('price', form.price);
      fd.append('discountPercent', form.discountPercent || '0');
      fd.append('stock', form.stock);
      fd.append('category', form.category);
      fd.append('brand', form.brand);
      const attrs = parseAttributes(form.attributesText);
      if (attrs.length > 0) {
        fd.append('attributes', JSON.stringify(attrs));
      }
      if (files) {
        Array.from(files).forEach((file) => fd.append('images', file));
      }

      if (editing) {
        await apiRequest(`/products/${editing.id}`, { method: 'PATCH', body: fd });
        showToast('Product updated', 'success');
      } else {
        await apiRequest('/products', { method: 'POST', body: fd });
        showToast('Product created', 'success');
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Could not save product', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await apiRequest(`/products/${deleteTarget.id}`, { method: 'DELETE' });
      showToast('Product deleted', 'info');
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Delete failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">Catalog</p>
          <h1 className="font-display text-2xl font-semibold text-zinc-950 mt-1">Products</h1>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add Product
        </Button>
      </div>

      <div className="relative max-w-sm">
        <Search className="h-4 w-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search products..."
          className="h-10 w-full rounded-full border border-zinc-200 bg-white pl-10 pr-4 text-sm focus:border-zinc-950 focus:outline-none"
        />
      </div>

      <div className="rounded-2xl border border-zinc-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500">
                <th className="py-3.5 px-4">Product</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4">Price</th>
                <th className="py-3.5 px-4">Stock</th>
                <th className="py-3.5 px-4">Sold</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-zinc-500">
                    Loading products...
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-zinc-500">
                    No products found.
                  </td>
                </tr>
              ) : (
                products.map((p) => (
                  <tr key={p.id} className="hover:bg-zinc-50/70">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-lg bg-zinc-100 overflow-hidden shrink-0">
                          {p.images[0] && (
                            <img src={p.images[0]} alt="" className="h-full w-full object-cover" />
                          )}
                        </div>
                        <span className="font-medium text-zinc-950 line-clamp-1">{p.name}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-zinc-600">{p.category?.name ?? '—'}</td>
                    <td className="py-3.5 px-4">
                      <span className="font-medium text-zinc-950">${p.finalPrice.toFixed(2)}</span>
                      {p.discountPercent > 0 && (
                        <span className="ml-1.5 text-xs text-zinc-400">(-{p.discountPercent}%)</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          p.stock === 0
                            ? 'bg-rose-100 text-rose-700'
                            : p.stock <= 5
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-zinc-100 text-zinc-800'
                        }`}
                      >
                        {p.stock}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-zinc-600">{p.sold}</td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          className="p-2 rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-950 cursor-pointer"
                          aria-label="Edit product"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(p)}
                          className="p-2 rounded-lg text-zinc-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          aria-label="Delete product"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white p-6 sm:p-8 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-zinc-100">
              <h2 className="font-display text-xl font-semibold">
                {editing ? 'Edit Product' : 'Create Product'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-zinc-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <Input
                label="Product Name"
                required
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              />

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium uppercase tracking-wider text-zinc-600">
                  Description
                </label>
                <textarea
                  required
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  className="w-full rounded-xl border border-zinc-200 p-3 text-sm focus:border-zinc-950 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Input
                  label="Price ($)"
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={form.price}
                  onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
                />
                <Input
                  label="Discount (%)"
                  type="number"
                  min="0"
                  max="90"
                  value={form.discountPercent}
                  onChange={(e) => setForm((p) => ({ ...p, discountPercent: e.target.value }))}
                />
                <Input
                  label="Stock"
                  type="number"
                  min="0"
                  required
                  value={form.stock}
                  onChange={(e) => setForm((p) => ({ ...p, stock: e.target.value }))}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium uppercase tracking-wider text-zinc-600">
                    Category
                  </label>
                  <select
                    required
                    value={form.category}
                    onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                    className="h-11 rounded-xl border border-zinc-200 bg-white px-3 text-sm focus:border-zinc-950 focus:outline-none"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium uppercase tracking-wider text-zinc-600">
                    Brand
                  </label>
                  <select
                    required
                    value={form.brand}
                    onChange={(e) => setForm((p) => ({ ...p, brand: e.target.value }))}
                    className="h-11 rounded-xl border border-zinc-200 bg-white px-3 text-sm focus:border-zinc-950 focus:outline-none"
                  >
                    {brands.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium uppercase tracking-wider text-zinc-600">
                  Variants (one per line: Name: Val1, Val2)
                </label>
                <textarea
                  rows={2}
                  value={form.attributesText}
                  onChange={(e) => setForm((p) => ({ ...p, attributesText: e.target.value }))}
                  placeholder="Color: Black, Silver&#10;Size: S, M, L"
                  className="w-full rounded-xl border border-zinc-200 p-3 text-sm focus:border-zinc-950 focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium uppercase tracking-wider text-zinc-600">
                  Product Images {editing ? '(optional to replace)' : '(required, up to 5)'}
                </label>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  required={!editing}
                  onChange={(e) => setFiles(e.target.files)}
                  className="text-sm text-zinc-600 file:mr-4 file:rounded-full file:border-0 file:bg-zinc-100 file:px-4 file:py-2 file:text-xs file:font-medium file:text-zinc-950 hover:file:bg-zinc-200"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-zinc-100">
                <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" loading={saving}>
                  {editing ? 'Update Product' : 'Create Product'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete product?"
        description={`"${deleteTarget?.name ?? ''}" will be permanently removed from the catalog.`}
        confirmLabel="Delete"
        loading={saving}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

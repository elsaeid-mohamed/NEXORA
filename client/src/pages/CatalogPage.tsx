import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PackageSearch, SlidersHorizontal, X } from 'lucide-react';
import { ProductCard } from '../components/product/ProductCard';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { ProductCardSkeleton } from '../components/ui/Skeleton';
import { apiRequest, buildQuery } from '../lib/api';
import { Brand, Category, PaginatedResult, Product } from '../types';

export function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const search = searchParams.get('search') ?? '';
  const category = searchParams.get('category') ?? '';
  const brand = searchParams.get('brand') ?? '';
  const minPrice = searchParams.get('minPrice') ?? '';
  const maxPrice = searchParams.get('maxPrice') ?? '';
  const inStock = searchParams.get('inStock') === 'true';
  const sort = searchParams.get('sort') ?? 'newest';
  const page = Number(searchParams.get('page') ?? '1');

  useEffect(() => {
    Promise.all([
      apiRequest<PaginatedResult<Category>>('/categories?limit=50', { skipAuth: true }),
      apiRequest<PaginatedResult<Brand>>('/brands?limit=50', { skipAuth: true }),
    ])
      .then(([cats, brs]) => {
        setCategories(cats.items);
        setBrands(brs.items);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const qs = buildQuery({
      search,
      category,
      brand,
      minPrice,
      maxPrice,
      inStock: inStock ? 'true' : undefined,
      sort,
      page,
      limit: 12,
    });
    apiRequest<PaginatedResult<Product>>(`/products${qs}`, { skipAuth: true })
      .then((res) => {
        if (!active) return;
        setProducts(res.items);
        setTotal(res.total);
        setTotalPages(Math.max(1, res.totalPages));
      })
      .catch(() => {
        if (active) setProducts([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [search, category, brand, minPrice, maxPrice, inStock, sort, page]);

  const updateFilter = (key: string, value: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    if (key !== 'page') {
      next.set('page', '1');
    }
    setSearchParams(next);
  };

  const clearAllFilters = () => {
    setSearchParams({});
  };

  const FilterPanel = () => (
    <div className="space-y-8">
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-zinc-950 mb-3">
          Categories
        </h3>
        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => updateFilter('category', null)}
            className={`text-left text-sm py-1.5 px-2.5 rounded-lg transition-colors cursor-pointer ${
              !category ? 'bg-zinc-950 text-white font-medium' : 'text-zinc-600 hover:bg-zinc-100'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => updateFilter('category', cat.id)}
              className={`text-left text-sm py-1.5 px-2.5 rounded-lg transition-colors cursor-pointer ${
                category === cat.id
                  ? 'bg-zinc-950 text-white font-medium'
                  : 'text-zinc-600 hover:bg-zinc-100'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {brands.length > 0 && (
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-zinc-950 mb-3">
            Brands
          </h3>
          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => updateFilter('brand', null)}
              className={`text-left text-sm py-1.5 px-2.5 rounded-lg transition-colors cursor-pointer ${
                !brand ? 'bg-zinc-950 text-white font-medium' : 'text-zinc-600 hover:bg-zinc-100'
              }`}
            >
              All Brands
            </button>
            {brands.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => updateFilter('brand', b.id)}
                className={`text-left text-sm py-1.5 px-2.5 rounded-lg transition-colors cursor-pointer ${
                  brand === b.id
                    ? 'bg-zinc-950 text-white font-medium'
                    : 'text-zinc-600 hover:bg-zinc-100'
                }`}
              >
                {b.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <div>
        <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-zinc-950 mb-3">
          Price Range
        </h3>
        <div className="grid grid-cols-2 gap-2.5">
          <input
            type="number"
            min={0}
            placeholder="Min $"
            value={minPrice}
            onChange={(e) => updateFilter('minPrice', e.target.value || null)}
            className="h-10 rounded-xl border border-zinc-200 px-3 text-sm focus:border-zinc-950 focus:outline-none"
          />
          <input
            type="number"
            min={0}
            placeholder="Max $"
            value={maxPrice}
            onChange={(e) => updateFilter('maxPrice', e.target.value || null)}
            className="h-10 rounded-xl border border-zinc-200 px-3 text-sm focus:border-zinc-950 focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label className="flex items-center gap-2.5 cursor-pointer text-sm text-zinc-700">
          <input
            type="checkbox"
            checked={inStock}
            onChange={(e) => updateFilter('inStock', e.target.checked ? 'true' : null)}
            className="h-4 w-4 rounded border-zinc-300 accent-zinc-950"
          />
          In stock only
        </label>
      </div>

      {(category || brand || minPrice || maxPrice || inStock || search) && (
        <Button variant="outline" size="sm" onClick={clearAllFilters} className="w-full">
          Reset Filters
        </Button>
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-zinc-200">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">NEXORA Catalog</p>
          <h1 className="font-display text-3xl font-semibold text-zinc-950 mt-1">
            {search ? `Results for "${search}"` : 'All Products'}
          </h1>
          <p className="text-sm text-zinc-500 mt-1">{total} items available</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden inline-flex items-center gap-2 rounded-full border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-950"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters
          </button>

          <select
            value={sort}
            onChange={(e) => updateFilter('sort', e.target.value)}
            aria-label="Sort products"
            className="h-10 rounded-full border border-zinc-200 bg-white px-4 text-sm text-zinc-950 focus:border-zinc-950 focus:outline-none cursor-pointer"
          >
            <option value="newest">Newest Arrivals</option>
            <option value="popular">Best Selling</option>
            <option value="rating">Highest Rated</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <aside className="hidden lg:block lg:col-span-3">
          <FilterPanel />
        </aside>

        <div className="lg:col-span-9">
          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-5 sm:gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : products.length === 0 ? (
            <EmptyState
              icon={<PackageSearch className="h-6 w-6" />}
              title="No products match your filters"
              description="Try adjusting your search query, category, or price range."
              actionLabel="Clear Filters"
              onAction={clearAllFilters}
            />
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-5 sm:gap-6">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="mt-12 flex items-center justify-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => updateFilter('page', String(page - 1))}
                  >
                    Previous
                  </Button>
                  <span className="px-4 text-sm text-zinc-600">
                    Page {page} of {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= totalPages}
                    onClick={() => updateFilter('page', String(page + 1))}
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex justify-end">
          <div
            className="fixed inset-0 bg-zinc-950/40 backdrop-blur-xs"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative w-80 max-w-[85vw] bg-white h-full p-6 overflow-y-auto z-10 shadow-2xl">
            <div className="flex items-center justify-between pb-4 mb-6 border-b border-zinc-100">
              <h2 className="font-display text-lg font-semibold">Filters</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="p-1.5 rounded-lg hover:bg-zinc-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <FilterPanel />
          </div>
        </div>
      )}
    </div>
  );
}

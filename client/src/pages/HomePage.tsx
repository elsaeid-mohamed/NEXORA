import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, ShieldCheck, Sparkles, Truck } from 'lucide-react';
import { ProductCard } from '../components/product/ProductCard';
import { Button } from '../components/ui/Button';
import { ProductCardSkeleton } from '../components/ui/Skeleton';
import { useToast } from '../context/ToastContext';
import { apiRequest, ApiError } from '../lib/api';
import { Category, PaginatedResult, Product } from '../types';

export function HomePage() {
  const { showToast } = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [bestSellers, setBestSellers] = useState<Product[]>([]);
  const [newArrivals, setNewArrivals] = useState<Product[]>([]);
  const [trending, setTrending] = useState<Product[]>([]);
  const [specialOffers, setSpecialOffers] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);
  const [subscribed, setSubscribed] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      apiRequest<PaginatedResult<Category>>('/categories?limit=8', { skipAuth: true }),
      apiRequest<PaginatedResult<Product>>('/products?sort=popular&limit=4', { skipAuth: true }),
      apiRequest<PaginatedResult<Product>>('/products?sort=newest&limit=4', { skipAuth: true }),
      apiRequest<PaginatedResult<Product>>('/products?sort=rating&limit=4', { skipAuth: true }),
      apiRequest<PaginatedResult<Product>>('/products?sort=price_asc&limit=12', { skipAuth: true }),
    ])
      .then(([cats, popular, newest, rated, allForDeals]) => {
        if (!active) return;
        setCategories(cats.items);
        setBestSellers(popular.items);
        setNewArrivals(newest.items);
        setTrending(rated.items);
        setSpecialOffers(allForDeals.items.filter((p) => p.discountPercent > 0).slice(0, 4));
      })
      .catch(() => {
        // handled by empty states
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim() || subscribing) return;
    setSubscribing(true);
    try {
      await apiRequest('/newsletter/subscribe', {
        method: 'POST',
        body: { email: newsletterEmail.trim() },
        skipAuth: true,
      });
      setSubscribed(true);
      setNewsletterEmail('');
      showToast('Welcome to NEXORA. You are subscribed.', 'success');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Subscription failed', 'error');
    } finally {
      setSubscribing(false);
    }
  };

  return (
    <div className="flex flex-col">
      {/* Hero */}
      <section className="relative overflow-hidden bg-zinc-950 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20 sm:py-28 lg:py-36">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-6 animate-fade-in">
              <div className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/80 px-3.5 py-1.5 text-[11px] uppercase tracking-[0.2em] text-zinc-300">
                <Sparkles className="h-3.5 w-3.5" />
                Curated Global Marketplace
              </div>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight leading-[1.06]">
                Objects of clarity.
                <br />
                <span className="text-zinc-400">Shop Beyond Expectations.</span>
              </h1>
              <p className="max-w-xl text-base sm:text-lg text-zinc-400 leading-relaxed">
                Discover refined electronics, minimalist homeware, and everyday essentials from
                verified brands — delivered with precision.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link to="/catalog">
                  <Button
                    size="lg"
                    className="bg-white text-zinc-950 hover:bg-zinc-200 border-white"
                  >
                    Explore Collection
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/catalog?sort=popular">
                  <Button
                    size="lg"
                    variant="outline"
                    className="bg-transparent text-white border-zinc-700 hover:bg-zinc-900 hover:border-zinc-500"
                  >
                    View Best Sellers
                  </Button>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 hidden lg:block">
              <div className="relative aspect-[4/5] w-full overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-900">
                <img
                  src="https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1000&q=85"
                  alt="NEXORA Featured Minimalist Collection"
                  className="h-full w-full object-cover opacity-90"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/80 via-transparent to-transparent" />
                <div className="absolute bottom-6 left-6 right-6 flex items-end justify-between">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.2em] text-zinc-400">
                      Featured Drop
                    </p>
                    <p className="font-display text-lg font-medium text-white mt-1">
                      Monochrome Essentials
                    </p>
                  </div>
                  <Link
                    to="/catalog"
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-zinc-950 hover:scale-105 transition-transform"
                    aria-label="Shop featured collection"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Value Props */}
      <section className="border-b border-zinc-200 bg-zinc-50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-sm">
            <div className="flex items-center gap-3 text-zinc-700">
              <Truck className="h-5 w-5 text-zinc-950 shrink-0" />
              <span>Complimentary express shipping on orders over $150</span>
            </div>
            <div className="flex items-center gap-3 text-zinc-700">
              <ShieldCheck className="h-5 w-5 text-zinc-950 shrink-0" />
              <span>256-bit encrypted Stripe checkout &amp; buyer protection</span>
            </div>
            <div className="flex items-center gap-3 text-zinc-700">
              <Sparkles className="h-5 w-5 text-zinc-950 shrink-0" />
              <span>30-day effortless returns on all marketplace items</span>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Categories */}
      <section className="mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="flex items-end justify-between mb-8">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-zinc-400">Browse</p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-zinc-950 mt-1">
              Featured Categories
            </h2>
          </div>
          <Link
            to="/catalog"
            className="text-sm font-medium text-zinc-950 hover:underline underline-offset-4 inline-flex items-center gap-1"
          >
            All Categories <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {categories.slice(0, 8).map((cat) => (
            <Link
              key={cat.id}
              to={`/catalog?category=${cat.id}`}
              className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-100"
            >
              {cat.image ? (
                <img
                  src={cat.image}
                  alt={cat.name}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              ) : (
                <div className="h-full w-full bg-zinc-100" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/75 via-zinc-950/15 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-white">
                <span className="font-display text-base font-medium">{cat.name}</span>
                <ArrowRight className="h-4 w-4 opacity-0 -translate-x-2 transition-all group-hover:opacity-100 group-hover:translate-x-0" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Trending Products */}
      <ProductSection
        eyebrow="In Demand"
        title="Trending Now"
        linkTo="/catalog?sort=rating"
        products={trending}
        loading={loading}
      />

      {/* Editorial Promo Banner */}
      <section className="mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 py-8">
        <div className="overflow-hidden rounded-3xl bg-zinc-950 text-white grid grid-cols-1 lg:grid-cols-2">
          <div className="p-8 sm:p-12 lg:p-16 flex flex-col justify-center space-y-5">
            <span className="text-xs uppercase tracking-[0.2em] text-zinc-400">
              Seasonal Edit
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold leading-tight">
              Minimalist design for modern living.
            </h2>
            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed max-w-md">
              Save up to 30% on curated audio, desk accessories, and everyday carry essentials for
              a limited time.
            </p>
            <div className="pt-2">
              <Link to="/catalog?sort=price_asc">
                <Button className="bg-white text-zinc-950 hover:bg-zinc-200 border-white">
                  Shop Seasonal Offers
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
          <div className="aspect-[16/10] lg:aspect-auto bg-zinc-900">
            <img
              src="https://images.unsplash.com/photo-1491553895911-0055eca6402d?auto=format&fit=crop&w=1200&q=85"
              alt="NEXORA Seasonal Edit"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Best Sellers */}
      <ProductSection
        eyebrow="Customer Favorites"
        title="Best Sellers"
        linkTo="/catalog?sort=popular"
        products={bestSellers}
        loading={loading}
      />

      {/* Special Offers */}
      {(loading || specialOffers.length > 0) && (
        <ProductSection
          eyebrow="Limited Time"
          title="Special Offers"
          linkTo="/catalog"
          products={specialOffers}
          loading={loading}
        />
      )}

      {/* New Arrivals */}
      <ProductSection
        eyebrow="Just Landed"
        title="New Arrivals"
        linkTo="/catalog?sort=newest"
        products={newArrivals}
        loading={loading}
      />

      {/* Newsletter */}
      <section className="border-t border-zinc-200 bg-zinc-50">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20 text-center">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-zinc-400">
            NEXORA Dispatch
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-zinc-950 mt-2">
            Private access to new drops and member offers.
          </h2>
          <p className="mt-3 text-sm text-zinc-500">
            No clutter. Only curated releases and seasonal privileges.
          </p>

          {subscribed ? (
            <div className="mt-8 inline-flex items-center gap-2 rounded-full bg-zinc-950 px-5 py-3 text-sm font-medium text-white">
              <Check className="h-4 w-4 text-emerald-400" />
              You are on the NEXORA list.
            </div>
          ) : (
            <form
              onSubmit={handleSubscribe}
              className="mt-8 flex flex-col sm:flex-row items-center gap-3 max-w-md mx-auto"
            >
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Enter your email address"
                className="h-12 w-full rounded-full border border-zinc-300 bg-white px-5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-zinc-950 focus:outline-none"
              />
              <Button type="submit" size="lg" loading={subscribing} className="w-full sm:w-auto shrink-0">
                Subscribe
              </Button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}

function ProductSection({
  eyebrow,
  title,
  linkTo,
  products,
  loading,
}: {
  eyebrow: string;
  title: string;
  linkTo: string;
  products: Product[];
  loading: boolean;
}) {
  return (
    <section className="mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
      <div className="flex items-end justify-between mb-8">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-zinc-400">{eyebrow}</p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-zinc-950 mt-1">
            {title}
          </h2>
        </div>
        <Link
          to={linkTo}
          className="text-sm font-medium text-zinc-950 hover:underline underline-offset-4 inline-flex items-center gap-1"
        >
          View All <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
          : products.map((product) => <ProductCard key={product.id} product={product} />)}
      </div>
    </section>
  );
}

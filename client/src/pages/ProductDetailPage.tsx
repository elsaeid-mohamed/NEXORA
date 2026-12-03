import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Heart, Minus, Plus, ShoppingBag, Star } from 'lucide-react';
import { ProductCard } from '../components/product/ProductCard';
import { Button } from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { apiRequest, ApiError } from '../lib/api';
import { PaginatedResult, Product, Review } from '../types';

const RECENTLY_VIEWED_KEY = 'nexora_recently_viewed';

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { addToCart, toggleWishlist, wishlistIds } = useCart();
  const { showToast } = useToast();

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    setSelectedImage(0);
    setQuantity(1);

    Promise.all([
      apiRequest<Product>(`/products/${id}`, { skipAuth: true }),
      apiRequest<Product[]>(`/products/${id}/related`, { skipAuth: true }),
      apiRequest<PaginatedResult<Review>>(`/products/${id}/reviews?limit=20`, { skipAuth: true }),
    ])
      .then(([prod, rel, revs]) => {
        if (!active) return;
        setProduct(prod);
        setRelated(rel);
        setReviews(revs.items);

        const defaults: Record<string, string> = {};
        prod.attributes.forEach((attr) => {
          if (attr.values.length > 0) {
            defaults[attr.name] = attr.values[0];
          }
        });
        setSelectedOptions(defaults);

        // Update recently viewed
        try {
          const raw = localStorage.getItem(RECENTLY_VIEWED_KEY);
          const parsed = raw ? (JSON.parse(raw) as Product[]) : [];
          setRecentlyViewed(parsed.filter((item) => item.id !== prod.id).slice(0, 4));
          const updated = [prod, ...parsed.filter((item) => item.id !== prod.id)].slice(0, 6);
          localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(updated));
        } catch {
          // ignore storage errors
        }
      })
      .catch(() => {
        if (active) setProduct(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const handleAddToCart = async () => {
    if (!product || !product.inStock) return;
    setAdding(true);
    const options = Object.entries(selectedOptions).map(([name, value]) => ({ name, value }));
    await addToCart(product.id, quantity, options);
    setAdding(false);
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !reviewComment.trim()) return;
    setSubmittingReview(true);
    try {
      const created = await apiRequest<Review>(`/products/${id}/reviews`, {
        method: 'POST',
        body: { rating: reviewRating, comment: reviewComment.trim() },
      });
      setReviews((prev) => [created, ...prev]);
      setReviewComment('');
      showToast('Thank you for your review', 'success');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Could not post review', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 animate-pulse">
          <div className="aspect-[4/5] rounded-3xl bg-zinc-100" />
          <div className="space-y-4">
            <div className="h-4 w-24 rounded bg-zinc-100" />
            <div className="h-10 w-3/4 rounded bg-zinc-100" />
            <div className="h-6 w-32 rounded bg-zinc-100" />
            <div className="h-32 w-full rounded bg-zinc-100" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <h1 className="font-display text-2xl font-semibold">Product not found</h1>
        <p className="text-sm text-zinc-500 mt-2">This item may have been removed.</p>
        <Link to="/catalog" className="inline-block mt-6">
          <Button>Back to Catalog</Button>
        </Link>
      </div>
    );
  }

  const isSaved = wishlistIds.has(product.id);
  const hasDiscount = product.discountPercent > 0;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <nav className="mb-8 flex items-center gap-2 text-xs text-zinc-500">
        <Link to="/" className="hover:text-zinc-950">
          Home
        </Link>
        <span>/</span>
        <Link to="/catalog" className="hover:text-zinc-950">
          Catalog
        </Link>
        {product.category && (
          <>
            <span>/</span>
            <Link to={`/catalog?category=${product.category.id}`} className="hover:text-zinc-950">
              {product.category.name}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="text-zinc-950 truncate">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
        {/* Gallery */}
        <div className="lg:col-span-7 space-y-4">
          <div className="aspect-[4/5] w-full overflow-hidden rounded-3xl bg-zinc-100 border border-zinc-200/70">
            {product.images[selectedImage] ? (
              <img
                src={product.images[selectedImage]}
                alt={product.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-zinc-400">NEXORA</div>
            )}
          </div>
          {product.images.length > 1 && (
            <div className="grid grid-cols-5 gap-3">
              {product.images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImage(idx)}
                  className={`aspect-square overflow-hidden rounded-xl border-2 transition-all cursor-pointer ${
                    selectedImage === idx ? 'border-zinc-950' : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={img} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div className="lg:col-span-5 flex flex-col">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-400">
              {product.brand?.name ?? 'NEXORA'}
            </span>
            {product.ratingCount > 0 && (
              <span className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-800">
                <Star className="h-4 w-4 fill-zinc-950 text-zinc-950" />
                {product.ratingAverage.toFixed(1)}
                <span className="text-zinc-400 font-normal">({product.ratingCount})</span>
              </span>
            )}
          </div>

          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-zinc-950 mt-2">
            {product.name}
          </h1>

          <div className="mt-4 flex items-center gap-3">
            <span className="text-2xl font-semibold text-zinc-950">
              ${product.finalPrice.toFixed(2)}
            </span>
            {hasDiscount && (
              <>
                <span className="text-lg text-zinc-400 line-through">
                  ${product.price.toFixed(2)}
                </span>
                <span className="rounded-full bg-zinc-950 px-2.5 py-0.5 text-xs font-medium text-white">
                  Save {product.discountPercent}%
                </span>
              </>
            )}
          </div>

          <p className="mt-6 text-sm sm:text-base text-zinc-600 leading-relaxed whitespace-pre-line">
            {product.description}
          </p>

          <div className="mt-6 flex items-center gap-2 text-xs font-medium">
            <span
              className={`h-2 w-2 rounded-full ${
                product.inStock ? 'bg-emerald-500' : 'bg-rose-500'
              }`}
            />
            {product.inStock ? (
              <span className="text-zinc-700">{product.stock} units available</span>
            ) : (
              <span className="text-rose-600">Currently out of stock</span>
            )}
          </div>

          {/* Variants */}
          {product.attributes.length > 0 && (
            <div className="mt-8 space-y-5 border-t border-zinc-200 pt-6">
              {product.attributes.map((attr) => (
                <div key={attr.name}>
                  <span className="text-xs font-semibold uppercase tracking-wider text-zinc-700">
                    {attr.name}: <span className="text-zinc-950">{selectedOptions[attr.name]}</span>
                  </span>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {attr.values.map((val) => {
                      const active = selectedOptions[attr.name] === val;
                      return (
                        <button
                          key={val}
                          type="button"
                          onClick={() =>
                            setSelectedOptions((prev) => ({ ...prev, [attr.name]: val }))
                          }
                          className={`rounded-full border px-4 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                            active
                              ? 'border-zinc-950 bg-zinc-950 text-white'
                              : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400'
                          }`}
                        >
                          {val}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Actions */}
          <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-zinc-200 pt-6">
            <div className="inline-flex h-12 items-center rounded-full border border-zinc-200 px-2">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="p-2 text-zinc-600 hover:text-zinc-950 cursor-pointer"
                aria-label="Decrease quantity"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-8 text-center text-sm font-medium">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(product.stock || 1, q + 1))}
                className="p-2 text-zinc-600 hover:text-zinc-950 cursor-pointer"
                aria-label="Increase quantity"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <Button
              size="lg"
              className="flex-1"
              disabled={!product.inStock}
              loading={adding}
              onClick={handleAddToCart}
            >
              <ShoppingBag className="h-4 w-4" />
              {product.inStock ? 'Add to Bag' : 'Out of Stock'}
            </Button>

            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              className="flex h-12 w-12 items-center justify-center rounded-full border border-zinc-200 text-zinc-700 hover:border-zinc-950 hover:text-zinc-950 transition-colors cursor-pointer"
              aria-label="Toggle wishlist"
            >
              <Heart className={`h-5 w-5 ${isSaved ? 'fill-zinc-950 text-zinc-950' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {/* Reviews */}
      <section className="mt-20 border-t border-zinc-200 pt-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5">
            <h2 className="font-display text-2xl font-semibold text-zinc-950">Customer Reviews</h2>
            <p className="text-sm text-zinc-500 mt-1">
              {product.ratingCount > 0
                ? `${product.ratingAverage.toFixed(1)} out of 5 based on ${product.ratingCount} reviews`
                : 'Be the first to share your experience with this product.'}
            </p>

            {user ? (
              <form onSubmit={handleReviewSubmit} className="mt-6 space-y-4 rounded-2xl border border-zinc-200 p-5">
                <h3 className="text-sm font-semibold text-zinc-950">Write a Review</h3>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      className="p-1 cursor-pointer"
                      aria-label={`Rate ${star} stars`}
                    >
                      <Star
                        className={`h-5 w-5 ${
                          star <= reviewRating ? 'fill-zinc-950 text-zinc-950' : 'text-zinc-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <textarea
                  required
                  rows={3}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share details on quality, fit, or performance..."
                  className="w-full rounded-xl border border-zinc-200 p-3 text-sm focus:border-zinc-950 focus:outline-none"
                />
                <Button type="submit" size="sm" loading={submittingReview}>
                  Submit Review
                </Button>
              </form>
            ) : (
              <div className="mt-6 rounded-2xl border border-zinc-200 bg-zinc-50 p-5 text-sm text-zinc-600">
                <Link to="/login" className="font-medium text-zinc-950 underline underline-offset-4">
                  Sign in
                </Link>{' '}
                to leave a verified customer review.
              </div>
            )}
          </div>

          <div className="lg:col-span-7 space-y-5">
            {reviews.length === 0 ? (
              <p className="text-sm text-zinc-500 py-8">No reviews yet.</p>
            ) : (
              reviews.map((rev) => (
                <div key={rev.id} className="border-b border-zinc-100 pb-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-zinc-950">
                        {rev.user ? `${rev.user.firstName} ${rev.user.lastName}` : 'Verified Buyer'}
                      </span>
                      <span className="text-xs text-zinc-400">
                        {new Date(rev.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="h-3.5 w-3.5 fill-zinc-950 text-zinc-950" />
                      ))}
                    </div>
                  </div>
                  <p className="mt-2 text-sm text-zinc-600 leading-relaxed">{rev.comment}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-20 border-t border-zinc-200 pt-14">
          <h2 className="font-display text-2xl font-semibold text-zinc-950 mb-8">
            Related Products
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed */}
      {recentlyViewed.length > 0 && (
        <section className="mt-20 border-t border-zinc-200 pt-14">
          <h2 className="font-display text-2xl font-semibold text-zinc-950 mb-8">
            Recently Viewed
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
            {recentlyViewed.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

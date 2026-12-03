import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Star } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { Product } from '../../types';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addToCart, toggleWishlist, wishlistIds } = useCart();
  const [adding, setAdding] = useState(false);
  const isSaved = wishlistIds.has(product.id);
  const hasDiscount = product.discountPercent > 0;
  const image = product.images[0];

  const handleAdd = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!product.inStock || adding) return;
    setAdding(true);
    const defaultOptions = product.attributes
      .filter((attr) => attr.values.length > 0)
      .map((attr) => ({ name: attr.name, value: attr.values[0] }));
    await addToCart(product.id, 1, defaultOptions);
    setAdding(false);
  };

  const handleWishlist = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    await toggleWishlist(product.id);
  };

  return (
    <Link to={`/products/${product.id}`} className="group flex flex-col">
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl bg-zinc-100">
        {image ? (
          <img
            src={image}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs uppercase tracking-widest text-zinc-400">
            NEXORA
          </div>
        )}

        <div className="absolute top-3 left-3 flex flex-col gap-1.5">
          {hasDiscount && (
            <span className="rounded-full bg-zinc-950 px-2.5 py-1 text-[11px] font-medium text-white">
              -{product.discountPercent}%
            </span>
          )}
          {!product.inStock && (
            <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-medium text-zinc-700 backdrop-blur-xs">
              Sold Out
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleWishlist}
          aria-label={isSaved ? 'Remove from wishlist' : 'Add to wishlist'}
          className={`absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 backdrop-blur-xs transition-all duration-200 hover:scale-105 ${
            isSaved ? 'text-zinc-950' : 'text-zinc-500 hover:text-zinc-950'
          }`}
        >
          <Heart className={`h-4 w-4 ${isSaved ? 'fill-zinc-950' : ''}`} />
        </button>

        {product.inStock && (
          <div className="absolute inset-x-3 bottom-3 translate-y-2 opacity-0 transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100">
            <button
              type="button"
              onClick={handleAdd}
              disabled={adding}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-full bg-zinc-950/95 text-xs font-medium text-white backdrop-blur-xs transition-colors hover:bg-zinc-800 cursor-pointer disabled:opacity-60"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              {adding ? 'Adding...' : 'Quick Add'}
            </button>
          </div>
        )}
      </div>

      <div className="mt-3.5 flex flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-400 truncate">
            {product.brand?.name ?? product.category?.name ?? 'NEXORA'}
          </span>
          {product.ratingCount > 0 && (
            <span className="inline-flex items-center gap-1 text-xs text-zinc-600">
              <Star className="h-3 w-3 fill-zinc-950 text-zinc-950" />
              {product.ratingAverage.toFixed(1)}
            </span>
          )}
        </div>
        <h3 className="text-sm font-medium text-zinc-950 line-clamp-1 group-hover:underline underline-offset-4">
          {product.name}
        </h3>
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-zinc-950">
            ${product.finalPrice.toFixed(2)}
          </span>
          {hasDiscount && (
            <span className="text-xs text-zinc-400 line-through">${product.price.toFixed(2)}</span>
          )}
        </div>
      </div>
    </Link>
  );
}

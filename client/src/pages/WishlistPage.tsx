import { Heart } from 'lucide-react';
import { ProductCard } from '../components/product/ProductCard';
import { EmptyState } from '../components/ui/EmptyState';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export function WishlistPage() {
  const { user } = useAuth();
  const { wishlist } = useCart();

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20">
        <EmptyState
          icon={<Heart className="h-6 w-6" />}
          title="Sign in to view your wishlist"
          description="Save your favorite NEXORA pieces and access them from any device."
          actionLabel="Sign In"
          actionTo="/login?redirect=/wishlist"
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="border-b border-zinc-200 pb-6 mb-10">
        <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">Saved Items</p>
        <h1 className="font-display text-3xl font-semibold text-zinc-950 mt-1">
          Wishlist ({wishlist.length})
        </h1>
      </div>

      {wishlist.length === 0 ? (
        <EmptyState
          icon={<Heart className="h-6 w-6" />}
          title="Your wishlist is empty"
          description="Tap the heart icon on any product to save it here for later."
          actionLabel="Discover Products"
          actionTo="/catalog"
        />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5 sm:gap-6">
          {wishlist.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}

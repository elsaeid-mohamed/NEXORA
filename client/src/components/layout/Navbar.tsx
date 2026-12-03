import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Heart,
  LayoutDashboard,
  Menu,
  Search,
  ShoppingBag,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { apiRequest } from '../../lib/api';
import { Category, PaginatedResult } from '../../types';
import { Logo } from '../ui/Logo';

export function Navbar() {
  const { user } = useAuth();
  const { cart, wishlist } = useCart();
  const navigate = useNavigate();

  const [categories, setCategories] = useState<Category[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  useEffect(() => {
    apiRequest<PaginatedResult<Category>>('/categories?limit=6', { skipAuth: true })
      .then((res) => setCategories(res.items))
      .catch(() => setCategories([]));
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    navigate(q ? `/catalog?search=${encodeURIComponent(q)}` : '/catalog');
    setMobileSearchOpen(false);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-zinc-200/80 bg-white/90 backdrop-blur-md">
      <div className="bg-zinc-950 text-white text-[11px] tracking-[0.16em] uppercase py-2 text-center px-4">
        Shop Beyond Expectations · Complimentary Express Shipping Over $150
      </div>

      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="lg:hidden rounded-lg p-2 text-zinc-700 hover:bg-zinc-100"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Link to="/" aria-label="NEXORA Home">
            <Logo />
          </Link>
        </div>

        <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-zinc-600">
          <Link to="/catalog" className="hover:text-zinc-950 transition-colors">
            Shop All
          </Link>
          {categories.slice(0, 4).map((cat) => (
            <Link
              key={cat.id}
              to={`/catalog?category=${cat.id}`}
              className="hover:text-zinc-950 transition-colors whitespace-nowrap"
            >
              {cat.name}
            </Link>
          ))}
          <Link to="/catalog?sort=popular" className="hover:text-zinc-950 transition-colors">
            Best Sellers
          </Link>
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2.5">
          <form onSubmit={handleSearch} className="hidden md:flex items-center relative">
            <Search className="h-4 w-4 text-zinc-400 absolute left-3.5 pointer-events-none" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search products..."
              aria-label="Search products"
              className="h-9 w-52 lg:w-64 rounded-full border border-zinc-200 bg-zinc-50 pl-9 pr-4 text-xs text-zinc-950 placeholder:text-zinc-400 focus:border-zinc-950 focus:bg-white focus:outline-none transition-all"
            />
          </form>

          <button
            type="button"
            onClick={() => setMobileSearchOpen((prev) => !prev)}
            className="md:hidden rounded-full p-2 text-zinc-700 hover:bg-zinc-100"
            aria-label="Toggle search"
          >
            <Search className="h-5 w-5" />
          </button>

          {user?.role === 'admin' && (
            <Link
              to="/admin"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-950 hover:bg-zinc-100 transition-colors"
            >
              <LayoutDashboard className="h-3.5 w-3.5" />
              Admin
            </Link>
          )}

          <Link
            to={user ? '/account' : '/login'}
            className="rounded-full p-2 text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 transition-colors"
            aria-label={user ? 'Account' : 'Sign in'}
          >
            <UserIcon className="h-5 w-5" />
          </Link>

          <Link
            to="/wishlist"
            className="relative rounded-full p-2 text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 transition-colors"
            aria-label="Wishlist"
          >
            <Heart className="h-5 w-5" />
            {wishlist.length > 0 && (
              <span className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-zinc-950 px-1 text-[10px] font-semibold text-white">
                {wishlist.length}
              </span>
            )}
          </Link>

          <Link
            to="/cart"
            className="relative rounded-full p-2 text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 transition-colors"
            aria-label="Shopping bag"
          >
            <ShoppingBag className="h-5 w-5" />
            {cart.itemCount > 0 && (
              <span className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-zinc-950 px-1 text-[10px] font-semibold text-white">
                {cart.itemCount}
              </span>
            )}
          </Link>
        </div>
      </div>

      {mobileSearchOpen && (
        <div className="md:hidden border-t border-zinc-100 px-4 py-3 bg-white">
          <form onSubmit={handleSearch} className="relative flex items-center">
            <Search className="h-4 w-4 text-zinc-400 absolute left-3.5" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search NEXORA catalog..."
              className="h-10 w-full rounded-full border border-zinc-200 bg-zinc-50 pl-10 pr-4 text-sm focus:border-zinc-950 focus:bg-white focus:outline-none"
              autoFocus
            />
          </form>
        </div>
      )}

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-zinc-950/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] bg-white h-full shadow-2xl flex flex-col p-6 z-10 animate-fade-in">
            <div className="flex items-center justify-between pb-6 border-b border-zinc-100">
              <Logo />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex flex-col gap-1 py-6 text-sm font-medium text-zinc-800 overflow-y-auto">
              <Link
                to="/catalog"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2.5 hover:bg-zinc-100"
              >
                Shop All Products
              </Link>
              <Link
                to="/catalog?sort=popular"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2.5 hover:bg-zinc-100"
              >
                Best Sellers
              </Link>
              <Link
                to="/catalog?sort=newest"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2.5 hover:bg-zinc-100"
              >
                New Arrivals
              </Link>
              <div className="my-2 border-t border-zinc-100" />
              <span className="px-3 py-1 text-[11px] uppercase tracking-wider text-zinc-400">
                Categories
              </span>
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  to={`/catalog?category=${cat.id}`}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl px-3 py-2.5 hover:bg-zinc-100"
                >
                  {cat.name}
                </Link>
              ))}
              <div className="my-2 border-t border-zinc-100" />
              {user?.role === 'admin' && (
                <Link
                  to="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl px-3 py-2.5 bg-zinc-950 text-white"
                >
                  Admin Dashboard
                </Link>
              )}
              <Link
                to={user ? '/account' : '/login'}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2.5 hover:bg-zinc-100"
              >
                {user ? `Account (${user.firstName})` : 'Sign In / Register'}
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  ArrowLeft,
  Boxes,
  FolderTree,
  LayoutDashboard,
  Menu,
  Package,
  ShoppingCart,
  Tag,
  Users,
  X,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Logo } from '../../components/ui/Logo';
import { useAuth } from '../../context/AuthContext';

const navItems = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Products', icon: Package, end: false },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingCart, end: false },
  { to: '/admin/customers', label: 'Customers', icon: Users, end: false },
  { to: '/admin/categories', label: 'Categories & Brands', icon: FolderTree, end: false },
  { to: '/admin/inventory', label: 'Inventory', icon: Boxes, end: false },
  { to: '/admin/coupons', label: 'Coupons', icon: Tag, end: false },
];

export function AdminLayout() {
  const { user, isLoading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-zinc-500">
        Verifying admin session...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-4 text-center">
        <Logo />
        <h1 className="font-display text-2xl font-semibold text-zinc-950 mt-6">
          Admin Authentication Required
        </h1>
        <p className="text-sm text-zinc-500 mt-2 max-w-sm">
          Please sign in with an administrator account to access the NEXORA control center.
        </p>
        <Link to="/login?redirect=/admin" className="mt-6">
          <Button>Sign In</Button>
        </Link>
      </div>
    );
  }

  if (user.role !== 'admin') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-4 text-center">
        <Logo />
        <h1 className="font-display text-2xl font-semibold text-zinc-950 mt-6">
          Access Restricted
        </h1>
        <p className="text-sm text-zinc-500 mt-2 max-w-sm">
          Your account ({user.email}) does not have administrator permissions.
        </p>
        <Link to="/" className="mt-6">
          <Button variant="outline">Return to Storefront</Button>
        </Link>
      </div>
    );
  }

  const NavContent = () => (
    <div className="flex h-full flex-col justify-between p-5">
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <Link to="/admin">
            <Logo />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg hover:bg-zinc-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-zinc-950 text-white'
                      : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-zinc-200 pt-4 space-y-3">
        <div className="px-2">
          <p className="text-xs font-medium text-zinc-950">
            {user.firstName} {user.lastName}
          </p>
          <p className="text-[11px] text-zinc-500 truncate">{user.email}</p>
        </div>
        <Link
          to="/"
          className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Storefront
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-zinc-50 flex">
      <aside className="hidden lg:block w-64 shrink-0 border-r border-zinc-200 bg-white sticky top-0 h-screen">
        <NavContent />
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-zinc-950/40 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-64 bg-white h-full z-10 shadow-2xl">
            <NavContent />
          </aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between border-b border-zinc-200 bg-white px-4 h-14">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="p-2 rounded-lg text-zinc-700 hover:bg-zinc-100"
            aria-label="Open admin menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="font-display text-sm font-semibold tracking-wider">NEXORA ADMIN</span>
          <Link to="/" className="text-xs text-zinc-500">
            Store
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

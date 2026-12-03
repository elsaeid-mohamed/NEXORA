import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Heart, LogOut, MapPin, Package, Plus, Trash2, User as UserIcon } from 'lucide-react';
import { ProductCard } from '../components/product/ProductCard';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Input } from '../components/ui/Input';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { apiRequest, ApiError } from '../lib/api';
import { Order, PaginatedResult } from '../types';

type Tab = 'profile' | 'addresses' | 'orders' | 'wishlist';

export function AccountPage() {
  const { user, isLoading, logout, refreshProfile } = useAuth();
  const { wishlist } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = (searchParams.get('tab') as Tab) || 'profile';

  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const [profileForm, setProfileForm] = useState({ firstName: '', lastName: '', phone: '' });
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwordForm, setPasswordForm] = useState({
    oldPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPassword, setSavingPassword] = useState(false);

  const [addressForm, setAddressForm] = useState({
    label: 'Home',
    fullName: '',
    phone: '',
    addressLine: '',
    city: '',
    country: 'United States',
    postalCode: '',
  });
  const [savingAddress, setSavingAddress] = useState(false);

  useEffect(() => {
    if (!isLoading && !user) {
      navigate('/login?redirect=/account');
    }
  }, [isLoading, user, navigate]);

  useEffect(() => {
    if (user) {
      setProfileForm({
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
      });
      apiRequest<PaginatedResult<Order>>('/orders?limit=20')
        .then((res) => setOrders(res.items))
        .catch(() => setOrders([]));
    }
  }, [user]);

  if (isLoading || !user) {
    return <div className="mx-auto max-w-5xl px-4 py-20 text-sm text-zinc-500">Loading...</div>;
  }

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await apiRequest('/users/profile', { method: 'PATCH', body: profileForm });
      await refreshProfile();
      showToast('Profile updated', 'success');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Update failed', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      showToast('New passwords do not match', 'error');
      return;
    }
    setSavingPassword(true);
    try {
      await apiRequest('/users/change-password', { method: 'PATCH', body: passwordForm });
      setPasswordForm({ oldPassword: '', newPassword: '', confirmPassword: '' });
      showToast('Password updated', 'success');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Could not update password', 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAddress(true);
    try {
      await apiRequest('/users/addresses', { method: 'POST', body: addressForm });
      await refreshProfile();
      setAddressForm({
        label: 'Home',
        fullName: '',
        phone: '',
        addressLine: '',
        city: '',
        country: 'United States',
        postalCode: '',
      });
      showToast('Address saved', 'success');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Could not save address', 'error');
    } finally {
      setSavingAddress(false);
    }
  };

  const handleDeleteAddress = async (addressId: string) => {
    try {
      await apiRequest(`/users/addresses/${addressId}`, { method: 'DELETE' });
      await refreshProfile();
      showToast('Address removed', 'info');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Could not remove address', 'error');
    }
  };

  const handleCancelOrder = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      const updated = await apiRequest<Order>(`/orders/${cancelTarget.id}/cancel`, {
        method: 'POST',
        body: { reason: 'Cancelled by customer' },
      });
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
      if (selectedOrder?.id === updated.id) setSelectedOrder(updated);
      showToast('Order cancelled', 'info');
      setCancelTarget(null);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Could not cancel order', 'error');
    } finally {
      setCancelling(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'profile', label: 'Personal Info', icon: <UserIcon className="h-4 w-4" /> },
    { id: 'addresses', label: 'Saved Addresses', icon: <MapPin className="h-4 w-4" /> },
    { id: 'orders', label: 'Orders', icon: <Package className="h-4 w-4" /> },
    { id: 'wishlist', label: 'Wishlist', icon: <Heart className="h-4 w-4" /> },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-zinc-200 pb-6 mb-10">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">Customer Account</p>
          <h1 className="font-display text-3xl font-semibold text-zinc-950 mt-1">
            {user.firstName} {user.lastName}
          </h1>
          <p className="text-sm text-zinc-500 mt-1">{user.email}</p>
        </div>
        <div className="flex items-center gap-3">
          {user.role === 'admin' && (
            <Link to="/admin">
              <Button size="sm" variant="outline">
                Admin Dashboard
              </Button>
            </Link>
          )}
          <Button size="sm" variant="outline" onClick={handleLogout}>
            <LogOut className="h-4 w-4" />
            Sign Out
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <aside className="lg:col-span-3 flex lg:flex-col gap-1.5 overflow-x-auto no-scrollbar pb-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSearchParams({ tab: tab.id })}
              className={`flex items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-zinc-950 text-white'
                  : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </aside>

        <div className="lg:col-span-9">
          {activeTab === 'profile' && (
            <div className="space-y-8">
              <form
                onSubmit={handleUpdateProfile}
                className="rounded-3xl border border-zinc-200 p-6 sm:p-8 space-y-5"
              >
                <h2 className="font-display text-lg font-semibold text-zinc-950">
                  Personal Information
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="First Name"
                    required
                    value={profileForm.firstName}
                    onChange={(e) => setProfileForm((p) => ({ ...p, firstName: e.target.value }))}
                  />
                  <Input
                    label="Last Name"
                    required
                    value={profileForm.lastName}
                    onChange={(e) => setProfileForm((p) => ({ ...p, lastName: e.target.value }))}
                  />
                </div>
                <Input
                  label="Phone Number"
                  required
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
                />
                <Button type="submit" loading={savingProfile}>
                  Save Changes
                </Button>
              </form>

              <form
                onSubmit={handleChangePassword}
                className="rounded-3xl border border-zinc-200 p-6 sm:p-8 space-y-5"
              >
                <h2 className="font-display text-lg font-semibold text-zinc-950">
                  Security &amp; Password
                </h2>
                <Input
                  label="Current Password"
                  type="password"
                  required
                  value={passwordForm.oldPassword}
                  onChange={(e) =>
                    setPasswordForm((p) => ({ ...p, oldPassword: e.target.value }))
                  }
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="New Password"
                    type="password"
                    required
                    value={passwordForm.newPassword}
                    onChange={(e) =>
                      setPasswordForm((p) => ({ ...p, newPassword: e.target.value }))
                    }
                  />
                  <Input
                    label="Confirm New Password"
                    type="password"
                    required
                    value={passwordForm.confirmPassword}
                    onChange={(e) =>
                      setPasswordForm((p) => ({ ...p, confirmPassword: e.target.value }))
                    }
                  />
                </div>
                <Button type="submit" variant="outline" loading={savingPassword}>
                  Update Password
                </Button>
              </form>
            </div>
          )}

          {activeTab === 'addresses' && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {(user.savedAddresses ?? []).map((addr) => (
                  <div
                    key={addr.id}
                    className="rounded-2xl border border-zinc-200 p-5 flex items-start justify-between gap-4"
                  >
                    <div>
                      <span className="text-xs font-semibold uppercase tracking-wider text-zinc-950">
                        {addr.label}
                      </span>
                      <p className="text-sm font-medium text-zinc-800 mt-1">{addr.fullName}</p>
                      <p className="text-xs text-zinc-500 mt-0.5">{addr.phone}</p>
                      <p className="text-xs text-zinc-500 mt-1">
                        {addr.addressLine}, {addr.city}, {addr.country} {addr.postalCode}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteAddress(addr.id)}
                      className="p-1.5 text-zinc-400 hover:text-rose-600 cursor-pointer"
                      aria-label="Remove address"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>

              <form
                onSubmit={handleAddAddress}
                className="rounded-3xl border border-zinc-200 p-6 sm:p-8 space-y-4"
              >
                <h2 className="font-display text-lg font-semibold text-zinc-950">
                  Add New Address
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <Input
                    label="Label"
                    required
                    value={addressForm.label}
                    onChange={(e) => setAddressForm((p) => ({ ...p, label: e.target.value }))}
                  />
                  <Input
                    label="Full Name"
                    required
                    value={addressForm.fullName}
                    onChange={(e) => setAddressForm((p) => ({ ...p, fullName: e.target.value }))}
                  />
                  <Input
                    label="Phone"
                    required
                    value={addressForm.phone}
                    onChange={(e) => setAddressForm((p) => ({ ...p, phone: e.target.value }))}
                  />
                </div>
                <Input
                  label="Street Address"
                  required
                  value={addressForm.addressLine}
                  onChange={(e) => setAddressForm((p) => ({ ...p, addressLine: e.target.value }))}
                />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <Input
                    label="City"
                    required
                    value={addressForm.city}
                    onChange={(e) => setAddressForm((p) => ({ ...p, city: e.target.value }))}
                  />
                  <Input
                    label="Country"
                    required
                    value={addressForm.country}
                    onChange={(e) => setAddressForm((p) => ({ ...p, country: e.target.value }))}
                  />
                  <Input
                    label="Postal Code"
                    value={addressForm.postalCode}
                    onChange={(e) => setAddressForm((p) => ({ ...p, postalCode: e.target.value }))}
                  />
                </div>
                <Button type="submit" loading={savingAddress}>
                  <Plus className="h-4 w-4" />
                  Save Address
                </Button>
              </form>
            </div>
          )}

          {activeTab === 'orders' && (
            <div className="space-y-5">
              {orders.length === 0 ? (
                <EmptyState
                  icon={<Package className="h-6 w-6" />}
                  title="No orders yet"
                  description="When you place an order, you can track its delivery status right here."
                  actionLabel="Start Shopping"
                  actionTo="/catalog"
                />
              ) : (
                orders.map((order) => (
                  <div
                    key={order.id}
                    className="rounded-2xl border border-zinc-200 p-5 sm:p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <p className="font-display font-semibold text-zinc-950">
                          {order.orderNumber}
                        </p>
                        <p className="text-xs text-zinc-500 mt-0.5">
                          {new Date(order.createdAt).toLocaleDateString()} · {order.items.length}{' '}
                          item(s)
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="rounded-full bg-zinc-100 px-3 py-1 text-xs font-medium capitalize text-zinc-900">
                          {order.status}
                        </span>
                        <span className="font-semibold text-zinc-950">
                          ${order.total.toFixed(2)}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-zinc-100">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedOrder(selectedOrder?.id === order.id ? null : order)
                        }
                        className="text-xs font-medium text-zinc-950 hover:underline underline-offset-4 cursor-pointer"
                      >
                        {selectedOrder?.id === order.id ? 'Hide Tracking & Details' : 'Track & View Details'}
                      </button>

                      {['pending', 'confirmed'].includes(order.status) && (
                        <button
                          type="button"
                          onClick={() => setCancelTarget(order)}
                          className="text-xs font-medium text-rose-600 hover:underline cursor-pointer"
                        >
                          Cancel Order
                        </button>
                      )}
                    </div>

                    {selectedOrder?.id === order.id && (
                      <div className="mt-4 rounded-2xl bg-zinc-50 p-4 sm:p-5 space-y-4 text-sm">
                        <div className="space-y-2">
                          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                            Tracking Timeline
                          </p>
                          <div className="flex flex-wrap gap-3">
                            {order.statusHistory.map((step, idx) => (
                              <div
                                key={idx}
                                className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs"
                              >
                                <span className="font-semibold capitalize text-zinc-950">
                                  {step.status}
                                </span>
                                <span className="block text-zinc-400">
                                  {new Date(step.at).toLocaleString()}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                        <div className="space-y-2 border-t border-zinc-200 pt-3">
                          {order.items.map((item, idx) => (
                            <div key={idx} className="flex justify-between text-xs">
                              <span className="text-zinc-700">
                                {item.name} &times; {item.quantity}
                              </span>
                              <span className="font-medium text-zinc-950">
                                ${item.lineTotal.toFixed(2)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'wishlist' && (
            <div>
              {wishlist.length === 0 ? (
                <EmptyState
                  icon={<Heart className="h-6 w-6" />}
                  title="Your wishlist is empty"
                  description="Save products while browsing to view them here."
                  actionLabel="Browse Products"
                  actionTo="/catalog"
                />
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-5">
                  {wishlist.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel this order?"
        description={`Order ${cancelTarget?.orderNumber ?? ''} will be cancelled and any paid amount will be refunded.`}
        confirmLabel="Cancel Order"
        loading={cancelling}
        onConfirm={handleCancelOrder}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}

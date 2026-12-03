export type Role = 'customer' | 'seller' | 'admin';

export interface SavedAddress {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  addressLine: string;
  city: string;
  country: string;
  postalCode?: string;
  isDefault?: boolean;
}

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: Role;
  isEmailConfirmed: boolean;
  profileImage?: { url: string; publicId: string } | null;
  savedAddresses?: SavedAddress[];
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  image?: string | null;
  createdAt?: string;
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
  logo?: string | null;
  createdAt?: string;
}

export interface ProductAttribute {
  name: string;
  values: string[];
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  discountPercent: number;
  finalPrice: number;
  stock: number;
  inStock: boolean;
  sold: number;
  images: string[];
  attributes: ProductAttribute[];
  category: { id: string; name: string; slug: string } | null;
  brand: { id: string; name: string; slug: string; logo?: string | null } | null;
  seller: { id: string; firstName: string; lastName: string } | null;
  ratingAverage: number;
  ratingCount: number;
  createdAt: string;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface Review {
  id: string;
  rating: number;
  comment: string;
  user: { id: string; firstName: string; lastName: string; profileImage?: string | null } | null;
  product?: { id: string; name: string; slug: string } | string;
  createdAt: string;
}

export interface CartOption {
  name: string;
  value: string;
}

export interface CartLine {
  id: string;
  product: {
    id: string;
    name: string;
    slug: string;
    image: string | null;
    finalPrice: number;
    stock: number;
  };
  quantity: number;
  options: CartOption[];
  unitPrice: number;
  lineTotal: number;
  available: boolean;
}

export interface CartCouponSummary {
  code: string;
  type: 'percentage' | 'fixed';
  value: number;
  valid: boolean;
  reason: string | null;
  discount: number;
}

export interface Cart {
  id: string | null;
  items: CartLine[];
  itemCount: number;
  subtotal: number;
  discount: number;
  total: number;
  coupon: CartCouponSummary | null;
}

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export type PaymentStatus = 'unpaid' | 'paid' | 'failed' | 'refunded';
export type PaymentMethod = 'cash' | 'card';

export interface ShippingAddress {
  fullName: string;
  phone: string;
  addressLine: string;
  city: string;
  country: string;
  postalCode?: string;
}

export interface OrderItem {
  product: string;
  name: string;
  image: string | null;
  unitPrice: number;
  quantity: number;
  options: CartOption[];
  lineTotal: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  user?: { id: string; firstName: string; lastName: string; email: string } | string;
  items: OrderItem[];
  shippingAddress: ShippingAddress;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  statusHistory: { status: OrderStatus; at: string }[];
  subtotal: number;
  discount: number;
  total: number;
  couponCode: string | null;
  paidAt?: string | null;
  cancelledAt?: string | null;
  cancellationReason?: string | null;
  createdAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  type: 'percentage' | 'fixed';
  value: number;
  minOrderAmount: number;
  maxDiscountAmount?: number | null;
  usageLimit?: number | null;
  usedCount: number;
  expiresAt: string;
  isActive: boolean;
  createdAt: string;
}

export interface DashboardOverview {
  users: { total: number; byRole: Record<string, number> };
  products: { total: number; outOfStock: number; lowStock: number; lowStockThreshold: number };
  orders: {
    total: number;
    byStatus: Record<OrderStatus, number>;
    byPaymentStatus: Record<PaymentStatus, number>;
  };
  revenue: {
    total: number;
    paidOrders: number;
    averageOrderValue: number;
    last30Days: number;
    refunded: number;
  };
}

export interface SalesPoint {
  date: string;
  orders: number;
  revenue: number;
}

export interface TopProduct {
  productId: string;
  name: string;
  quantitySold: number;
  revenue: number;
}

export interface LowStockProduct {
  id: string;
  name: string;
  slug: string;
  stock: number;
  sold: number;
  seller: { id: string; name: string } | null;
}

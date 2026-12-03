import { Injectable } from '@nestjs/common';
import { OrderStatus, PaymentStatus } from '../../common/enums/order.enum';
import { roundMoney } from '../../common/utils/money.util';
import { ProductRepository } from '../catalog/product/product.repository';
import { OrderRepository } from '../order/order.repository';
import { UserRepository } from '../user/user.repository';
import { LowStockQueryDto, SalesQueryDto, TopProductsQueryDto } from './dto/dashboard-query.dto';

interface CountByKey {
  _id: string;
  count: number;
}

interface RevenueRow {
  total: number;
  orders: number;
}

const LOW_STOCK_THRESHOLD = 5;
const DAY_IN_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class DashboardService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly productRepository: ProductRepository,
    private readonly orderRepository: OrderRepository,
  ) {}

  async getOverview() {
    const last30Days = new Date(Date.now() - 30 * DAY_IN_MS);

    const [
      usersByRole,
      totalProducts,
      outOfStock,
      lowStock,
      ordersByStatus,
      ordersByPayment,
      allTimeRevenue,
      recentRevenue,
      refunded,
    ] = await Promise.all([
      this.userRepository.aggregate<CountByKey>([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
      this.productRepository.count({}),
      this.productRepository.count({ stock: 0 }),
      this.productRepository.count({ stock: { $gt: 0, $lte: LOW_STOCK_THRESHOLD } }),
      this.orderRepository.aggregate<CountByKey>([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      this.orderRepository.aggregate<CountByKey>([
        { $group: { _id: '$paymentStatus', count: { $sum: 1 } } },
      ]),
      this.sumRevenue({ paymentStatus: PaymentStatus.Paid }),
      this.sumRevenue({ paymentStatus: PaymentStatus.Paid, paidAt: { $gte: last30Days } }),
      this.sumRevenue({ paymentStatus: PaymentStatus.Refunded }),
    ]);

    const orderCounts = this.toCountMap(ordersByStatus);
    return {
      users: {
        total: usersByRole.reduce((sum, row) => sum + row.count, 0),
        byRole: this.toCountMap(usersByRole),
      },
      products: { total: totalProducts, outOfStock, lowStock, lowStockThreshold: LOW_STOCK_THRESHOLD },
      orders: {
        total: Object.values(orderCounts).reduce((sum, count) => sum + count, 0),
        byStatus: this.withAllKeys(orderCounts, Object.values(OrderStatus)),
        byPaymentStatus: this.withAllKeys(
          this.toCountMap(ordersByPayment),
          Object.values(PaymentStatus),
        ),
      },
      revenue: {
        total: allTimeRevenue.total,
        paidOrders: allTimeRevenue.orders,
        averageOrderValue:
          allTimeRevenue.orders > 0 ? roundMoney(allTimeRevenue.total / allTimeRevenue.orders) : 0,
        last30Days: recentRevenue.total,
        refunded: refunded.total,
      },
    };
  }

  async getSales({ days }: SalesQueryDto) {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    const start = new Date(today.getTime() - (days - 1) * DAY_IN_MS);

    const rows = await this.orderRepository.aggregate<{ _id: string; orders: number; revenue: number }>([
      { $match: { paymentStatus: PaymentStatus.Paid, paidAt: { $gte: start } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$paidAt', timezone: 'UTC' } },
          orders: { $sum: 1 },
          revenue: { $sum: '$total' },
        },
      },
    ]);
    const byDate = new Map(rows.map((row) => [row._id, row]));

    return Array.from({ length: days }, (_, index) => {
      const date = new Date(start.getTime() + index * DAY_IN_MS).toISOString().slice(0, 10);
      const row = byDate.get(date);
      return { date, orders: row?.orders ?? 0, revenue: roundMoney(row?.revenue ?? 0) };
    });
  }

  async getTopProducts({ limit }: TopProductsQueryDto) {
    const rows = await this.orderRepository.aggregate<{
      _id: string;
      name: string;
      quantity: number;
      revenue: number;
    }>([
      { $match: { paymentStatus: PaymentStatus.Paid } },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.product',
          name: { $first: '$items.name' },
          quantity: { $sum: '$items.quantity' },
          revenue: { $sum: '$items.lineTotal' },
        },
      },
      { $sort: { quantity: -1, revenue: -1 } },
      { $limit: limit },
    ]);

    return rows.map((row) => ({
      productId: String(row._id),
      name: row.name,
      quantitySold: row.quantity,
      revenue: roundMoney(row.revenue),
    }));
  }

  async getLowStock({ threshold, page, limit }: LowStockQueryDto) {
    const result = await this.productRepository.paginate(
      { stock: { $lte: threshold } },
      {
        page,
        limit,
        sort: { stock: 1 },
        populate: [{ path: 'seller', select: 'firstName lastName' }],
      },
    );

    return {
      ...result,
      items: result.items.map((product) => {
        const seller = product.seller as unknown as { id: string; firstName: string; lastName: string } | null;
        return {
          id: product.id as string,
          name: product.name,
          slug: product.slug,
          stock: product.stock,
          sold: product.sold,
          seller: seller ? { id: seller.id, name: `${seller.firstName} ${seller.lastName}` } : null,
        };
      }),
    };
  }

  private async sumRevenue(match: Record<string, unknown>): Promise<RevenueRow> {
    const [row] = await this.orderRepository.aggregate<{ total: number; orders: number }>([
      { $match: match },
      { $group: { _id: null, total: { $sum: '$total' }, orders: { $sum: 1 } } },
    ]);
    return { total: roundMoney(row?.total ?? 0), orders: row?.orders ?? 0 };
  }

  private toCountMap(rows: CountByKey[]): Record<string, number> {
    return Object.fromEntries(rows.map((row) => [row._id, row.count]));
  }

  private withAllKeys(counts: Record<string, number>, keys: string[]): Record<string, number> {
    return Object.fromEntries(keys.map((key) => [key, counts[key] ?? 0]));
  }
}

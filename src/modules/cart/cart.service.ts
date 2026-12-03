import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { CouponType } from '../../common/enums/coupon-type.enum';
import { roundMoney } from '../../common/utils/money.util';
import { ProductRepository } from '../catalog/product/product.repository';
import { Product, ProductDocument } from '../catalog/product/product.schema';
import { CouponService } from '../coupon/coupon.service';
import { CouponDocument } from '../coupon/coupon.schema';
import { CartRepository } from './cart.repository';
import { CartDocument, CartItemOption } from './cart.schema';
import { AddToCartDto, CartOptionDto } from './dto/add-to-cart.dto';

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
  options: { name: string; value: string }[];
  unitPrice: number;
  lineTotal: number;
  available: boolean;
}

export interface CartCouponSummary {
  code: string;
  type: CouponType;
  value: number;
  valid: boolean;
  reason: string | null;
  discount: number;
}

export interface CartResponse {
  id: string | null;
  items: CartLine[];
  itemCount: number;
  subtotal: number;
  discount: number;
  total: number;
  coupon: CartCouponSummary | null;
}

type CartProduct = Pick<Product, 'name' | 'slug' | 'images' | 'finalPrice' | 'stock'> & {
  id: string;
};

@Injectable()
export class CartService {
  constructor(
    private readonly cartRepository: CartRepository,
    private readonly productRepository: ProductRepository,
    private readonly couponService: CouponService,
  ) {}

  async getCart(userId: string): Promise<CartResponse> {
    const cart = await this.cartRepository.findDetailedByUser(userId);
    if (!cart) {
      return this.emptyCart();
    }

    const staleItems = cart.items.filter((item) => !item.product);
    if (staleItems.length > 0) {
      await this.cartRepository.removeItems(
        cart._id,
        staleItems.map((item) => item._id),
      );
    }

    const lines = cart.items
      .filter((item) => item.product)
      .map((item): CartLine => {
        const product = item.product as unknown as CartProduct;
        return {
          id: item._id.toString(),
          product: {
            id: product.id,
            name: product.name,
            slug: product.slug,
            image: product.images[0]?.url ?? null,
            finalPrice: product.finalPrice,
            stock: product.stock,
          },
          quantity: item.quantity,
          options: item.options.map((option) => ({ name: option.name, value: option.value })),
          unitPrice: product.finalPrice,
          lineTotal: roundMoney(product.finalPrice * item.quantity),
          available: product.stock >= item.quantity,
        };
      });

    const subtotal = roundMoney(lines.reduce((sum, line) => sum + line.lineTotal, 0));
    const coupon = await this.resolveCoupon(cart, userId, subtotal);
    const discount = coupon?.valid ? coupon.discount : 0;

    return {
      id: cart.id as string,
      items: lines,
      itemCount: lines.reduce((sum, line) => sum + line.quantity, 0),
      subtotal,
      discount,
      total: roundMoney(subtotal - discount),
      coupon,
    };
  }

  async addItem(userId: string, dto: AddToCartDto) {
    const product = await this.findProduct(dto.productId);
    const options = this.normalizeOptions(product, dto.options ?? []);
    const cart = await this.getOrCreateCart(userId);

    const existingItem = cart.items.find(
      (item) =>
        item.product.toString() === product.id && this.hasSameOptions(item.options, options),
    );
    const nextQuantity = (existingItem?.quantity ?? 0) + dto.quantity;
    this.assertInStock(product, nextQuantity);

    if (existingItem) {
      existingItem.quantity = nextQuantity;
    } else {
      cart.items.push({ product: product._id, quantity: dto.quantity, options } as never);
    }
    await cart.save();
    return this.getCart(userId);
  }

  async updateItemQuantity(userId: string, itemId: string, quantity: number) {
    const cart = await this.findCartOrFail(userId);
    const item = cart.items.find((cartItem) => cartItem._id.toString() === itemId);
    if (!item) {
      throw new NotFoundException('Cart item not found');
    }

    const product = await this.findProduct(item.product.toString());
    this.assertInStock(product, quantity);
    item.quantity = quantity;
    await cart.save();
    return this.getCart(userId);
  }

  async removeItem(userId: string, itemId: string) {
    const cart = await this.findCartOrFail(userId);
    const item = cart.items.find((cartItem) => cartItem._id.toString() === itemId);
    if (!item) {
      throw new NotFoundException('Cart item not found');
    }

    await this.cartRepository.removeItems(cart._id, [item._id]);
    return this.getCart(userId);
  }

  async clearCart(userId: string) {
    await this.cartRepository.clear(userId);
    return this.getCart(userId);
  }

  async applyCoupon(userId: string, code: string) {
    const summary = await this.getCart(userId);
    if (summary.itemCount === 0) {
      throw new BadRequestException('Add items to your cart before applying a coupon');
    }

    const coupon = await this.couponService.findByCodeOrFail(code);
    const evaluation = this.couponService.evaluate(coupon, userId, summary.subtotal);
    if (!evaluation.valid) {
      throw new BadRequestException(evaluation.reason);
    }

    const cart = await this.findCartOrFail(userId);
    cart.coupon = coupon._id;
    await cart.save();
    return this.getCart(userId);
  }

  async removeCoupon(userId: string) {
    const cart = await this.findCartOrFail(userId);
    await this.cartRepository.detachCoupon(cart._id);
    return this.getCart(userId);
  }

  private async resolveCoupon(
    cart: CartDocument,
    userId: string,
    subtotal: number,
  ): Promise<CartCouponSummary | null> {
    if (!cart.coupon) {
      return null;
    }

    const coupon = cart.coupon as unknown as CouponDocument | null;
    if (!coupon || !('code' in coupon)) {
      await this.cartRepository.detachCoupon(cart._id);
      return null;
    }

    const evaluation = this.couponService.evaluate(coupon, userId, subtotal);
    return {
      code: coupon.code,
      type: coupon.type,
      value: coupon.value,
      valid: evaluation.valid,
      reason: evaluation.reason ?? null,
      discount: evaluation.discount,
    };
  }

  private normalizeOptions(product: ProductDocument, options: CartOptionDto[]): CartItemOption[] {
    const attributes = product.attributes;
    if (attributes.length === 0 && options.length > 0) {
      throw new BadRequestException('This product has no selectable options');
    }
    if (options.length !== attributes.length) {
      const names = attributes.map((attribute) => attribute.name).join(', ');
      throw new BadRequestException(`Select a value for each option: ${names}`);
    }

    return attributes.map((attribute) => {
      const selected = options.find((option) => option.name === attribute.name);
      if (!selected) {
        throw new BadRequestException(`Option "${attribute.name}" is required`);
      }
      if (!attribute.values.includes(selected.value)) {
        throw new BadRequestException(`Invalid value for option "${attribute.name}"`);
      }
      return { name: attribute.name, value: selected.value };
    });
  }

  private hasSameOptions(current: CartItemOption[], next: CartItemOption[]): boolean {
    return (
      current.length === next.length &&
      current.every(
        (option, index) => option.name === next[index].name && option.value === next[index].value,
      )
    );
  }

  private assertInStock(product: ProductDocument, quantity: number) {
    if (product.stock === 0) {
      throw new BadRequestException(`"${product.name}" is out of stock`);
    }
    if (product.stock < quantity) {
      throw new BadRequestException(`Only ${product.stock} of "${product.name}" left in stock`);
    }
  }

  private async findProduct(productId: string): Promise<ProductDocument> {
    const product = await this.productRepository.findById(productId);
    if (!product) {
      throw new NotFoundException('Product not found');
    }
    return product;
  }

  private async findCartOrFail(userId: string): Promise<CartDocument> {
    const cart = await this.cartRepository.findByUser(userId);
    if (!cart) {
      throw new NotFoundException('Cart not found');
    }
    return cart;
  }

  private async getOrCreateCart(userId: string): Promise<CartDocument> {
    const existing = await this.cartRepository.findByUser(userId);
    return (
      existing ??
      this.cartRepository.create({ user: new Types.ObjectId(userId), items: [], coupon: null })
    );
  }

  private emptyCart(): CartResponse {
    return {
      id: null,
      items: [],
      itemCount: 0,
      subtotal: 0,
      discount: 0,
      total: 0,
      coupon: null,
    };
  }
}

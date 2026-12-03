import { Injectable, NotFoundException } from '@nestjs/common';
import { ProductRepository } from '../catalog/product/product.repository';
import { Product } from '../catalog/product/product.schema';
import { WishlistRepository } from './wishlist.repository';

type WishlistProduct = Pick<Product, 'name' | 'slug' | 'images' | 'finalPrice' | 'stock'> & {
  id: string;
};

@Injectable()
export class WishlistService {
  constructor(
    private readonly wishlistRepository: WishlistRepository,
    private readonly productRepository: ProductRepository,
  ) {}

  async getWishlist(userId: string) {
    const wishlist = await this.wishlistRepository.findDetailedByUser(userId);
    const products = (wishlist?.products ?? []) as unknown as (WishlistProduct | null)[];

    const items = products
      .filter((product): product is WishlistProduct => product !== null)
      .map((product) => ({
        id: product.id,
        name: product.name,
        slug: product.slug,
        image: product.images[0]?.url ?? null,
        finalPrice: product.finalPrice,
        inStock: product.stock > 0,
      }));
    return { items, total: items.length };
  }

  async addProduct(userId: string, productId: string) {
    if (!(await this.productRepository.exists({ _id: productId }))) {
      throw new NotFoundException('Product not found');
    }
    await this.wishlistRepository.addProduct(userId, productId);
    return this.getWishlist(userId);
  }

  async removeProduct(userId: string, productId: string) {
    await this.wishlistRepository.removeProduct(userId, productId);
    return this.getWishlist(userId);
  }
}

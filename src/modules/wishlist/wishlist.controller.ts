import { Controller, Delete, Get, Param, Post } from '@nestjs/common';
import { Auth } from '../../common/decorators/auth.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ParseObjectIdPipe } from '../../common/pipes/parse-object-id.pipe';
import { WishlistService } from './wishlist.service';

@Controller('wishlist')
@Auth()
export class WishlistController {
  constructor(private readonly wishlistService: WishlistService) {}

  @Get()
  getWishlist(@CurrentUser('id') userId: string) {
    return this.wishlistService.getWishlist(userId);
  }

  @Post(':productId')
  addProduct(
    @CurrentUser('id') userId: string,
    @Param('productId', ParseObjectIdPipe) productId: string,
  ) {
    return this.wishlistService.addProduct(userId, productId);
  }

  @Delete(':productId')
  removeProduct(
    @CurrentUser('id') userId: string,
    @Param('productId', ParseObjectIdPipe) productId: string,
  ) {
    return this.wishlistService.removeProduct(userId, productId);
  }
}

import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { Auth } from '../../common/decorators/auth.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { CartService } from '../../modules/cart/cart.service';
import { AddToCartInput } from '../inputs/add-to-cart.input';
import { CartType } from '../types/cart.type';

@Resolver(() => CartType)
export class CartResolver {
  constructor(private readonly cartService: CartService) {}

  @Query(() => CartType, { name: 'myCart' })
  @Auth()
  myCart(@CurrentUser('id') userId: string) {
    return this.cartService.getCart(userId);
  }

  @Mutation(() => CartType, { name: 'addToCart' })
  @Auth()
  addToCart(@CurrentUser('id') userId: string, @Args('input') input: AddToCartInput) {
    return this.cartService.addItem(userId, input);
  }
}

import { Args, Query, Resolver } from '@nestjs/graphql';
import { Auth } from '../../common/decorators/auth.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Role } from '../../common/enums/role.enum';
import { UserService } from '../../modules/user/user.service';
import { PaginationArgs } from '../inputs/pagination.args';
import { UserPageType, UserType } from '../types/user.type';

@Resolver(() => UserType)
export class UserResolver {
  constructor(private readonly userService: UserService) {}

  @Query(() => UserType, { name: 'me' })
  @Auth()
  me(@CurrentUser('id') userId: string) {
    return this.userService.getProfile(userId);
  }

  @Query(() => UserPageType, { name: 'users' })
  @Auth(Role.Admin)
  users(@Args() args: PaginationArgs) {
    return this.userService.listUsers(args);
  }
}

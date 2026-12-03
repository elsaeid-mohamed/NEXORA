import { registerEnumType } from '@nestjs/graphql';
import { CouponType } from '../../common/enums/coupon-type.enum';
import { Role } from '../../common/enums/role.enum';
import { ProductSort } from '../../modules/catalog/product/dto/product-query.dto';

registerEnumType(Role, { name: 'Role' });
registerEnumType(CouponType, { name: 'CouponType' });
registerEnumType(ProductSort, { name: 'ProductSort' });

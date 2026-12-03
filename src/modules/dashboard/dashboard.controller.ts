import { Controller, Get, Query } from '@nestjs/common';
import { Auth } from '../../common/decorators/auth.decorator';
import { Cacheable } from '../../common/decorators/cacheable.decorator';
import { Role } from '../../common/enums/role.enum';
import { DashboardService } from './dashboard.service';
import { LowStockQueryDto, SalesQueryDto, TopProductsQueryDto } from './dto/dashboard-query.dto';

@Controller('admin/dashboard')
@Auth(Role.Admin)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('overview')
  @Cacheable('dashboard', 30)
  overview() {
    return this.dashboardService.getOverview();
  }

  @Get('sales')
  @Cacheable('dashboard', 30)
  sales(@Query() query: SalesQueryDto) {
    return this.dashboardService.getSales(query);
  }

  @Get('top-products')
  @Cacheable('dashboard', 30)
  topProducts(@Query() query: TopProductsQueryDto) {
    return this.dashboardService.getTopProducts(query);
  }

  @Get('low-stock')
  lowStock(@Query() query: LowStockQueryDto) {
    return this.dashboardService.getLowStock(query);
  }
}

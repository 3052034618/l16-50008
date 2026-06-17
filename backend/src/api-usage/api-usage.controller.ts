import { Controller, Get, Query, UseGuards, Req } from '@nestjs/common';
import { ApiUsageService } from './api-usage.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard, Roles } from '../auth/roles.guard';
import { Role } from '@prisma/client';
import { Request } from 'express';

@Controller('api-usage')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ApiUsageController {
  constructor(private readonly apiUsageService: ApiUsageService) {}

  @Roles(Role.OWNER, Role.ADMIN, Role.MEMBER)
  @Get('current')
  getCurrentUsage(@Req() req: Request) {
    const tenantId = (req as any).tenantId;
    return this.apiUsageService.getUsageWithBillingContext(tenantId);
  }

  @Roles(Role.OWNER, Role.ADMIN)
  @Get('monthly')
  getMonthlyUsage(
    @Req() req: Request,
    @Query('year') year?: string,
    @Query('month') month?: string,
  ) {
    const tenantId = (req as any).tenantId;
    const now = new Date();
    const y = year ? parseInt(year, 10) : now.getFullYear();
    const m = month ? parseInt(month, 10) : now.getMonth() + 1;
    return this.apiUsageService.getMonthlyUsage(tenantId, y, m);
  }
}

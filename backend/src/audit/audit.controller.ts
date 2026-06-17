import { Controller, Get, Query, UseGuards, Req } from '@nestjs/common';
import { AuditService } from './audit.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard, Roles } from '../auth/roles.guard';
import { Role } from '@prisma/client';
import { Request } from 'express';

@Controller('audit')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Roles(Role.OWNER, Role.ADMIN)
  @Get('logs')
  getLogs(
    @Req() req: Request,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('action') action?: string,
    @Query('entityType') entityType?: string,
    @Query('userId') userId?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const tenantId = (req as any).tenantId;
    return this.auditService.getAuditLogs(tenantId, {
      page: page ? parseInt(page, 10) : undefined,
      pageSize: pageSize ? parseInt(pageSize, 10) : undefined,
      action,
      entityType,
      userId,
      startDate,
      endDate,
    });
  }

  @Roles(Role.OWNER, Role.ADMIN)
  @Get('stats')
  getStats(@Req() req: Request) {
    const tenantId = (req as any).tenantId;
    return this.auditService.getAuditStats(tenantId);
  }
}

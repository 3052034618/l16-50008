import { Controller, Get, Param, Post, UseGuards, Req } from '@nestjs/common';
import { BillingService } from './billing.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard, Roles } from '../auth/roles.guard';
import { Role } from '@prisma/client';
import { Request } from 'express';

@Controller('billing')
@UseGuards(JwtAuthGuard, RolesGuard)
export class BillingController {
  constructor(private readonly billingService: BillingService) {}

  @Roles(Role.OWNER, Role.ADMIN)
  @Get('summary')
  getSummary(@Req() req: Request) {
    const tenantId = (req as any).tenantId;
    return this.billingService.getBillingSummary(tenantId);
  }

  @Roles(Role.OWNER, Role.ADMIN)
  @Get('invoices')
  getInvoices(@Req() req: Request) {
    const tenantId = (req as any).tenantId;
    return this.billingService.getInvoices(tenantId);
  }

  @Roles(Role.OWNER, Role.ADMIN)
  @Get('invoices/:invoiceId')
  getInvoice(@Param('invoiceId') invoiceId: string, @Req() req: Request) {
    const tenantId = (req as any).tenantId;
    return this.billingService.getInvoice(tenantId, invoiceId);
  }

  @Roles(Role.OWNER)
  @Post('invoices/:invoiceId/mark-paid')
  markInvoicePaid(@Param('invoiceId') invoiceId: string) {
    return this.billingService.markInvoicePaid(invoiceId);
  }

  @Roles(Role.OWNER)
  @Post('invoices/generate-current')
  async generateCurrentInvoice(@Req() req: Request) {
    const tenantId = (req as any).tenantId;
    const now = new Date();
    const prevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    return this.billingService.generateMonthlyInvoice(
      tenantId,
      prevMonth.getFullYear(),
      prevMonth.getMonth() + 1,
    );
  }
}

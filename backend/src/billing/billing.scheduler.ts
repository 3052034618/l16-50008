import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { BillingService } from './billing.service';
import { PrismaService } from '../prisma/prisma.service';
import { InvoiceStatus } from '@prisma/client';

@Injectable()
export class BillingScheduler {
  private readonly logger = new Logger(BillingScheduler.name);

  constructor(
    private readonly billingService: BillingService,
    private readonly prisma: PrismaService,
  ) {}

  @Cron(CronExpression.MONDAY_TO_FRIDAY_AT_1AM)
  async generateMonthlyInvoices() {
    const now = new Date();
    if (now.getDate() !== 1) {
      return;
    }

    this.logger.log('Starting monthly invoice generation...');
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const results = await this.billingService.generateAllMonthlyInvoices(
      lastMonth.getFullYear(),
      lastMonth.getMonth() + 1,
    );
    this.logger.log(`Invoice generation complete: ${results.length} tenants processed`);
  }

  @Cron(CronExpression.EVERY_DAY_AT_2AM)
  async updateOverdueInvoices() {
    this.logger.log('Checking for overdue invoices...');
    const now = new Date();
    const updated = await this.prisma.invoice.updateMany({
      where: {
        status: InvoiceStatus.PENDING,
        dueDate: { lt: now },
      },
      data: { status: InvoiceStatus.OVERDUE },
    });
    if (updated.count > 0) {
      this.logger.log(`Marked ${updated.count} invoices as overdue`);
    }
  }
}

import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma, InvoiceStatus, BillingTier } from '@prisma/client';

@Injectable()
export class BillingService {
  constructor(private readonly prisma: PrismaService) {}

  async generateMonthlyInvoice(tenantId: string, year: number, month: number) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
    });

    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    const billingPeriod = `${year}-${String(month).padStart(2, '0')}`;

    const existing = await this.prisma.invoice.findFirst({
      where: { tenantId, billingPeriod },
    });

    if (existing && existing.status !== InvoiceStatus.DRAFT) {
      return existing;
    }

    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);

    const usageRecords = await this.prisma.apiUsage.findMany({
      where: { tenantId, date: { gte: startDate, lte: endDate } },
    });

    const totalApiCalls = usageRecords.reduce((sum, u) => sum + u.callCount, 0);
    const freeCallsUsed = Math.min(totalApiCalls, tenant.freeApiCalls);
    const overageCalls = Math.max(0, totalApiCalls - tenant.freeApiCalls);

    const tierConfig = this.getTierPricing(tenant.billingTier);
    const items: Prisma.InvoiceItemCreateManyInvoiceInput[] = [];

    items.push({
      description: `Base Plan (${this.getTierName(tenant.billingTier)})`,
      quantity: 1,
      unitPrice: new Prisma.Decimal(tierConfig.basePrice),
      amount: new Prisma.Decimal(tierConfig.basePrice),
    });

    if (overageCalls > 0) {
      const overageBlocks = Math.ceil(overageCalls / 1000);
      const overageAmount = overageBlocks * Number(tenant.overagePricePer1k);
      items.push({
        description: `API Overage (${overageCalls.toLocaleString()} calls @ $${tenant.overagePricePer1k}/1k)`,
        quantity: overageBlocks,
        unitPrice: new Prisma.Decimal(Number(tenant.overagePricePer1k)),
        amount: new Prisma.Decimal(overageAmount),
      });
    }

    const totalAmount = items.reduce((sum, i) => sum + Number(i.amount), 0);
    const invoiceNumber = `INV-${tenantId.slice(0, 8).toUpperCase()}-${billingPeriod}`;

    return this.prisma.$transaction(async (tx) => {
      if (existing) {
        await tx.invoiceItem.deleteMany({ where: { invoiceId: existing.id } });
        await tx.invoice.delete({ where: { id: existing.id } });
      }

      const invoice = await tx.invoice.create({
        data: {
          tenantId,
          invoiceNumber,
          billingPeriod,
          totalApiCalls,
          freeCallsUsed,
          overageCalls,
          amount: new Prisma.Decimal(totalAmount),
          status: InvoiceStatus.PENDING,
          issuedAt: new Date(),
          dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
          items: { create: items },
        },
        include: { items: true },
      });

      return invoice;
    });
  }

  async generateAllMonthlyInvoices(year: number, month: number) {
    const tenants = await this.prisma.tenant.findMany({
      where: { status: 'ACTIVE' },
      select: { id: true },
    });

    const results = [];
    for (const tenant of tenants) {
      try {
        const invoice = await this.generateMonthlyInvoice(tenant.id, year, month);
        results.push({ tenantId: tenant.id, invoiceId: invoice.id, status: 'success' });
      } catch (e) {
        results.push({ tenantId: tenant.id, status: 'error', error: (e as Error).message });
      }
    }
    return results;
  }

  async getInvoices(tenantId: string) {
    return this.prisma.invoice.findMany({
      where: { tenantId },
      include: { items: true },
      orderBy: { issuedAt: 'desc' },
    });
  }

  async getInvoice(tenantId: string, invoiceId: string) {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id: invoiceId, tenantId },
      include: { items: true },
    });

    if (!invoice) {
      throw new NotFoundException('Invoice not found');
    }

    return invoice;
  }

  async markInvoicePaid(invoiceId: string) {
    return this.prisma.invoice.update({
      where: { id: invoiceId },
      data: {
        status: InvoiceStatus.PAID,
        paidAt: new Date(),
      },
    });
  }

  async getBillingSummary(tenantId: string) {
    const tenant = await this.prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) throw new NotFoundException('Tenant not found');

    const invoices = await this.prisma.invoice.findMany({
      where: { tenantId },
      orderBy: { issuedAt: 'desc' },
      take: 12,
    });

    const totalSpent = invoices
      .filter((i) => i.status === InvoiceStatus.PAID)
      .reduce((sum, i) => sum + Number(i.amount), 0);

    const pending = invoices.filter((i) => i.status === InvoiceStatus.PENDING).length;
    const overdue = invoices.filter((i) => i.status === InvoiceStatus.OVERDUE).length;

    return {
      tier: tenant.billingTier,
      tierName: this.getTierName(tenant.billingTier),
      freeApiCalls: tenant.freeApiCalls,
      overagePricePer1k: Number(tenant.overagePricePer1k),
      invoices: { total: invoices.length, pending, overdue },
      totalSpent: Number(totalSpent.toFixed(2)),
      nextBillingDate: this.getNextBillingDate(),
    };
  }

  private getTierPricing(tier: BillingTier): { basePrice: number; freeApiCalls: number } {
    const pricing: Record<BillingTier, { basePrice: number; freeApiCalls: number }> = {
      [BillingTier.FREE]: { basePrice: 0, freeApiCalls: 10000 },
      [BillingTier.BASIC]: { basePrice: 49, freeApiCalls: 100000 },
      [BillingTier.PRO]: { basePrice: 299, freeApiCalls: 1000000 },
      [BillingTier.ENTERPRISE]: { basePrice: 999, freeApiCalls: 10000000 },
    };
    return pricing[tier];
  }

  private getTierName(tier: BillingTier): string {
    const names: Record<BillingTier, string> = {
      [BillingTier.FREE]: 'Free',
      [BillingTier.BASIC]: 'Basic',
      [BillingTier.PRO]: 'Pro',
      [BillingTier.ENTERPRISE]: 'Enterprise',
    };
    return names[tier];
  }

  private getNextBillingDate(): Date {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth() + 1, 1);
  }
}

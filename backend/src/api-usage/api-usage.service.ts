import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ApiUsageService {
  constructor(private readonly prisma: PrismaService) {}

  async recordApiCall(tenantId: string, apiEndpoint: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    await this.prisma.apiUsage.upsert({
      where: {
        tenantId_date_apiEndpoint: {
          tenantId,
          date: today,
          apiEndpoint,
        },
      },
      update: {
        callCount: { increment: 1 },
      },
      create: {
        tenantId,
        date: today,
        apiEndpoint,
        callCount: 1,
      },
    });
  }

  async getMonthlyUsage(tenantId: string, year: number, month: number) {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);

    const usage = await this.prisma.apiUsage.findMany({
      where: {
        tenantId,
        date: { gte: startDate, lte: endDate },
      },
    });

    const totalCalls = usage.reduce((sum, u) => sum + u.callCount, 0);
    const byEndpoint = usage.reduce((acc, u) => {
      acc[u.apiEndpoint] = (acc[u.apiEndpoint] || 0) + u.callCount;
      return acc;
    }, {} as Record<string, number>);

    const byDate = usage.reduce((acc, u) => {
      const key = new Date(u.date).toISOString().slice(0, 10);
      acc[key] = (acc[key] || 0) + u.callCount;
      return acc;
    }, {} as Record<string, number>);

    return {
      period: { year, month },
      totalCalls,
      byEndpoint,
      byDate,
      dailyBreakdown: usage,
    };
  }

  async getCurrentMonthUsage(tenantId: string) {
    const now = new Date();
    return this.getMonthlyUsage(tenantId, now.getFullYear(), now.getMonth() + 1);
  }

  async getUsageWithBillingContext(tenantId: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { freeApiCalls: true, overagePricePer1k: true },
    });

    const usage = await this.getCurrentMonthUsage(tenantId);

    const freeCallsUsed = Math.min(usage.totalCalls, tenant!.freeApiCalls);
    const overageCalls = Math.max(0, usage.totalCalls - tenant!.freeApiCalls);
    const projectedCost = (overageCalls / 1000) * Number(tenant!.overagePricePer1k);

    return {
      ...usage,
      billing: {
        freeLimit: tenant!.freeApiCalls,
        freeCallsUsed,
        remainingFree: Math.max(0, tenant!.freeApiCalls - usage.totalCalls),
        overageCalls,
        overagePricePer1k: Number(tenant!.overagePricePer1k),
        projectedCost: Number(projectedCost.toFixed(2)),
        usagePercent: Number(((usage.totalCalls / tenant!.freeApiCalls) * 100).toFixed(1)),
      },
    };
  }
}

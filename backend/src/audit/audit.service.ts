import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async logAction(
    tenantId: string,
    userId: string | null,
    action: string,
    entityType: string,
    entityId: string | null,
    metadata?: Record<string, any>,
    ipAddress?: string,
    userAgent?: string,
  ) {
    let userEmail: string | null = null;
    if (userId) {
      try {
        const tenant = await this.prisma.tenant.findUnique({
          where: { id: tenantId },
          select: { schemaName: true },
        });
        if (tenant) {
          const users = await this.prisma.queryRaw<any[]>(
            `SELECT email FROM "${tenant.schemaName}"."_tenant_users" WHERE id = $1`,
            [userId],
          );
          if (users && users.length > 0) {
            userEmail = users[0].email;
          }
        }
      } catch (e) {
        // ignore lookup errors
      }
    }

    try {
      await this.prisma.auditLog.create({
        data: {
          tenantId,
          userId,
          userEmail,
          action,
          entityType,
          entityId,
          metadata: metadata || undefined,
          ipAddress: ipAddress || undefined,
          userAgent: userAgent || undefined,
        },
      });
    } catch (e) {
      console.error('Failed to create audit log:', e);
    }
  }

  async logSystemAction(
    tenantId: string,
    userId: string | null,
    action: string,
    entityType: string,
    entityId: string,
    metadata?: Record<string, any>,
  ) {
    return this.logAction(
      tenantId,
      userId,
      action,
      entityType,
      entityId,
      { ...(metadata || {}), systemInitiated: true },
    );
  }

  async getAuditLogs(
    tenantId: string,
    options: {
      page?: number;
      pageSize?: number;
      action?: string;
      entityType?: string;
      userId?: string;
      startDate?: string;
      endDate?: string;
    } = {},
  ) {
    const { page = 1, pageSize = 50, action, entityType, userId, startDate, endDate } = options;
    const skip = (page - 1) * pageSize;

    const where: any = { tenantId };
    if (action) where.action = action;
    if (entityType) where.entityType = entityType;
    if (userId) where.userId = userId;
    if (startDate || endDate) {
      where.timestamp = {};
      if (startDate) where.timestamp.gte = new Date(startDate);
      if (endDate) where.timestamp.lte = new Date(endDate);
    }

    const [logs, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { timestamp: 'desc' },
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return {
      logs,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    };
  }

  async getAuditStats(tenantId: string) {
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const [totalLogs, actionsBreakdown, usersBreakdown, dailyBreakdown] = await Promise.all([
      this.prisma.auditLog.count({
        where: { tenantId, timestamp: { gte: thirtyDaysAgo } },
      }),
      this.prisma.auditLog.groupBy({
        by: ['action'],
        where: { tenantId, timestamp: { gte: thirtyDaysAgo } },
        _count: { action: true },
        orderBy: { _count: { action: 'desc' } },
        take: 10,
      }),
      this.prisma.auditLog.groupBy({
        by: ['userId', 'userEmail'],
        where: { tenantId, timestamp: { gte: thirtyDaysAgo } },
        _count: { userId: true },
        orderBy: { _count: { userId: 'desc' } },
        take: 10,
      }),
      this.prisma.auditLog.groupBy({
        by: ['timestamp'],
        where: { tenantId, timestamp: { gte: thirtyDaysAgo } },
        _count: { timestamp: true },
      }),
    ]);

    const byDate = dailyBreakdown.reduce((acc, item) => {
      const key = new Date(item.timestamp).toISOString().slice(0, 10);
      acc[key] = (acc[key] || 0) + item._count.timestamp;
      return acc;
    }, {} as Record<string, number>);

    return {
      period: 'last_30_days',
      total: totalLogs,
      byAction: actionsBreakdown.map((a) => ({ action: a.action, count: a._count.action })),
      byUser: usersBreakdown.map((u) => ({
        userId: u.userId,
        userEmail: u.userEmail,
        count: u._count.userId,
      })),
      byDate,
    };
  }
}

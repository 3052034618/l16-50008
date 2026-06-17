import { Injectable, ConflictException, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TenantPrismaService } from '../prisma/tenant-prisma.service';
import { Prisma, TenantStatus, Role, BillingTier } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';
import * as bcrypt from 'bcrypt';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class TenantService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantPrisma: TenantPrismaService,
    private readonly auditService: AuditService,
  ) {}

  async checkSubdomainAvailable(subdomain: string): Promise<{ available: boolean }> {
    const sanitized = this.sanitizeSubdomain(subdomain);
    if (!sanitized) {
      throw new BadRequestException('Invalid subdomain format');
    }

    const existing = await this.prisma.tenant.findFirst({
      where: { OR: [{ subdomain: sanitized }, { customDomain: sanitized }] },
    });

    return { available: !existing };
  }

  async registerTenant(data: {
    companyName: string;
    subdomain: string;
    customDomain?: string;
    contactEmail: string;
    ownerName: string;
    ownerEmail: string;
    ownerPassword: string;
  }) {
    const subdomain = this.sanitizeSubdomain(data.subdomain);
    if (!subdomain) {
      throw new BadRequestException('Invalid subdomain format');
    }

    const checkResult = await this.checkSubdomainAvailable(subdomain);
    if (!checkResult.available) {
      throw new ConflictException('Subdomain is already taken');
    }

    const schemaName = `tenant_${subdomain}_${uuidv4().slice(0, 8)}`;
    const hashedPassword = await bcrypt.hash(data.ownerPassword, 10);

    const tenant = await this.prisma.$transaction(async (tx) => {
      const newTenant = await tx.tenant.create({
        data: {
          name: data.companyName,
          subdomain,
          customDomain: data.customDomain || null,
          schemaName,
          companyName: data.companyName,
          contactEmail: data.contactEmail,
          status: TenantStatus.PENDING_SETUP,
          billingTier: BillingTier.FREE,
          trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        },
      });

      const tenantUserId = uuidv4();

      const templatePath = path.join(__dirname, '../../prisma/tenant-schema-template.sql');
      const schemaSql = fs.readFileSync(templatePath, 'utf-8');
      await this.tenantPrisma.createTenantSchema(schemaName, schemaSql);

      const insertUserSql = `
        INSERT INTO "${schemaName}"."_tenant_users" (id, email, "passwordHash", "firstName", "lastName", "createdAt", "updatedAt")
        VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      `;
      await this.prisma.$executeRawUnsafe(
        insertUserSql,
        tenantUserId,
        data.ownerEmail,
        hashedPassword,
        data.ownerName.split(' ')[0],
        data.ownerName.split(' ').slice(1).join(' ') || '',
      );

      await tx.tenantMember.create({
        data: {
          tenantId: newTenant.id,
          userId: tenantUserId,
          role: Role.OWNER,
        },
      });

      await tx.tenant.update({
        where: { id: newTenant.id },
        data: { status: TenantStatus.ACTIVE },
      });

      return { ...newTenant, ownerId: tenantUserId };
    });

    await this.auditService.logSystemAction(
      tenant.id,
      null,
      'TENANT_CREATED',
      'tenant',
      tenant.id,
      { subdomain, companyName: data.companyName },
    );

    return {
      id: tenant.id,
      name: tenant.name,
      subdomain: tenant.subdomain,
      customDomain: tenant.customDomain,
      status: tenant.status,
      ownerId: tenant.ownerId,
      trialEndsAt: tenant.trialEndsAt,
      accessUrl: `https://${subdomain}.${process.env.BASE_DOMAIN || 'saas.localhost'}`,
    };
  }

  async getTenantById(tenantId: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      include: {
        _count: { select: { members: true } },
      },
    });

    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    return tenant;
  }

  async getTenantConfig(tenantId: string) {
    return this.prisma.tenant.findUnique({
      where: { id: tenantId },
      select: {
        id: true,
        name: true,
        subdomain: true,
        customDomain: true,
        primaryColor: true,
        secondaryColor: true,
        logoUrl: true,
        companyName: true,
      },
    });
  }

  async updateTenant(
    tenantId: string,
    data: Prisma.TenantUpdateInput,
    actorUserId: string,
    ip?: string,
  ) {
    const updated = await this.prisma.tenant.update({
      where: { id: tenantId },
      data,
    });

    await this.auditService.logAction(
      tenantId,
      actorUserId,
      'TENANT_UPDATED',
      'tenant',
      tenantId,
      { changes: data },
      ip,
    );

    return updated;
  }

  async updateBillingTier(
    tenantId: string,
    tier: BillingTier,
    actorUserId: string,
  ) {
    const tierConfig = this.getTierConfig(tier);
    const updated = await this.prisma.tenant.update({
      where: { id: tenantId },
      data: {
        billingTier: tier,
        freeApiCalls: tierConfig.freeApiCalls,
        overagePricePer1k: tierConfig.overagePricePer1k,
      },
    });

    await this.auditService.logSystemAction(
      tenantId,
      actorUserId,
      'BILLING_TIER_UPDATED',
      'tenant',
      tenantId,
      { newTier: tier },
    );

    return updated;
  }

  private getTierConfig(tier: BillingTier): { freeApiCalls: number; overagePricePer1k: Prisma.Decimal } {
    const configs: Record<BillingTier, { freeApiCalls: number; overagePricePer1k: number }> = {
      [BillingTier.FREE]: { freeApiCalls: 10000, overagePricePer1k: 0.5 },
      [BillingTier.BASIC]: { freeApiCalls: 100000, overagePricePer1k: 0.3 },
      [BillingTier.PRO]: { freeApiCalls: 1000000, overagePricePer1k: 0.15 },
      [BillingTier.ENTERPRISE]: { freeApiCalls: 10000000, overagePricePer1k: 0.05 },
    };
    const c = configs[tier];
    return {
      freeApiCalls: c.freeApiCalls,
      overagePricePer1k: new Prisma.Decimal(c.overagePricePer1k),
    };
  }

  private sanitizeSubdomain(subdomain: string): string | null {
    const sanitized = subdomain.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 40);
    if (sanitized.length < 3) return null;
    if (sanitized.startsWith('-') || sanitized.endsWith('-')) return null;
    return sanitized;
  }
}

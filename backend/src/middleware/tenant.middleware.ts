import { Injectable, NestMiddleware, NotFoundException, ForbiddenException } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { PrismaService } from '../prisma/prisma.service';
import { TenantStatus } from '@prisma/client';

@Injectable()
export class TenantMiddleware implements NestMiddleware {
  private readonly PUBLIC_PATHS = [
    '/api/tenants/register',
    '/api/tenants/check-subdomain',
    '/api/auth/login',
    '/api/auth/register',
    '/api/invitations/accept',
    '/api/invitations/verify',
  ];

  constructor(private readonly prisma: PrismaService) {}

  async use(req: Request, res: Response, next: NextFunction) {
    const path = req.path;

    if (this.PUBLIC_PATHS.some((p) => path.startsWith(p))) {
      return next();
    }

    const tenantInfo = this.extractTenantFromRequest(req);

    if (!tenantInfo) {
      throw new NotFoundException('Tenant not found from request domain');
    }

    const tenant = await this.prisma.tenant.findFirst({
      where: {
        OR: [
          { subdomain: tenantInfo.subdomain },
          { customDomain: tenantInfo.host },
        ],
      },
      select: {
        id: true,
        schemaName: true,
        status: true,
        primaryColor: true,
        secondaryColor: true,
        logoUrl: true,
        name: true,
      },
    });

    if (!tenant) {
      throw new NotFoundException('Tenant does not exist');
    }

    if (tenant.status === TenantStatus.SUSPENDED) {
      throw new ForbiddenException('Tenant account has been suspended');
    }

    if (tenant.status === TenantStatus.TRIAL_EXPIRED) {
      throw new ForbiddenException('Trial period has expired, please upgrade your plan');
    }

    (req as any).tenantId = tenant.id;
    (req as any).schemaName = tenant.schemaName;
    (req as any).tenantConfig = {
      id: tenant.id,
      name: tenant.name,
      primaryColor: tenant.primaryColor,
      secondaryColor: tenant.secondaryColor,
      logoUrl: tenant.logoUrl,
    };

    next();
  }

  private extractTenantFromRequest(req: Request): { subdomain?: string; host: string } | null {
    const host = req.headers.host?.split(':')[0] || '';
    const baseDomain = process.env.BASE_DOMAIN || 'saas.localhost';

    if (host.endsWith(`.${baseDomain}`)) {
      const subdomain = host.replace(`.${baseDomain}`, '');
      return { subdomain, host };
    }

    if (host === baseDomain || host === 'localhost' || host === '127.0.0.1') {
      const subdomainFromHeader = req.headers['x-tenant-subdomain'] as string;
      if (subdomainFromHeader) {
        return { subdomain: subdomainFromHeader, host };
      }
    }

    return { host };
  }
}

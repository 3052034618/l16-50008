import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { ApiUsageService } from './api-usage.service';

@Injectable()
export class ApiUsageMiddleware implements NestMiddleware {
  constructor(private readonly apiUsageService: ApiUsageService) {}

  private readonly EXCLUDED_PATHS = [
    '/api/tenants/register',
    '/api/tenants/check-subdomain',
    '/api/invitations/verify',
  ];

  private readonly EXCLUDED_METHODS = ['OPTIONS', 'HEAD'];

  use(req: Request, res: Response, next: NextFunction) {
    next();

    const tenantId = (req as any).tenantId;
    const path = req.path;
    const method = req.method;

    if (!tenantId) return;
    if (this.EXCLUDED_METHODS.includes(method)) return;
    if (this.EXCLUDED_PATHS.some((p) => path.startsWith(p))) return;
    if (!path.startsWith('/api/')) return;

    const apiEndpoint = `${method} ${this.normalizePath(path)}`;

    this.apiUsageService.recordApiCall(tenantId, apiEndpoint).catch((e) => {
      console.error('Failed to record API usage:', e);
    });
  }

  private normalizePath(path: string): string {
    const apiIndex = path.indexOf('/api/');
    return path.slice(apiIndex);
  }
}

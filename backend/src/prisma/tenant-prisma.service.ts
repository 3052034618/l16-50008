import { Injectable, Scope, REQUEST } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { Request } from 'express';
import { Inject } from '@nestjs/common';

@Injectable({ scope: Scope.REQUEST })
export class TenantPrismaService {
  private prismaClients: Map<string, PrismaClient> = new Map();

  constructor(@Inject(REQUEST) private readonly request: Request) {}

  private getTenantId(): string | null {
    return (this.request as any).tenantId || null;
  }

  private getSchemaName(): string | null {
    return (this.request as any).schemaName || null;
  }

  async forTenant(): Promise<PrismaClient> {
    const schemaName = this.getSchemaName();
    if (!schemaName) {
      throw new Error('Tenant context not found');
    }

    if (!this.prismaClients.has(schemaName)) {
      const client = new PrismaClient({
        datasources: {
          db: {
            url: this.buildSchemaUrl(schemaName),
          },
        },
      });
      await client.$connect();
      this.prismaClients.set(schemaName, client);
    }

    return this.prismaClients.get(schemaName)!;
  }

  async createTenantSchema(schemaName: string, schemaSql: string): Promise<void> {
    const baseClient = new PrismaClient();
    try {
      await baseClient.$executeRawUnsafe(`CREATE SCHEMA IF NOT EXISTS "${schemaName}"`);
      const tableSql = schemaSql
        .replace(/__tenant_/g, `"${schemaName}".`)
        .replace(/"/g, '"');
      await baseClient.$executeRawUnsafe(tableSql);
    } finally {
      await baseClient.$disconnect();
    }
  }

  private buildSchemaUrl(schemaName: string): string {
    const baseUrl = process.env.DATABASE_URL || '';
    if (baseUrl.includes('schema=')) {
      return baseUrl.replace(/schema=[^&]*/, `schema=${schemaName}`);
    }
    return baseUrl.includes('?')
      ? `${baseUrl}&schema=${schemaName}`
      : `${baseUrl}?schema=${schemaName}`;
  }
}

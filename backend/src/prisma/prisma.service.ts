import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }

  async executeRawQuery(query: string, params: any[] = []) {
    return this.$executeRawUnsafe(query, ...params);
  }

  async queryRaw<T = any>(query: string, params: any[] = []): Promise<T[]> {
    return this.$queryRawUnsafe<T[]>(query, ...params);
  }
}

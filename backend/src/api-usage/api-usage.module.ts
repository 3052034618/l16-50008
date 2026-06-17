import { Module, NestModule, MiddlewareConsumer } from '@nestjs/common';
import { ApiUsageService } from './api-usage.service';
import { ApiUsageController } from './api-usage.controller';
import { ApiUsageMiddleware } from './api-usage.middleware';

@Module({
  controllers: [ApiUsageController],
  providers: [ApiUsageService],
  exports: [ApiUsageService],
})
export class ApiUsageModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(ApiUsageMiddleware).forRoutes('*');
  }
}

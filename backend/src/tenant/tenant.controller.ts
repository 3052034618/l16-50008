import { Controller, Post, Get, Put, Body, Param, UseGuards, Req } from '@nestjs/common';
import { IsString, IsEmail, MinLength, IsOptional, IsEnum } from 'class-validator';
import { TenantService } from './tenant.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard, Roles } from '../auth/roles.guard';
import { Role, BillingTier } from '@prisma/client';
import { Request } from 'express';

class RegisterTenantDto {
  @IsString()
  @MinLength(2)
  companyName: string;

  @IsString()
  @MinLength(3)
  subdomain: string;

  @IsOptional()
  @IsString()
  customDomain?: string;

  @IsEmail()
  contactEmail: string;

  @IsString()
  @MinLength(2)
  ownerName: string;

  @IsEmail()
  ownerEmail: string;

  @IsString()
  @MinLength(8)
  ownerPassword: string;
}

class UpdateTenantDto {
  @IsOptional()
  @IsString()
  companyName?: string;

  @IsOptional()
  @IsString()
  customDomain?: string;
}

class UpdateTierDto {
  @IsEnum(BillingTier)
  tier: BillingTier;
}

@Controller('tenants')
export class TenantController {
  constructor(private readonly tenantService: TenantService) {}

  @Get('check-subdomain/:subdomain')
  checkSubdomain(@Param('subdomain') subdomain: string) {
    return this.tenantService.checkSubdomainAvailable(subdomain);
  }

  @Post('register')
  register(@Body() dto: RegisterTenantDto) {
    return this.tenantService.registerTenant(dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.OWNER, Role.ADMIN)
  @Get('current')
  getCurrentTenant(@Req() req: Request) {
    const tenantId = (req as any).tenantId;
    return this.tenantService.getTenantById(tenantId);
  }

  @Get('config')
  getTenantConfig(@Req() req: Request) {
    const tenantId = (req as any).tenantId;
    return this.tenantService.getTenantConfig(tenantId);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.OWNER, Role.ADMIN)
  @Put('current')
  updateTenant(
    @Body() dto: UpdateTenantDto,
    @Req() req: Request,
  ) {
    const tenantId = (req as any).tenantId;
    const userId = (req as any).user?.userId;
    const ip = req.ip;
    return this.tenantService.updateTenant(tenantId, dto, userId, ip);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.OWNER)
  @Put('billing-tier')
  updateBillingTier(
    @Body() dto: UpdateTierDto,
    @Req() req: Request,
  ) {
    const tenantId = (req as any).tenantId;
    const userId = (req as any).user?.userId;
    return this.tenantService.updateBillingTier(tenantId, dto.tier, userId);
  }
}

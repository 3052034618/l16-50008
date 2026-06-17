import { Controller, Get, Put, Body, UseGuards, Req, Res, Header } from '@nestjs/common';
import { IsString, IsOptional } from 'class-validator';
import { ThemeService } from './theme.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard, Roles } from '../auth/roles.guard';
import { Role } from '@prisma/client';
import { Request, Response } from 'express';

class UpdateThemeDto {
  @IsOptional()
  @IsString()
  primaryColor?: string;

  @IsOptional()
  @IsString()
  secondaryColor?: string;

  @IsOptional()
  @IsString()
  logoUrl?: string;
}

@Controller('theme')
export class ThemeController {
  constructor(private readonly themeService: ThemeService) {}

  @Get()
  getTheme(@Req() req: Request) {
    const tenantId = (req as any).tenantId;
    return this.themeService.getTheme(tenantId);
  }

  @Get('variables.css')
  @Header('Content-Type', 'text/css')
  @Header('Cache-Control', 'public, max-age=300')
  async getCssVariables(@Req() req: Request, @Res() res: Response) {
    const tenantId = (req as any).tenantId;
    const css = await this.themeService.getCssVariables(tenantId);
    res.send(css);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.OWNER, Role.ADMIN)
  @Put()
  updateTheme(
    @Body() dto: UpdateThemeDto,
    @Req() req: Request,
  ) {
    const tenantId = (req as any).tenantId;
    const userId = (req as any).user?.userId;
    return this.themeService.updateTheme(tenantId, dto, userId, req.ip);
  }
}

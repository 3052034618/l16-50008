import { Controller, Post, Get, Body, Req, UseGuards } from '@nestjs/common';
import { IsEmail, IsString, MinLength } from 'class-validator';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { Request } from 'express';

class LoginDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  password: string;
}

class RegisterDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  password: string;

  @IsString()
  @MinLength(1)
  firstName: string;

  @IsString()
  lastName: string;
}

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  login(@Body() dto: LoginDto, @Req() req: Request) {
    const tenantId = (req as any).tenantId;
    const schemaName = (req as any).schemaName;
    return this.authService.login(tenantId, schemaName, dto.email, dto.password, req.ip);
  }

  @Post('register')
  register(@Body() dto: RegisterDto, @Req() req: Request) {
    const tenantId = (req as any).tenantId;
    const schemaName = (req as any).schemaName;
    return this.authService.registerTenantUser(
      tenantId,
      schemaName,
      dto,
      undefined,
      req.ip,
    );
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  getCurrentUser(@Req() req: Request) {
    const tenantId = (req as any).tenantId;
    const schemaName = (req as any).schemaName;
    const userId = (req as any).user?.userId;
    return this.authService.getCurrentUser(tenantId, schemaName, userId);
  }
}

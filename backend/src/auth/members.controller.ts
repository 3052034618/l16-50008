import { Controller, Get, Put, Delete, Param, UseGuards, Req, Body } from '@nestjs/common';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { RolesGuard, Roles } from './roles.guard';
import { Role } from '@prisma/client';
import { Request } from 'express';
import { IsEnum, IsOptional } from 'class-validator';

class UpdateRoleDto {
  @IsEnum(Role)
  role: Role;
}

@Controller('members')
@UseGuards(JwtAuthGuard, RolesGuard)
export class MembersController {
  constructor(private readonly authService: AuthService) {}

  @Roles(Role.OWNER, Role.ADMIN, Role.MEMBER)
  @Get()
  getMembers(@Req() req: Request) {
    const tenantId = (req as any).tenantId;
    const schemaName = (req as any).schemaName;
    return this.authService.getMembers(tenantId, schemaName);
  }

  @Roles(Role.OWNER, Role.ADMIN)
  @Put(':userId/role')
  updateRole(
    @Param('userId') userId: string,
    @Body() dto: UpdateRoleDto,
    @Req() req: Request,
  ) {
    const tenantId = (req as any).tenantId;
    const actorUserId = (req as any).user?.userId;
    return this.authService.updateMemberRole(tenantId, userId, dto.role, actorUserId, req.ip);
  }

  @Roles(Role.OWNER, Role.ADMIN)
  @Delete(':userId')
  removeMember(
    @Param('userId') userId: string,
    @Req() req: Request,
  ) {
    const tenantId = (req as any).tenantId;
    const actorUserId = (req as any).user?.userId;
    return this.authService.removeMember(tenantId, userId, actorUserId, req.ip);
  }
}

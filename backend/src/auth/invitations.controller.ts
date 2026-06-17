import { Controller, Post, Get, Put, Param, Body, UseGuards, Req, BadRequestException, NotFoundException } from '@nestjs/common';
import { IsEmail, IsEnum, IsOptional } from 'class-validator';
import { JwtAuthGuard } from './jwt-auth.guard';
import { RolesGuard, Roles } from './roles.guard';
import { Role, InvitationStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { Request } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { AuthService } from './auth.service';
import { AuditService } from '../audit/audit.service';

class CreateInvitationDto {
  @IsEmail()
  email: string;

  @IsOptional()
  @IsEnum(Role)
  role?: Role;
}

class AcceptInvitationDto {
  token: string;
  firstName: string;
  lastName: string;
  password: string;
}

@Controller('invitations')
export class InvitationsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authService: AuthService,
    private readonly auditService: AuditService,
  ) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.OWNER, Role.ADMIN)
  @Post()
  async createInvitation(
    @Body() dto: CreateInvitationDto,
    @Req() req: Request,
  ) {
    const tenantId = (req as any).tenantId;
    const inviterId = (req as any).user?.userId;

    const existingMember = await this.prisma.tenantMember.findFirst({
      where: {
        tenantId,
        tenant: {
          schemaName: (req as any).schemaName,
        },
      },
    });

    const schemaName = (req as any).schemaName;
    const existingUsers = await this.prisma.queryRaw<any[]>(
      `SELECT id FROM "${schemaName}"."_tenant_users" WHERE email = $1`,
      [dto.email.toLowerCase()],
    );

    if (existingUsers && existingUsers.length > 0) {
      const alreadyMember = await this.prisma.tenantMember.findUnique({
        where: { tenantId_userId: { tenantId, userId: existingUsers[0].id } },
      });
      if (alreadyMember) {
        throw new BadRequestException('User is already a member of this tenant');
      }
    }

    const pending = await this.prisma.invitation.findFirst({
      where: { tenantId, email: dto.email.toLowerCase(), status: InvitationStatus.PENDING },
    });

    if (pending) {
      return pending;
    }

    const token = uuidv4();
    const invitation = await this.prisma.invitation.create({
      data: {
        tenantId,
        email: dto.email.toLowerCase(),
        role: dto.role || Role.MEMBER,
        token,
        invitedBy: inviterId,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    await this.auditService.logAction(
      tenantId,
      inviterId,
      'INVITATION_CREATED',
      'invitation',
      invitation.id,
      { email: dto.email, role: dto.role },
      req.ip,
    );

    return {
      ...invitation,
      inviteUrl: `/invitations/accept?token=${token}`,
    };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.OWNER, Role.ADMIN, Role.MEMBER)
  @Get()
  async listInvitations(@Req() req: Request) {
    const tenantId = (req as any).tenantId;
    return this.prisma.invitation.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
    });
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.OWNER, Role.ADMIN)
  @Put(':id/revoke')
  async revokeInvitation(
    @Param('id') id: string,
    @Req() req: Request,
  ) {
    const tenantId = (req as any).tenantId;
    const actorUserId = (req as any).user?.userId;

    const updated = await this.prisma.invitation.update({
      where: { id, tenantId },
      data: { status: InvitationStatus.REVOKED },
    });

    await this.auditService.logAction(
      tenantId,
      actorUserId,
      'INVITATION_REVOKED',
      'invitation',
      id,
      {},
      req.ip,
    );

    return updated;
  }

  @Get('verify/:token')
  async verifyInvitation(@Param('token') token: string) {
    const invitation = await this.prisma.invitation.findUnique({
      where: { token },
      include: { tenant: { select: { name: true, subdomain: true } } },
    });

    if (!invitation) {
      throw new NotFoundException('Invitation not found');
    }

    if (invitation.status !== InvitationStatus.PENDING) {
      throw new BadRequestException(`Invitation is ${invitation.status.toLowerCase()}`);
    }

    if (new Date() > invitation.expiresAt) {
      throw new BadRequestException('Invitation has expired');
    }

    return {
      email: invitation.email,
      role: invitation.role,
      tenantName: invitation.tenant.name,
      tenantSubdomain: invitation.tenant.subdomain,
    };
  }

  @Post('accept')
  async acceptInvitation(
    @Body() dto: AcceptInvitationDto,
    @Req() req: Request,
  ) {
    const invitation = await this.prisma.invitation.findUnique({
      where: { token: dto.token },
      include: { tenant: true },
    });

    if (!invitation) {
      throw new NotFoundException('Invitation not found');
    }

    if (invitation.status !== InvitationStatus.PENDING) {
      throw new BadRequestException(`Invitation is ${invitation.status.toLowerCase()}`);
    }

    if (new Date() > invitation.expiresAt) {
      await this.prisma.invitation.update({
        where: { id: invitation.id },
        data: { status: InvitationStatus.EXPIRED },
      });
      throw new BadRequestException('Invitation has expired');
    }

    const tenant = invitation.tenant;
    (req as any).tenantId = tenant.id;
    (req as any).schemaName = tenant.schemaName;

    try {
      await this.authService.registerTenantUser(
        tenant.id,
        tenant.schemaName,
        {
          email: invitation.email,
          password: dto.password,
          firstName: dto.firstName,
          lastName: dto.lastName,
        },
        invitation.invitedBy,
        req.ip,
      );
    } catch (e) {
      if (e.message.includes('already exists')) {
        const users = await this.prisma.queryRaw<any[]>(
          `SELECT id FROM "${tenant.schemaName}"."_tenant_users" WHERE email = $1`,
          [invitation.email],
        );
        if (users && users.length > 0) {
          const existing = await this.prisma.tenantMember.findUnique({
            where: { tenantId_userId: { tenantId: tenant.id, userId: users[0].id } },
          });
          if (!existing) {
            await this.prisma.tenantMember.create({
              data: {
                tenantId: tenant.id,
                userId: users[0].id,
                role: invitation.role,
              },
            });
          }
        }
      } else {
        throw e;
      }
    }

    const users = await this.prisma.queryRaw<any[]>(
      `SELECT id FROM "${tenant.schemaName}"."_tenant_users" WHERE email = $1`,
      [invitation.email],
    );
    if (users && users.length > 0) {
      await this.prisma.tenantMember.update({
        where: { tenantId_userId: { tenantId: tenant.id, userId: users[0].id } },
        data: { role: invitation.role },
      });
    }

    await this.prisma.invitation.update({
      where: { id: invitation.id },
      data: {
        status: InvitationStatus.ACCEPTED,
        acceptedAt: new Date(),
      },
    });

    return {
      success: true,
      redirectUrl: `https://${tenant.subdomain}.${process.env.BASE_DOMAIN || 'saas.localhost'}/login`,
    };
  }
}

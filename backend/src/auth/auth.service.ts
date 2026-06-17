import { Injectable, UnauthorizedException, BadRequestException, NotFoundException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { v4 as uuidv4 } from 'uuid';
import { Role } from '@prisma/client';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly auditService: AuditService,
  ) {}

  async validateUser(tenantId: string, schemaName: string, email: string, password: string) {
    const users = await this.prisma.queryRaw<any[]>(
      `SELECT id, email, "passwordHash", "firstName", "lastName", "isActive" FROM "${schemaName}"."_tenant_users" WHERE email = $1`,
      [email.toLowerCase()],
    );

    if (!users || users.length === 0) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const user = users[0];

    if (!user.isActive) {
      throw new UnauthorizedException('Account is disabled');
    }

    const passwordValid = await bcrypt.compare(password, user.passwordHash);
    if (!passwordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const membership = await this.prisma.tenantMember.findUnique({
      where: { tenantId_userId: { tenantId, userId: user.id } },
      select: { role: true },
    });

    if (!membership) {
      throw new UnauthorizedException('User is not a member of this tenant');
    }

    await this.prisma.executeRawQuery(
      `UPDATE "${schemaName}"."_tenant_users" SET "lastLoginAt" = CURRENT_TIMESTAMP WHERE id = $1`,
      [user.id],
    );

    return {
      userId: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: membership.role,
    };
  }

  async login(tenantId: string, schemaName: string, email: string, password: string, ip?: string) {
    const user = await this.validateUser(tenantId, schemaName, email, password);

    const payload = {
      sub: user.userId,
      tenantId,
      email: user.email,
      role: user.role,
    };

    const accessToken = this.jwtService.sign(payload);

    await this.auditService.logAction(
      tenantId,
      user.userId,
      'USER_LOGIN',
      'user',
      user.userId,
      { email: user.email },
      ip,
    );

    return {
      accessToken,
      user: {
        id: user.userId,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
      },
    };
  }

  async registerTenantUser(
    tenantId: string,
    schemaName: string,
    data: { email: string; password: string; firstName: string; lastName: string },
    invitedBy?: string,
    ip?: string,
  ) {
    const existing = await this.prisma.queryRaw<any[]>(
      `SELECT id FROM "${schemaName}"."_tenant_users" WHERE email = $1`,
      [data.email.toLowerCase()],
    );

    if (existing && existing.length > 0) {
      throw new ConflictException('User with this email already exists');
    }

    const userId = uuidv4();
    const passwordHash = await bcrypt.hash(data.password, 10);

    await this.prisma.executeRawQuery(
      `INSERT INTO "${schemaName}"."_tenant_users" (id, email, "passwordHash", "firstName", "lastName", "createdAt", "updatedAt") VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
      [userId, data.email.toLowerCase(), passwordHash, data.firstName, data.lastName],
    );

    try {
      await this.prisma.tenantMember.create({
        data: { tenantId, userId, role: invitedBy ? Role.MEMBER : Role.OWNER },
      });
    } catch (e) {
      // owner was already created during tenant registration, skip if exists
      if (!invitedBy) {
        throw e;
      }
    }

    await this.auditService.logAction(
      tenantId,
      invitedBy || userId,
      'USER_REGISTERED',
      'user',
      userId,
      { email: data.email },
      ip,
    );

    return { userId, email: data.email };
  }

  async getMembers(tenantId: string, schemaName: string) {
    const members = await this.prisma.tenantMember.findMany({
      where: { tenantId },
      select: { userId: true, role: true, joinedAt: true },
    });

    if (members.length === 0) return [];

    const userIds = members.map((m) => `'${m.userId}'`).join(',');
    const users = await this.prisma.queryRaw<any[]>(
      `SELECT id, email, "firstName", "lastName", "isActive", "lastLoginAt" FROM "${schemaName}"."_tenant_users" WHERE id IN (${userIds})`,
    );

    const userMap = new Map(users.map((u) => [u.id, u]));

    return members.map((m) => ({
      ...m,
      user: userMap.get(m.userId) || null,
    }));
  }

  async updateMemberRole(
    tenantId: string,
    targetUserId: string,
    newRole: Role,
    actorUserId: string,
    ip?: string,
  ) {
    const updated = await this.prisma.tenantMember.update({
      where: { tenantId_userId: { tenantId, userId: targetUserId } },
      data: { role: newRole },
    });

    await this.auditService.logAction(
      tenantId,
      actorUserId,
      'MEMBER_ROLE_UPDATED',
      'member',
      targetUserId,
      { newRole },
      ip,
    );

    return updated;
  }

  async removeMember(tenantId: string, targetUserId: string, actorUserId: string, ip?: string) {
    if (targetUserId === actorUserId) {
      throw new BadRequestException('Cannot remove yourself');
    }

    const member = await this.prisma.tenantMember.findUnique({
      where: { tenantId_userId: { tenantId, userId: targetUserId } },
    });

    if (member?.role === Role.OWNER) {
      throw new BadRequestException('Cannot remove tenant owner');
    }

    await this.prisma.tenantMember.delete({
      where: { tenantId_userId: { tenantId, userId: targetUserId } },
    });

    await this.auditService.logAction(
      tenantId,
      actorUserId,
      'MEMBER_REMOVED',
      'member',
      targetUserId,
      {},
      ip,
    );

    return { success: true };
  }

  async getCurrentUser(tenantId: string, schemaName: string, userId: string) {
    const users = await this.prisma.queryRaw<any[]>(
      `SELECT id, email, "firstName", "lastName", "avatarUrl", "isActive", "lastLoginAt", "createdAt" FROM "${schemaName}"."_tenant_users" WHERE id = $1`,
      [userId],
    );

    if (!users || users.length === 0) {
      throw new NotFoundException('User not found');
    }

    const membership = await this.prisma.tenantMember.findUnique({
      where: { tenantId_userId: { tenantId, userId } },
      select: { role: true, joinedAt: true },
    });

    return {
      ...users[0],
      role: membership?.role,
      joinedAt: membership?.joinedAt,
    };
  }
}

import { Injectable, CanActivate, ExecutionContext, SetMetadata, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '@prisma/client';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles) {
      return true;
    }

    const { user } = context.switchToHttp().getRequest();
    if (!user) {
      throw new ForbiddenException('Authentication required');
    }

    const hasPermission = requiredRoles.some((role) => this.roleHasPermission(user.role, role));
    if (!hasPermission) {
      throw new ForbiddenException('Insufficient permissions');
    }

    return true;
  }

  private roleHasPermission(userRole: Role, requiredRole: Role): boolean {
    const hierarchy: Record<Role, number> = {
      [Role.OWNER]: 4,
      [Role.ADMIN]: 3,
      [Role.MEMBER]: 2,
      [Role.VIEWER]: 1,
    };
    return hierarchy[userRole] >= hierarchy[requiredRole];
  }
}

import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get('JWT_SECRET'),
      passReqToCallback: true,
    });
  }

  async validate(req: any, payload: any) {
    const tenantId = (req as any).tenantId;

    if (payload.tenantId && payload.tenantId !== tenantId) {
      return null;
    }

    const membership = await this.prisma.tenantMember.findUnique({
      where: {
        tenantId_userId: {
          tenantId: tenantId || payload.tenantId,
          userId: payload.sub,
        },
      },
      select: { role: true },
    });

    if (!membership) {
      return null;
    }

    return {
      userId: payload.sub,
      tenantId: tenantId || payload.tenantId,
      email: payload.email,
      role: membership.role,
    };
  }
}

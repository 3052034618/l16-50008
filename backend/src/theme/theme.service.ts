import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class ThemeService {
  private readonly DEFAULT_THEME = {
    primaryColor: '#3b82f6',
    secondaryColor: '#6366f1',
    accentColor: '#ec4899',
    backgroundColor: '#ffffff',
    surfaceColor: '#f8fafc',
    textPrimary: '#0f172a',
    textSecondary: '#64748b',
    borderRadius: '8px',
    logoUrl: null as string | null,
  };

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async getTheme(tenantId: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      select: {
        primaryColor: true,
        secondaryColor: true,
        logoUrl: true,
        name: true,
      },
    });

    return {
      ...this.DEFAULT_THEME,
      primaryColor: tenant?.primaryColor || this.DEFAULT_THEME.primaryColor,
      secondaryColor: tenant?.secondaryColor || this.DEFAULT_THEME.secondaryColor,
      logoUrl: tenant?.logoUrl || this.DEFAULT_THEME.logoUrl,
      tenantName: tenant?.name || 'SaaS Platform',
      colors: this.generateColorPalette(
        tenant?.primaryColor || this.DEFAULT_THEME.primaryColor,
        tenant?.secondaryColor || this.DEFAULT_THEME.secondaryColor,
      ),
    };
  }

  async updateTheme(
    tenantId: string,
    data: {
      primaryColor?: string;
      secondaryColor?: string;
      logoUrl?: string;
    },
    actorUserId: string,
    ip?: string,
  ) {
    if (data.primaryColor && !this.isValidHexColor(data.primaryColor)) {
      throw new BadRequestException('Invalid primary color format');
    }
    if (data.secondaryColor && !this.isValidHexColor(data.secondaryColor)) {
      throw new BadRequestException('Invalid secondary color format');
    }

    const updated = await this.prisma.tenant.update({
      where: { id: tenantId },
      data: {
        ...(data.primaryColor ? { primaryColor: data.primaryColor } : {}),
        ...(data.secondaryColor ? { secondaryColor: data.secondaryColor } : {}),
        ...(data.logoUrl !== undefined ? { logoUrl: data.logoUrl } : {}),
      },
    });

    await this.auditService.logAction(
      tenantId,
      actorUserId,
      'THEME_UPDATED',
      'tenant',
      tenantId,
      { changes: data },
      ip,
    );

    return this.getTheme(tenantId);
  }

  async getCssVariables(tenantId: string): Promise<string> {
    const theme = await this.getTheme(tenantId);
    const palette = theme.colors;

    return `
:root {
  --color-primary: ${palette.primary};
  --color-primary-light: ${palette.primaryLight};
  --color-primary-dark: ${palette.primaryDark};
  --color-secondary: ${palette.secondary};
  --color-secondary-light: ${palette.secondaryLight};
  --color-secondary-dark: ${palette.secondaryDark};
  --color-accent: ${theme.accentColor};
  --color-background: ${theme.backgroundColor};
  --color-surface: ${theme.surfaceColor};
  --color-text-primary: ${theme.textPrimary};
  --color-text-secondary: ${theme.textSecondary};
  --border-radius: ${theme.borderRadius};
  --tenant-logo-url: ${theme.logoUrl ? `url(${theme.logoUrl})` : 'none'};
}
    `.trim();
  }

  private generateColorPalette(primaryHex: string, secondaryHex: string) {
    return {
      primary: primaryHex,
      primaryLight: this.adjustBrightness(primaryHex, 20),
      primaryDark: this.adjustBrightness(primaryHex, -20),
      secondary: secondaryHex,
      secondaryLight: this.adjustBrightness(secondaryHex, 20),
      secondaryDark: this.adjustBrightness(secondaryHex, -20),
    };
  }

  private adjustBrightness(hex: string, percent: number): string {
    const num = parseInt(hex.replace('#', ''), 16);
    const amt = Math.round(2.55 * percent);
    const R = Math.min(255, Math.max(0, (num >> 16) + amt));
    const G = Math.min(255, Math.max(0, ((num >> 8) & 0x00ff) + amt));
    const B = Math.min(255, Math.max(0, (num & 0x0000ff) + amt));
    return `#${((1 << 24) + (R << 16) + (G << 8) + B).toString(16).slice(1)}`;
  }

  private isValidHexColor(color: string): boolean {
    return /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(color);
  }
}

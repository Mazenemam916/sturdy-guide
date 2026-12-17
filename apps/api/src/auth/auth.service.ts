import {
  Injectable, UnauthorizedException, ConflictException,
  ForbiddenException, Logger, BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import * as argon2 from 'argon2';
import { randomBytes, createHash } from 'crypto';
import { authenticator } from 'otplib';
import { UserRole } from '@prisma/client';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(private prisma: PrismaService, private jwt: JwtService) {}

  async register(input: { email: string; password: string; fullName: string; phone?: string }) {
    const email = input.email.toLowerCase().trim();
    if (await this.prisma.user.findUnique({ where: { email } })) {
      throw new ConflictException('البريد مستخدم بالفعل');
    }
    if (input.password.length < 12) {
      throw new BadRequestException('كلمة المرور 12 حرفًا على الأقل');
    }
    const passwordHash = await argon2.hash(input.password, {
      type: argon2.argon2id, memoryCost: 65536, timeCost: 3, parallelism: 4,
    });
    // ملاحظة أمنية: التسجيل العام = customer فقط. لا يمكن تعيين role من الـclient.
    const user = await this.prisma.user.create({
      data: { email, passwordHash, fullName: input.fullName.trim(), phone: input.phone?.trim() || null, role: UserRole.customer },
      select: { id: true, email: true, fullName: true, role: true },
    });
    return this.issueTokens(user);
  }

  async login(input: { email: string; password: string; totpCode?: string; ipAddress?: string; userAgent?: string }) {
    const email = input.email.toLowerCase().trim();
    const user = await this.prisma.user.findUnique({ where: { email } });

    // Timing-safe: نتحقق دائمًا
    const valid = user
      ? await argon2.verify(user.passwordHash, input.password).catch(() => false)
      : await argon2.verify('$argon2id$v=19$m=65536,t=3,p=4$fake$fake', input.password).catch(() => false) && false;

    if (!user || !valid) throw new UnauthorizedException('بيانات الدخول غير صحيحة');
    if (user.status !== 'active') throw new ForbiddenException('الحساب موقوف');

    // 2FA enforcement
    const requires2fa = user.role === UserRole.owner || user.role === UserRole.admin;
    if (user.totpEnabled || requires2fa) {
      if (!input.totpCode) throw new UnauthorizedException('رمز TOTP مطلوب');
      if (!user.totpSecret || !authenticator.verify({ token: input.totpCode, secret: user.totpSecret })) {
        this.logger.warn(`2FA failed for ${user.email} from ${input.ipAddress}`);
        throw new UnauthorizedException('رمز TOTP غير صحيح');
      }
    }

    await this.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    return this.issueTokens(
      { id: user.id, email: user.email, fullName: user.fullName, role: user.role },
      { ipAddress: input.ipAddress, userAgent: input.userAgent },
    );
  }

  async refresh(rawRefreshToken: string) {
    const hash = createHash('sha256').update(rawRefreshToken).digest('hex');
    const session = await this.prisma.userSession.findUnique({
      where: { refreshTokenHash: hash },
      include: { user: { select: { id: true, email: true, fullName: true, role: true, status: true } } },
    });
    if (!session) throw new UnauthorizedException('الجلسة غير صالحة');
    if (session.revokedAt) throw new UnauthorizedException('الجلسة ملغاة');
    if (session.expiresAt < new Date()) throw new UnauthorizedException('انتهت الجلسة');
    if (session.user.status !== 'active') throw new ForbiddenException('الحساب موقوف');

    // Rotation
    await this.prisma.userSession.update({ where: { id: session.id }, data: { revokedAt: new Date() } });
    return this.issueTokens(session.user);
  }

  async logout(rawRefreshToken: string) {
    const hash = createHash('sha256').update(rawRefreshToken).digest('hex');
    await this.prisma.userSession.updateMany({
      where: { refreshTokenHash: hash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { ok: true };
  }

  async logoutAll(userId: string) {
    await this.prisma.userSession.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { ok: true };
  }

  // 2FA setup
  async setup2fa(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException();
    if (user.totpEnabled) throw new BadRequestException('TOTP مفعّل بالفعل');
    const secret = authenticator.generateSecret();
    const otpauth = authenticator.keyuri(user.email, 'MazenPlatform', secret);
    const backupCodes = Array.from({ length: 10 }, () => randomBytes(4).toString('hex'));
    await this.prisma.user.update({
      where: { id: userId },
      data: { totpSecret: secret, totpBackupCodes: backupCodes },
    });
    return { secret, otpauth, backupCodes };
  }

  async enable2fa(userId: string, code: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user?.totpSecret) throw new BadRequestException('ابدأ الإعداد أولًا');
    if (!authenticator.verify({ token: code, secret: user.totpSecret })) {
      throw new BadRequestException('رمز غير صحيح');
    }
    await this.prisma.user.update({ where: { id: userId }, data: { totpEnabled: true } });
    return { ok: true };
  }

  private async issueTokens(
    user: { id: string; email: string; fullName: string; role: UserRole },
    meta: { ipAddress?: string; userAgent?: string } = {},
  ) {
    const accessToken = await this.jwt.signAsync(
      { sub: user.id, email: user.email, role: user.role },
      { expiresIn: process.env.JWT_ACCESS_EXPIRES || '15m', secret: process.env.JWT_ACCESS_SECRET },
    );
    const refreshToken = randomBytes(48).toString('base64url');
    const refreshTokenHash = createHash('sha256').update(refreshToken).digest('hex');
    await this.prisma.userSession.create({
      data: {
        userId: user.id,
        refreshTokenHash,
        ipAddress: meta.ipAddress ?? null,
        userAgent: meta.userAgent ?? null,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    });
    return { accessToken, refreshToken, user };
  }
  }

import { Injectable, ForbiddenException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ProvidersService {
  constructor(private prisma: PrismaService) {}

  async apply(userId: string, input: {
    publicName: string; bio?: string; publicPhone?: string;
    address?: string; city: string; serviceAreas?: string[];
  }) {
    const existing = await this.prisma.provider.findUnique({ where: { userId } });
    if (existing) throw new ForbiddenException('لديك ملف مقدم خدمة بالفعل');

    return this.prisma.$transaction(async (tx) => {
      const provider = await tx.provider.create({
        data: {
          userId,
          publicName: input.publicName,
          bio: input.bio,
          publicPhone: input.publicPhone,
          address: input.address,
          city: input.city,
        },
      });
      if (input.serviceAreas?.length) {
        await tx.serviceArea.createMany({
          data: input.serviceAreas.map(area => ({ providerId: provider.id, city: input.city, area })),
        });
      }
      // ترقية المستخدم إلى provider
      await tx.user.update({ where: { id: userId }, data: { role: 'provider' } });
      return provider;
    });
  }

  async getMine(userId: string) {
    const p = await this.prisma.provider.findUnique({ where: { userId }, include: { serviceAreas: true } });
    if (!p) throw new NotFoundException('لا يوجد ملف مقدم خدمة');
    return p;
  }

  async listServices(providerId: string) {
    return this.prisma.service.findMany({ where: { providerId }, orderBy: { createdAt: 'desc' } });
  }

  async createService(userId: string, input: {
    categorySlug: string; title: string; description?: string;
    city: string; pricingUnit?: string; priceFrom?: number; priceTo?: number;
    metadata?: Record<string, unknown>;
  }) {
    const provider = await this.prisma.provider.findUnique({ where: { userId } });
    if (!provider) throw new ForbiddenException('أنشئ ملف مقدم خدمة أولًا');
    if (provider.verificationStatus !== 'verified') {
      throw new ForbiddenException('الحساب بانتظار اعتماد المالك');
    }
    return this.prisma.service.create({
      data: {
        providerId: provider.id,
        categorySlug: input.categorySlug,
        title: input.title,
        description: input.description,
        city: input.city,
        pricingUnit: input.pricingUnit || 'للخدمة',
        priceFrom: input.priceFrom, priceTo: input.priceTo,
        metadata: (input.metadata || {}) as any,
      },
    });
  }
        }

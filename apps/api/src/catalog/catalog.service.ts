import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CatalogService {
  constructor(private prisma: PrismaService) {}

  async categories() {
    return this.prisma.category.findMany({
      where: { isActive: true, parentSlug: null },
      orderBy: { sortOrder: 'asc' },
      include: { children: { where: { isActive: true }, orderBy: { sortOrder: 'asc' } } },
    });
  }

  async services(filter: { category?: string; city?: string; q?: string; limit?: number }) {
    const where: any = { isActive: true, provider: { verificationStatus: 'verified' } };
    if (filter.category) where.categorySlug = filter.category;
    if (filter.city) where.city = { contains: filter.city, mode: 'insensitive' };
    if (filter.q) {
      where.OR = [
        { title: { contains: filter.q, mode: 'insensitive' } },
        { description: { contains: filter.q, mode: 'insensitive' } },
        { provider: { publicName: { contains: filter.q, mode: 'insensitive' } } },
      ];
    }
    return this.prisma.service.findMany({
      where, take: Math.min(filter.limit || 50, 100),
      orderBy: { createdAt: 'desc' },
      include: { provider: { select: { publicName: true, city: true, rating: true, ratingCount: true } } },
    }).then(rows => rows.map(s => ({
      id: s.id, title: s.title, description: s.description, city: s.city,
      categorySlug: s.categorySlug, pricingUnit: s.pricingUnit,
      priceFrom: s.priceFrom, priceTo: s.priceTo, currency: s.currency,
      providerName: s.provider.publicName, providerCity: s.provider.city,
      providerRating: s.provider.rating, providerRatingCount: s.provider.ratingCount,
      metadata: s.metadata,
    })));
  }
                        }

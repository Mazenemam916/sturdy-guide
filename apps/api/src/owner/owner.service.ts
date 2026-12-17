import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class OwnerService {
  constructor(private prisma: PrismaService) {}

  async overview() {
    const [users, providers, providersPending, providersVerified, servicesActive, ordersTotal, ordersByStatus, payments, ledgerEntries] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.provider.count(),
      this.prisma.provider.count({ where: { verificationStatus: 'pending' } }),
      this.prisma.provider.count({ where: { verificationStatus: 'verified' } }),
      this.prisma.service.count({ where: { isActive: true } }),
      this.prisma.order.count(),
      this.prisma.order.groupBy({ by: ['status'], _count: true }),
      this.prisma.payment.count(),
      this.prisma.paymentTransaction.count(),
    ]);
    return {
      users, providers, providers_pending: providersPending, providers_verified: providersVerified,
      services_active: servicesActive, orders_total: ordersTotal,
      orders_by_status: Object.fromEntries(ordersByStatus.map(o => [o.status, o._count])),
      payments_records: payments, ledger_entries: ledgerEntries,
      notice: 'الأرقام من قاعدة البيانات. لا تُعد إيرادًا محصلًا بدون تسويات فعلية.',
    };
  }

  async pendingApplications() {
    return this.prisma.provider.findMany({
      where: { verificationStatus: 'pending' },
      include: { user: { select: { email: true, fullName: true } } },
      orderBy: { createdAt: 'asc' },
    }).then(rows => rows.map(p => ({
      id: p.id, public_name: p.publicName, email: p.user.email,
      city: p.city, public_phone: p.publicPhone, created_at: p.createdAt,
    })));
  }

  async decideApplication(providerId: string, status: 'verified' | 'rejected', ownerId: string, note?: string) {
    const provider = await this.prisma.provider.findUnique({ where: { id: providerId } });
    if (!provider) throw new NotFoundException();
    return this.prisma.provider.update({
      where: { id: providerId },
      data: {
        verificationStatus: status,
        verificationNotes: note,
        verifiedAt: status === 'verified' ? new Date() : null,
        verifiedBy: status === 'verified' ? ownerId : null,
      },
    });
  }

  async allServices() {
    return this.prisma.service.findMany({
      include: { provider: { select: { publicName: true } }, category: { select: { titleAr: true } } },
      orderBy: { createdAt: 'desc' }, take: 200,
    }).then(rows => rows.map(s => ({
      id: s.id, title: s.title, provider_name: s.provider.publicName,
      category_title: s.category.titleAr, category_slug: s.categorySlug,
      city: s.city, is_active: s.isActive,
    })));
  }

  async toggleService(id: string, isActive: boolean) {
    return this.prisma.service.update({ where: { id }, data: { isActive } });
  }

  async allUsers() {
    return this.prisma.user.findMany({
      select: { id: true, fullName: true, email: true, phone: true, role: true, status: true, createdAt: true },
      orderBy: { createdAt: 'desc' }, take: 200,
    }).then(rows => rows.map(u => ({
      id: u.id, full_name: u.fullName, email: u.email, phone: u.phone,
      role: u.role, is_active: u.status === 'active', created_at: u.createdAt,
    })));
  }

  async toggleUser(id: string, isActive: boolean) {
    return this.prisma.user.update({
      where: { id },
      data: { status: isActive ? 'active' : 'suspended' },
    });
  }

  async auditLogs() {
    return this.prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' }, take: 200,
      include: { actor: { select: { email: true } } },
    });
  }
      }

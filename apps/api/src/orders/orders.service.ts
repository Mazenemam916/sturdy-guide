import {
  Injectable, NotFoundException, ForbiddenException,
  BadRequestException, Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { OrderStatus, Prisma } from '@prisma/client';
import { canTransition } from './order-state-machine';
import { randomBytes } from 'crypto';

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(private prisma: PrismaService) {}

  private generatePublicCode(): string {
    return 'MZN-' + randomBytes(4).toString('hex').toUpperCase();
  }

  async create(customerId: string, input: {
    serviceId: string;
    details: Record<string, unknown>;
    locationText?: string;
    scheduledAt?: string;
  }) {
    const service = await this.prisma.service.findUnique({
      where: { id: input.serviceId },
      include: { provider: { include: { user: true } } },
    });
    if (!service || !service.isActive) throw new NotFoundException('الخدمة غير متاحة');
    if (service.provider.verificationStatus !== 'verified') {
      throw new BadRequestException('مقدم الخدمة غير معتمد بعد');
    }

    let scheduledAt: Date | null = null;
    if (input.scheduledAt) {
      scheduledAt = new Date(input.scheduledAt);
      if (isNaN(scheduledAt.getTime()) || scheduledAt <= new Date()) {
        throw new BadRequestException('الموعد يجب أن يكون في المستقبل');
      }
    }

    const order = await this.prisma.order.create({
      data: {
        publicCode: this.generatePublicCode(),
        customerId,
        providerId: service.provider.userId,
        serviceId: service.id,
        categorySlug: service.categorySlug,
        title: service.title,
        details: input.details as Prisma.InputJsonValue,
        locationText: input.locationText || null,
        scheduledAt,
        serviceSnapshot: {
          title: service.title,
          description: service.description,
          priceFrom: service.priceFrom?.toString(),
          priceTo: service.priceTo?.toString(),
          pricingUnit: service.pricingUnit,
          currency: service.currency,
        } as Prisma.InputJsonValue,
        providerSnapshot: {
          publicName: service.provider.publicName,
          publicPhone: service.provider.publicPhone,
          city: service.provider.city,
        } as Prisma.InputJsonValue,
      },
      include: { customer: { select: { fullName: true, email: true } }, service: true },
    });

    await this.prisma.orderStatusHistory.create({
      data: { orderId: order.id, toStatus: 'requested', changedBy: customerId },
    });

    return order;
  }

  async listForCustomer(customerId: string) {
    return this.prisma.order.findMany({
      where: { customerId },
      orderBy: { createdAt: 'desc' },
      include: { service: { select: { title: true, categorySlug: true } }, provider: { select: { fullName: true } } },
    });
  }

  async listForProvider(providerId: string) {
    return this.prisma.order.findMany({
      where: { providerId },
      orderBy: { createdAt: 'desc' },
      include: { customer: { select: { fullName: true, phone: true } }, service: { select: { title: true } } },
    });
  }

  async listAll() {
    return this.prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
      take: 200,
      include: {
        customer: { select: { fullName: true, email: true } },
        provider: { select: { fullName: true } },
      },
    });
  }

  async transition(orderId: string, toStatus: OrderStatus, actorId: string, actorRole: 'customer' | 'provider' | 'owner', note?: string) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw new NotFoundException('الطلب غير موجود');

    // Object-level authorization
    if (actorRole === 'customer' && order.customerId !== actorId) {
      throw new ForbiddenException('لا يمكنك تنفيذ إجراء على طلب غيرك');
    }
    if (actorRole === 'provider' && order.providerId !== actorId) {
      throw new ForbiddenException('لا يمكنك تنفيذ إجراء على طلب غيرك');
    }
    if (!canTransition(order.status, toStatus, actorRole)) {
      throw new BadRequestException(`لا يمكن الانتقال من ${order.status} إلى ${toStatus} بهذه الصلاحية`);
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.order.update({
        where: { id: orderId },
        data: { status: toStatus },
      });
      await tx.orderStatusHistory.create({
        data: { orderId, fromStatus: order.status, toStatus, changedBy: actorId, note: note || null },
      });
      return updated;
    });
  }

  async quote(orderId: string, providerId: string, amount: number, note?: string) {
    if (amount <= 0) throw new BadRequestException('السعر يجب أن يكون موجبًا');
    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw new NotFoundException();
    if (order.providerId !== providerId) throw new ForbiddenException();
    if (order.status !== 'accepted') throw new BadRequestException('يجب قبول الطلب أولًا');

    return this.transition(orderId, 'awaiting_confirmation', providerId, 'provider',
      `السعر المعروض: ${amount} ${order.currency}${note ? ' — ' + note : ''}`).then(async () => {
      await this.prisma.order.update({ where: { id: orderId }, data: { quotedPrice: amount } });
      return { ok: true };
    });
  }
    }

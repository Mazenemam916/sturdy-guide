import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AuditService {
  constructor(private prisma: PrismaService) {}
  log(actorUserId: string | null, action: string, targetType: string, targetId?: string, metadata: Record<string, any> = {}) {
    return this.prisma.auditLog.create({
      data: { actorUserId, action, targetType, targetId, metadata },
    });
  }
}

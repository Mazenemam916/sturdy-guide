import { Controller, Get, Post, Body, Param, UseGuards, ForbiddenException } from '@nestjs/common';
import { OrdersService } from './orders.service';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { CurrentUser, AuthUser } from '../common/current-user.decorator';
import { IsString, IsObject, IsOptional, IsISO8601 } from 'class-validator';
import { OrderStatus } from '@prisma/client';

class CreateOrderDto {
  @IsString() serviceId!: string;
  @IsObject() details!: Record<string, unknown>;
  @IsOptional() @IsString() locationText?: string;
  @IsOptional() @IsISO8601() scheduledAt?: string;
}

@UseGuards(JwtAuthGuard)
@Controller('orders')
export class OrdersController {
  constructor(private orders: OrdersService) {}

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateOrderDto) {
    return this.orders.create(user.id, dto);
  }

  @Get('mine')
  mine(@CurrentUser() user: AuthUser) {
    if (user.role === 'provider') return this.orders.listForProvider(user.id);
    if (user.role === 'owner' || user.role === 'admin') return this.orders.listAll();
    return this.orders.listForCustomer(user.id);
  }

  @Post(':id/cancel')
  cancel(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    const actor = user.role === 'owner' ? 'owner' : user.role === 'provider' ? 'provider' : 'customer';
    return this.orders.transition(id, 'cancelled', user.id, actor as any);
  }

  @Post(':id/decision')
  decision(@Param('id') id: string, @CurrentUser() user: AuthUser, @Body('decision') decision: 'accept' | 'reject') {
    if (user.role !== 'provider') throw new ForbiddenException();
    if (decision === 'accept') return this.orders.transition(id, 'accepted', user.id, 'provider');
    return this.orders.transition(id, 'cancelled', user.id, 'provider', 'مرفوض من مقدم الخدمة');
  }

  @Post(':id/quote')
  quote(@Param('id') id: string, @CurrentUser() user: AuthUser, @Body() body: { amount: number; note?: string }) {
    if (user.role !== 'provider') throw new ForbiddenException();
    return this.orders.quote(id, user.id, body.amount, body.note);
  }

  @Post(':id/confirm-price')
  confirmPrice(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.orders.transition(id, 'confirmed', user.id, 'customer');
  }

  @Post(':id/transition')
  transition(@Param('id') id: string, @CurrentUser() user: AuthUser, @Body() body: { action: 'start' | 'complete'; note?: string }) {
    const actor = user.role === 'owner' ? 'owner' : user.role === 'provider' ? 'provider' : 'customer';
    const to: OrderStatus = body.action === 'start' ? 'in_progress' : 'completed';
    return this.orders.transition(id, to, user.id, actor as any, body.note);
  }
  }

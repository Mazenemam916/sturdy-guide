import { Controller, Get, Patch, Post, Body, Param, UseGuards } from '@nestjs/common';
import { OwnerService } from './owner.service';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { OwnerGuard } from './owner.guard';
import { CurrentUser, AuthUser } from '../common/current-user.decorator';
import { IsIn, IsOptional, IsBoolean, IsString } from 'class-validator';

class DecideDto {
  @IsIn(['verified', 'rejected']) status!: 'verified' | 'rejected';
  @IsOptional() @IsString() note?: string;
}

class ToggleDto { @IsBoolean() is_active!: boolean; @IsOptional() @IsString() note?: string; }

@UseGuards(JwtAuthGuard, OwnerGuard)
@Controller('owner')
export class OwnerController {
  constructor(private owner: OwnerService) {}

  @Get('overview') overview() { return this.owner.overview(); }
  @Get('provider-applications') applications() { return this.owner.pendingApplications(); }

  @Patch('provider-applications/:id')
  decide(@Param('id') id: string, @Body() dto: DecideDto, @CurrentUser() user: AuthUser) {
    return this.owner.decideApplication(id, dto.status, user.id, dto.note);
  }

  @Get('services') services() { return this.owner.allServices(); }
  @Patch('services/:id/status')
  toggleService(@Param('id') id: string, @Body() dto: ToggleDto) {
    return this.owner.toggleService(id, dto.is_active);
  }

  @Get('users') users() { return this.owner.allUsers(); }
  @Patch('users/:id/status')
  toggleUser(@Param('id') id: string, @Body() dto: ToggleDto) {
    return this.owner.toggleUser(id, dto.is_active);
  }

  @Get('audit-logs') logs() { return this.owner.auditLogs(); }
         }

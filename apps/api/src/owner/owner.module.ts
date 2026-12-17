import { Module } from '@nestjs/common';
import { OwnerService } from './owner.service';
import { OwnerController } from './owner.controller';
import { OwnerGuard } from './owner.guard';

@Module({ controllers: [OwnerController], providers: [OwnerService, OwnerGuard] })
export class OwnerModule {}

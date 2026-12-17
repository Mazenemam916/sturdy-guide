import { Controller, Get, Post, Body, UseGuards } from '@nestjs/common';
import { ProvidersService } from './providers.service';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { CurrentUser, AuthUser } from '../common/current-user.decorator';
import { IsString, IsOptional, IsArray, IsNumber, Min, MaxLength, MinLength } from 'class-validator';

class ApplyDto {
  @IsString() @MinLength(2) @MaxLength(140) publicName!: string;
  @IsOptional() @IsString() @MaxLength(3000) bio?: string;
  @IsOptional() @IsString() @MaxLength(32) publicPhone?: string;
  @IsOptional() @IsString() @MaxLength(300) address?: string;
  @IsString() @MaxLength(100) city!: string;
  @IsOptional() @IsArray() @IsString({ each: true }) serviceAreas?: string[];
}

class ServiceDto {
  @IsString() categorySlug!: string;
  @IsString() @MinLength(3) @MaxLength(160) title!: string;
  @IsOptional() @IsString() @MaxLength(4000) description?: string;
  @IsString() @MaxLength(100) city!: string;
  @IsOptional() @IsString() @MaxLength(60) pricingUnit?: string;
  @IsOptional() @IsNumber() @Min(0) priceFrom?: number;
  @IsOptional() @IsNumber() @Min(0) priceTo?: number;
}

@UseGuards(JwtAuthGuard)
@Controller('providers')
export class ProvidersController {
  constructor(private providers: ProvidersService) {}

  @Post('apply')
  apply(@CurrentUser() user: AuthUser, @Body() dto: ApplyDto) {
    return this.providers.apply(user.id, dto);
  }

  @Get('me')
  me(@CurrentUser() user: AuthUser) { return this.providers.getMine(user.id); }

  @Get('services/mine')
  myServices(@CurrentUser() user: AuthUser) {
    return this.providers.getMine(user.id).then(p => this.providers.listServices(p.id));
  }

  @Post('services')
  createService(@CurrentUser() user: AuthUser, @Body() dto: ServiceDto) {
    return this.providers.createService(user.id, dto);
  }
}

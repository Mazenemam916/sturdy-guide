import { Controller, Get, Query } from '@nestjs/common';
import { CatalogService } from './catalog.service';

@Controller('catalog')
export class CatalogController {
  constructor(private catalog: CatalogService) {}

  @Get('categories')
  categories() { return this.catalog.categories(); }

  @Get('services')
  services(@Query() q: { category?: string; city?: string; q?: string; limit?: string }) {
    return this.catalog.services({ ...q, limit: q.limit ? Number(q.limit) : undefined });
  }
}

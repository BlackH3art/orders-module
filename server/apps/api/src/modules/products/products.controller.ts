import { Controller, Get } from '@nestjs/common';
import { ProductsService } from '@app/orders';
import { toProductResponse, type ProductResponse } from './products.dto.schema';

@Controller('products')
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  /** GET /api/products — the catalogue customers browse to build an order. */
  @Get()
  async list(): Promise<ProductResponse[]> {
    const products = await this.products.list();
    return products.map(toProductResponse);
  }
}

import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { ProductsService } from '@app/orders';

import {
  ProductResponseDto,
  toProductResponse,
  type ProductResponse,
} from './products.dto.schema';

@ApiTags('products')
@Controller('products')
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get()
  @ApiOperation({
    operationId: 'listProducts',
    summary: 'The catalogue customers browse to build an order',
  })
  @ApiOkResponse({ type: ProductResponseDto, isArray: true })
  async list(): Promise<ProductResponse[]> {
    const products = await this.products.list();

    return products.map(toProductResponse);
  }
}

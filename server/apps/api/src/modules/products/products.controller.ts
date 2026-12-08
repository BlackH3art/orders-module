import { Controller, Get } from '@nestjs/common';
import {
  ApiExtraModels,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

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
  @ApiExtraModels(ProductResponseDto)
  // Explicit $ref: cleanupOpenApiDoc renames the DTO to its `Product` id but misses
  // the ref nested in an `isArray` response.
  @ApiOkResponse({
    schema: { type: 'array', items: { $ref: '#/components/schemas/Product' } },
  })
  async list(): Promise<ProductResponse[]> {
    const products = await this.products.list();

    return products.map(toProductResponse);
  }
}

import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { ProductSchema, type Product } from '@app/database';

import { ProductCategoryEnum } from '../../schemas/enums.schema';

export const ProductResponseSchema = ProductSchema.pick({
  id: true,
  name: true,
  shortDescription: true,
  allowSellingWhenOutOfStock: true,
})
  .extend({
    category: ProductCategoryEnum.nullable(),
    inStock: ProductSchema.shape.inStock.nonnegative().meta({
      description:
        'Units in stock; never negative even when backorders push it below zero',
    }),
    priceList: z
      .object({
        gbpMinor: ProductSchema.shape.priceGbpMinor
          .unwrap()
          .unwrap()
          .optional(),
        eurMinor: ProductSchema.shape.priceEurMinor
          .unwrap()
          .unwrap()
          .optional(),
      })
      .meta({
        id: 'PriceList',
        description:
          'Prices in minor units excl. VAT; a missing currency means not sold in it',
      }),
  })
  .meta({ id: 'Product' });
export type ProductResponse = z.infer<typeof ProductResponseSchema>;

export class ProductResponseDto extends createZodDto(ProductResponseSchema) {}

export function toProductResponse(product: Product): ProductResponse {
  return {
    id: product.id,
    name: product.name,
    shortDescription: product.shortDescription,
    category: product.category,
    inStock: Math.max(0, product.inStock),
    allowSellingWhenOutOfStock: product.allowSellingWhenOutOfStock,
    priceList: {
      ...(product.priceGbpMinor !== null && {
        gbpMinor: product.priceGbpMinor,
      }),
      ...(product.priceEurMinor !== null && {
        eurMinor: product.priceEurMinor,
      }),
    },
  };
}

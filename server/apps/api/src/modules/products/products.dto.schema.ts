import { z } from 'zod';
import { ProductSchema, type Product } from '@app/database';

/** Product as exposed to clients: documented `priceList` shape, prices in minor units excl. VAT. */
export const ProductResponseSchema = ProductSchema.pick({
  id: true,
  name: true,
  shortDescription: true,
  allowSellingWhenOutOfStock: true,
}).extend({
  category: ProductSchema.shape.category.unwrap(), // nullish → nullable
  /** Never negative: backorders can push the stored value below zero. */
  inStock: ProductSchema.shape.inStock.nonnegative(),
  priceList: z.object({
    gbpMinor: ProductSchema.shape.priceGbpMinor.unwrap().unwrap().optional(),
    eurMinor: ProductSchema.shape.priceEurMinor.unwrap().unwrap().optional(),
  }),
});
export type ProductResponse = z.infer<typeof ProductResponseSchema>;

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

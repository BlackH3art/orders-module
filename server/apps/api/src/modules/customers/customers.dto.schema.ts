import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

import { CustomerSchema, DiscountCouponSchema } from '@app/database';
import type { CustomerWithCoupons } from '@app/orders';

import { EmailInputSchema } from '../../schemas/common.schema';
import {
  CountryEnum,
  CurrencyEnum,
  ProductCategoryEnum,
} from '../../schemas/enums.schema';

export const CustomerLookupQuerySchema = z.object({
  email: EmailInputSchema.meta({
    description: 'Customer email (trimmed, case-insensitive)',
  }),
});
export type CustomerLookupQuery = z.infer<typeof CustomerLookupQuerySchema>;

export class CustomerLookupQueryDto extends createZodDto(
  CustomerLookupQuerySchema,
) {}

export const CouponResponseSchema = DiscountCouponSchema.pick({
  code: true,
  discountPercentage: true,
  expired: true,
})
  .extend({
    category: ProductCategoryEnum.nullable().meta({
      description: 'Discounted category; null = every product',
    }),
  })
  .meta({ id: 'Coupon' });

export const CustomerResponseSchema = CustomerSchema.pick({
  id: true,
  name: true,
  email: true,
})
  .extend({
    deliveryCountry: CountryEnum,
    orderCurrency: CurrencyEnum,
    coupons: z.array(CouponResponseSchema),
  })
  .meta({ id: 'Customer' });
export type CustomerResponse = z.infer<typeof CustomerResponseSchema>;

export class CustomerResponseDto extends createZodDto(CustomerResponseSchema) {}

export function toCustomerResponse(
  customer: CustomerWithCoupons,
): CustomerResponse {
  return {
    id: customer.id,
    name: customer.name,
    email: customer.email,
    deliveryCountry: customer.deliveryCountry,
    orderCurrency: customer.orderCurrency,
    coupons: customer.discountCoupons.map((coupon) => ({
      code: coupon.code,
      discountPercentage: coupon.discountPercentage,
      expired: coupon.expired,
      category: coupon.category,
    })),
  };
}

import { z } from 'zod';
import { CustomerSchema, DiscountCouponSchema } from '@app/database';
import type { CustomerWithCoupons } from '@app/orders';
import { EmailInputSchema } from '../../schemas/common.schema';

export const CustomerLookupQuerySchema = z.object({
  email: EmailInputSchema,
});
export type CustomerLookupQuery = z.infer<typeof CustomerLookupQuerySchema>;

export const CouponResponseSchema = DiscountCouponSchema.pick({
  code: true,
  discountPercentage: true,
  expired: true,
}).extend({
  /** null = applies to every product. */
  category: DiscountCouponSchema.shape.category.unwrap(),
});

export const CustomerResponseSchema = CustomerSchema.pick({
  id: true,
  name: true,
  email: true,
  deliveryCountry: true,
  orderCurrency: true,
}).extend({
  coupons: z.array(CouponResponseSchema),
});
export type CustomerResponse = z.infer<typeof CustomerResponseSchema>;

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

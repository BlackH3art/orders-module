import type { Customer, DiscountCoupon } from '@app/database';

export type CustomerWithCoupons = Customer & {
  discountCoupons: DiscountCoupon[];
};

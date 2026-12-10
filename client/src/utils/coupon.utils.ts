import type { Coupon, ProductCategory } from '@api/generated/models/index.ts';

import { CouponState } from '@enums/coupon-state.enum.ts';

/**
 * How a customer's coupon relates to the cart, for display only: the server decides
 * eligibility when it quotes and places the order.
 */
export const getCouponState = (
  coupon: Coupon,
  appliedCode: string | undefined,
  cartCategories: ReadonlySet<ProductCategory | null>,
): CouponState => {
  if (coupon.code === appliedCode) return CouponState.Applied;
  if (coupon.expired) return CouponState.Expired;
  if (coupon.category !== null && !cartCategories.has(coupon.category)) {
    return CouponState.NoMatchingItems;
  }

  return CouponState.Eligible;
};

export const normalizeCouponCode = (code: string): string => code.trim().toUpperCase();

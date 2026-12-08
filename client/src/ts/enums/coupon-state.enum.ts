export const CouponState = {
  Eligible: 'eligible',
  Applied: 'applied',
  Expired: 'expired',
  NoMatchingItems: 'no_matching_items',
} as const;
export type CouponState = (typeof CouponState)[keyof typeof CouponState];

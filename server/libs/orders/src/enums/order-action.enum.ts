/** Actions a customer can take on an order right now; derived, never stored. */
export const OrderAction = { Pay: 'pay', Refund: 'refund' } as const;
export type OrderAction = (typeof OrderAction)[keyof typeof OrderAction];

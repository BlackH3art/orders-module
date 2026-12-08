import type {
  Country,
  Currency,
  Customer,
  DiscountCoupon,
  ProductCategory,
} from '@app/database';

export type CustomerWithCoupons = Customer & {
  discountCoupons: DiscountCoupon[];
};

/** One requested product. Duplicates of the same productId are merged by summing quantities. */
export interface OrderItemInput {
  productId: string;
  quantity: number;
}

/** What the customer asks for: used both for quotes and for placing an order. */
export interface OrderRequest {
  email: string;
  items: OrderItemInput[];
  couponCode?: string;
}

export interface AppliedCoupon {
  code: string;
  discountPercentage: number;
  /** null = applies to every line. */
  category: ProductCategory | null;
}

/** All amounts are integer minor units in `Quote.currency`. */
export interface QuoteLine {
  productId: string;
  productName: string;
  productCategory: ProductCategory | null;
  unitPriceMinor: number;
  quantity: number;
  /** unitPriceMinor * quantity (net, before discount). */
  subtotalMinor: number;
  discountMinor: number;
  vatMinor: number;
  /** subtotal - discount + VAT. */
  totalMinor: number;
  /** Whether the applied coupon discounts this line. */
  discounted: boolean;
}

export interface Quote {
  currency: Currency;
  deliveryCountry: Country;
  /** Standard VAT rate of the delivery country in basis points (2000 = 20%). */
  vatRateBps: number;
  coupon: AppliedCoupon | null;
  lines: QuoteLine[];
  subtotalMinor: number;
  discountMinor: number;
  /** subtotal - discount: the amount VAT is charged on. */
  netMinor: number;
  vatMinor: number;
  totalMinor: number;
}

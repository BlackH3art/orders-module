import type {
  Country,
  Currency,
  Customer,
  DiscountCoupon,
  OrderStatus,
  PaymentStatus,
  Prisma,
  ProductCategory,
} from '@app/database';
import type {
  orderDetailsInclude,
  orderSummaryInclude,
} from './orders.queries';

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

/** An order with the relations its detail view needs (see orders.queries.ts). */
export type OrderDetails = Prisma.OrderGetPayload<{
  include: typeof orderDetailsInclude;
}>;

/** Actions a customer can take on an order right now; derived, never stored. */
export const OrderAction = { Pay: 'pay', Refund: 'refund' } as const;
export type OrderAction = (typeof OrderAction)[keyof typeof OrderAction];

export const OrderEventType = {
  OrderPlaced: 'order_placed',
  PaymentFailed: 'payment_failed',
  PaymentSucceeded: 'payment_succeeded',
  OrderExpired: 'order_expired',
  EmailSent: 'email_sent',
  EmailFailed: 'email_failed',
  RefundRequested: 'refund_requested',
  RefundCompleted: 'refund_completed',
  RefundFailed: 'refund_failed',
} as const;
export type OrderEventType =
  (typeof OrderEventType)[keyof typeof OrderEventType];

/** One entry of the order's activity timeline (derived from stored records). */
export interface OrderEvent {
  type: OrderEventType;
  at: Date;
  message: string;
}

export interface CreateOrderResult {
  order: OrderDetails;
  /** false when an Idempotency-Key replay returned an existing order. */
  created: boolean;
}

/** An order as listed in the orders table (see orders.queries.ts). */
export type OrderSummary = Prisma.OrderGetPayload<{
  include: typeof orderSummaryInclude;
}>;

export interface ListOrdersFilter {
  /** Orders of the customer with this email (no auth: email is the identity). */
  email: string;
  status?: OrderStatus;
  paymentStatus?: PaymentStatus;
  /** 1-based. */
  page: number;
  pageSize: number;
}

export interface OrderPage {
  items: OrderSummary[];
  total: number;
}

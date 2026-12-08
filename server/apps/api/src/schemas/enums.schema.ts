import {
  CountrySchema,
  CurrencySchema,
  NotificationStatusSchema,
  OrderStatusSchema,
  PaymentAttemptOutcomeSchema,
  PaymentStatusSchema,
  ProductCategorySchema,
  RefundStatusSchema,
} from '@app/database';

/**
 * Generated Prisma enums registered as named OpenAPI components, so generated clients
 * get one named type per enum (e.g. `OrderStatus`) instead of inline string unions.
 */
export const CountryEnum = CountrySchema.meta({
  id: 'Country',
  description: 'Delivery country (ISO 3166-1 alpha-2)',
});

export const CurrencyEnum = CurrencySchema.meta({ id: 'Currency' });

export const ProductCategoryEnum = ProductCategorySchema.meta({
  id: 'ProductCategory',
});

export const OrderStatusEnum = OrderStatusSchema.meta({ id: 'OrderStatus' });

export const PaymentStatusEnum = PaymentStatusSchema.meta({
  id: 'PaymentStatus',
});

export const PaymentAttemptOutcomeEnum = PaymentAttemptOutcomeSchema.meta({
  id: 'PaymentAttemptOutcome',
});

export const RefundStatusEnum = RefundStatusSchema.meta({ id: 'RefundStatus' });

export const NotificationStatusEnum = NotificationStatusSchema.meta({
  id: 'NotificationStatus',
});

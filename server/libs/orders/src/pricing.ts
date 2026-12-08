import { DomainError, ErrorCode } from '@app/common';
import type { Country, Currency, Product } from '@app/database';
import type {
  AppliedCoupon,
  CustomerWithCoupons,
  OrderItemInput,
  Quote,
  QuoteLine,
} from './orders.types';

/**
 * Pure pricing rules (no I/O, no framework), shared by quotes and order creation.
 * Money is integer minor units only. Per line: subtotal = unit price × qty; the coupon
 * discount is taken off the net subtotal (rounded half-up); VAT is charged on the
 * discounted net (rounded half-up). Order totals are sums of the line amounts.
 */

/** Standard VAT rate per delivery country, in basis points. */
export const VAT_RATE_BPS: Record<Country, number> = { GB: 2000, IE: 2300 };

/** round(numerator / denominator), halves rounded up; non-negative integers only. */
export function divideRoundHalfUp(
  numerator: number,
  denominator: number,
): number {
  return Math.floor((2 * numerator + denominator) / (2 * denominator));
}

export function unitPriceIn(
  product: Product,
  currency: Currency,
): number | null {
  return currency === 'GBP' ? product.priceGbpMinor : product.priceEurMinor;
}

export function isSellable(product: Product, quantity: number): boolean {
  return product.allowSellingWhenOutOfStock || product.inStock >= quantity;
}

/** Merges duplicate productIds (summing quantities), keeping first-seen order. */
export function mergeItems(items: OrderItemInput[]): OrderItemInput[] {
  const merged = new Map<string, number>();
  for (const { productId, quantity } of items) {
    merged.set(productId, (merged.get(productId) ?? 0) + quantity);
  }
  return [...merged].map(([productId, quantity]) => ({ productId, quantity }));
}

export interface QuoteInput {
  customer: CustomerWithCoupons;
  /** Products referenced by `items` (others are ignored). */
  products: Product[];
  items: OrderItemInput[];
  couponCode?: string;
}

/**
 * @throws DomainError PRODUCT_NOT_FOUND | PRODUCT_NOT_SOLD_IN_CURRENCY | INSUFFICIENT_STOCK |
 *   COUPON_NOT_FOUND | COUPON_EXPIRED | COUPON_NOT_APPLICABLE
 */
export function calculateQuote(input: QuoteInput): Quote {
  const { customer } = input;
  const currency = customer.orderCurrency;
  const vatRateBps = VAT_RATE_BPS[customer.deliveryCountry];
  const productsById = new Map(input.products.map((p) => [p.id, p]));

  const priced = mergeItems(input.items).map(({ productId, quantity }) => {
    const product = productsById.get(productId);
    if (!product) {
      throw new DomainError(ErrorCode.ProductNotFound, 'Product not found', {
        productId,
      });
    }
    const unitPriceMinor = unitPriceIn(product, currency);
    if (unitPriceMinor === null) {
      throw new DomainError(
        ErrorCode.ProductNotSoldInCurrency,
        `${product.name} is not sold in ${currency}`,
        { productId, currency },
      );
    }
    if (!isSellable(product, quantity)) {
      throw new DomainError(
        ErrorCode.InsufficientStock,
        `Only ${Math.max(0, product.inStock)} × ${product.name} in stock`,
        {
          productId,
          requested: quantity,
          available: Math.max(0, product.inStock),
        },
      );
    }
    return { product, quantity, unitPriceMinor };
  });

  const coupon = resolveCoupon(
    customer,
    input.couponCode,
    priced.map(({ product }) => product.category),
  );

  const lines: QuoteLine[] = priced.map(
    ({ product, quantity, unitPriceMinor }) => {
      const subtotalMinor = unitPriceMinor * quantity;
      const discounted =
        coupon !== null &&
        (coupon.category === null || coupon.category === product.category);
      const discountMinor = discounted
        ? divideRoundHalfUp(subtotalMinor * coupon.discountPercentage, 100)
        : 0;
      const vatMinor = divideRoundHalfUp(
        (subtotalMinor - discountMinor) * vatRateBps,
        10_000,
      );
      return {
        productId: product.id,
        productName: product.name,
        productCategory: product.category,
        unitPriceMinor,
        quantity,
        subtotalMinor,
        discountMinor,
        vatMinor,
        totalMinor: subtotalMinor - discountMinor + vatMinor,
        discounted,
      };
    },
  );

  const sum = (pick: (line: QuoteLine) => number) =>
    lines.reduce((total, line) => total + pick(line), 0);
  const subtotalMinor = sum((l) => l.subtotalMinor);
  const discountMinor = sum((l) => l.discountMinor);

  return {
    currency,
    deliveryCountry: customer.deliveryCountry,
    vatRateBps,
    coupon,
    lines,
    subtotalMinor,
    discountMinor,
    netMinor: subtotalMinor - discountMinor,
    vatMinor: sum((l) => l.vatMinor),
    totalMinor: sum((l) => l.totalMinor),
  };
}

/** Coupon codes match case-insensitively and only among the customer's own coupons. */
function resolveCoupon(
  customer: CustomerWithCoupons,
  couponCode: string | undefined,
  lineCategories: Product['category'][],
): AppliedCoupon | null {
  if (!couponCode) return null;
  const code = couponCode.trim().toUpperCase();
  const coupon = customer.discountCoupons.find(
    (c) => c.code.toUpperCase() === code,
  );
  if (!coupon) {
    throw new DomainError(ErrorCode.CouponNotFound, 'Coupon not found', {
      code,
    });
  }
  if (coupon.expired) {
    throw new DomainError(ErrorCode.CouponExpired, 'Coupon expired', { code });
  }
  if (coupon.category !== null && !lineCategories.includes(coupon.category)) {
    throw new DomainError(
      ErrorCode.CouponNotApplicable,
      "Coupon doesn't apply to these items",
      { code, category: coupon.category },
    );
  }
  return {
    code: coupon.code,
    discountPercentage: coupon.discountPercentage,
    category: coupon.category,
  };
}

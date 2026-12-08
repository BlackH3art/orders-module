import { DomainError } from '@app/common';
import type { DiscountCoupon, Product } from '@app/database';
import type { CustomerWithCoupons } from '../modules/customers/customers.types';
import { calculateQuote, divideRoundHalfUp, mergeItems } from './pricing.utils';

const product = (
  overrides: Partial<Product> & Pick<Product, 'id'>,
): Product => ({
  name: overrides.id,
  shortDescription: '',
  inStock: 10,
  allowSellingWhenOutOfStock: false,
  category: null,
  priceGbpMinor: 1000,
  priceEurMinor: 1200,
  ...overrides,
});

const coupon = (
  overrides: Partial<DiscountCoupon> & Pick<DiscountCoupon, 'code'>,
): DiscountCoupon => ({
  id: `cp-${overrides.code}`,
  customerId: 'cust',
  expired: false,
  discountPercentage: 10,
  category: null,
  ...overrides,
});

const gbCustomer = (coupons: DiscountCoupon[] = []): CustomerWithCoupons => ({
  id: 'cust',
  name: 'Alex',
  email: 'alex@example.com',
  deliveryCountry: 'GB',
  orderCurrency: 'GBP',
  completedOrdersCount: 0,
  abandonedOrdersCount: 0,
  discountCoupons: coupons,
});

const ieCustomer = (): CustomerWithCoupons => ({
  ...gbCustomer(),
  deliveryCountry: 'IE',
  orderCurrency: 'EUR',
});

function expectDomainError(fn: () => unknown, code: string) {
  try {
    fn();
  } catch (error) {
    expect(error).toBeInstanceOf(DomainError);
    expect((error as DomainError).code).toBe(code);
    return;
  }
  throw new Error(`expected DomainError ${code}`);
}

describe('divideRoundHalfUp', () => {
  it.each([
    [995, 10, 100], // 99.5 → 100
    [994, 10, 99], // 99.4 → 99
    [43470, 100, 435], // 434.7 → 435
    [0, 100, 0],
  ])('%i / %i → %i', (numerator, denominator, expected) => {
    expect(divideRoundHalfUp(numerator, denominator)).toBe(expected);
  });
});

describe('mergeItems', () => {
  it('sums quantities of duplicate products, keeping first-seen order', () => {
    expect(
      mergeItems([
        { productId: 'a', quantity: 1 },
        { productId: 'b', quantity: 2 },
        { productId: 'a', quantity: 3 },
      ]),
    ).toEqual([
      { productId: 'a', quantity: 4 },
      { productId: 'b', quantity: 2 },
    ]);
  });
});

describe('calculateQuote', () => {
  it('charges 20% VAT for GB in GBP', () => {
    const quote = calculateQuote({
      customer: gbCustomer(),
      products: [product({ id: 'p', priceGbpMinor: 44900 })],
      items: [{ productId: 'p', quantity: 2 }],
    });

    expect(quote).toMatchObject({
      currency: 'GBP',
      vatRateBps: 2000,
      coupon: null,
      subtotalMinor: 89800,
      discountMinor: 0,
      netMinor: 89800,
      vatMinor: 17960,
      totalMinor: 107760,
    });
  });

  it('charges 23% VAT for IE in EUR, rounding half-up', () => {
    const quote = calculateQuote({
      customer: ieCustomer(),
      products: [product({ id: 'p', priceEurMinor: 1890 })],
      items: [{ productId: 'p', quantity: 1 }],
    });

    expect(quote).toMatchObject({ currency: 'EUR', vatRateBps: 2300 });
    expect(quote.vatMinor).toBe(435); // 1890 × 23% = 434.7
    expect(quote.totalMinor).toBe(2325);
  });

  it('applies the discount before VAT, with each step rounded half-up', () => {
    const quote = calculateQuote({
      customer: gbCustomer([
        coupon({ code: 'WELCOME5', discountPercentage: 5 }),
      ]),
      products: [product({ id: 'p', priceGbpMinor: 1990 })],
      items: [{ productId: 'p', quantity: 1 }],
      couponCode: 'welcome5', // codes match case-insensitively
    });

    expect(quote.coupon).toEqual({
      code: 'WELCOME5',
      discountPercentage: 5,
      category: null,
    });
    expect(quote.discountMinor).toBe(100); // 99.5 → 100
    expect(quote.netMinor).toBe(1890);
    expect(quote.vatMinor).toBe(378);
    expect(quote.totalMinor).toBe(2268);
  });

  it('discounts only lines in the coupon category', () => {
    const quote = calculateQuote({
      customer: gbCustomer([
        coupon({ code: 'SPRING10', category: 'furniture' }),
      ]),
      products: [
        product({ id: 'table', category: 'furniture', priceGbpMinor: 10000 }),
        product({ id: 'lamp', category: null, priceGbpMinor: 5000 }),
      ],
      items: [
        { productId: 'table', quantity: 1 },
        { productId: 'lamp', quantity: 1 },
      ],
      couponCode: 'SPRING10',
    });

    const [table, lamp] = quote.lines;
    expect(table).toMatchObject({ discounted: true, discountMinor: 1000 });
    expect(lamp).toMatchObject({ discounted: false, discountMinor: 0 });
    expect(quote.discountMinor).toBe(1000);
    expect(quote.totalMinor).toBe(
      quote.lines.reduce((sum, l) => sum + l.totalMinor, 0),
    );
  });

  it('allows selling beyond stock only when backorders are allowed', () => {
    const products = [
      product({
        id: 'backorder',
        inStock: 0,
        allowSellingWhenOutOfStock: true,
      }),
    ];
    const quote = calculateQuote({
      customer: gbCustomer(),
      products,
      items: [{ productId: 'backorder', quantity: 3 }],
    });
    expect(quote.lines[0].quantity).toBe(3);
  });

  it.each([
    {
      name: 'unknown product',
      code: 'PRODUCT_NOT_FOUND',
      items: [{ productId: 'missing', quantity: 1 }],
    },
    {
      name: 'product not priced in the customer currency',
      code: 'PRODUCT_NOT_SOLD_IN_CURRENCY',
      items: [{ productId: 'eurOnly', quantity: 1 }],
    },
    {
      name: 'quantity above stock (merged duplicates count together)',
      code: 'INSUFFICIENT_STOCK',
      items: [
        { productId: 'low', quantity: 3 },
        { productId: 'low', quantity: 2 },
      ],
    },
  ])('rejects $name', ({ code, items }) => {
    expectDomainError(
      () =>
        calculateQuote({
          customer: gbCustomer(),
          products: [
            product({ id: 'eurOnly', priceGbpMinor: null }),
            product({ id: 'low', inStock: 4 }),
          ],
          items,
        }),
      code,
    );
  });

  it.each([
    { name: 'unknown coupon', couponCode: 'NOPE', code: 'COUPON_NOT_FOUND' },
    { name: 'expired coupon', couponCode: 'TECH15', code: 'COUPON_EXPIRED' },
    {
      name: 'category coupon with no matching items',
      couponCode: 'ELEC20',
      code: 'COUPON_NOT_APPLICABLE',
    },
  ])('rejects $name', ({ couponCode, code }) => {
    expectDomainError(
      () =>
        calculateQuote({
          customer: gbCustomer([
            coupon({ code: 'TECH15', expired: true }),
            coupon({ code: 'ELEC20', category: 'electronics' }),
          ]),
          products: [product({ id: 'chair', category: 'furniture' })],
          items: [{ productId: 'chair', quantity: 1 }],
          couponCode,
        }),
      code,
    );
  });
});

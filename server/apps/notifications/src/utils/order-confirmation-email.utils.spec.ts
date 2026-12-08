import type { OrderDetails } from '@app/orders';

import { buildOrderConfirmationEmail } from './order-confirmation-email.utils';

const order = {
  number: 1042,
  customerEmail: 'alex@example.com',
  customer: { name: 'Alex Morgan' },
  currency: 'GBP',
  deliveryCountry: 'GB',
  vatRateBps: 2000,
  couponCode: 'SPRING10',
  couponDiscountPercentage: 10,
  subtotalMinor: 52700,
  discountMinor: 4490,
  vatMinor: 9642,
  totalMinor: 57852,
  lines: [
    {
      productName: 'Oak dining table',
      quantity: 1,
      unitPriceMinor: 44900,
      totalMinor: 48492,
    },
  ],
} as unknown as OrderDetails;

describe('buildOrderConfirmationEmail', () => {
  it('addresses the order email with the order details and totals', () => {
    const email = buildOrderConfirmationEmail(order);

    expect(email.to).toBe('alex@example.com');
    expect(email.subject).toBe('Order ORD-1042 confirmed');
    expect(email.body).toContain('Hi Alex Morgan,');
    expect(email.body).toContain(
      '- 1 × Oak dining table (£449.00 each): £484.92',
    );
    expect(email.body).toContain('Discount (SPRING10, 10%): -£44.90');
    expect(email.body).toContain('VAT (20%): £96.42');
    expect(email.body).toContain('Total paid: £578.52');
    expect(email.body).toContain('Delivery country: United Kingdom');
  });

  it('omits the discount line without a coupon and formats EUR', () => {
    const email = buildOrderConfirmationEmail({
      ...order,
      currency: 'EUR',
      deliveryCountry: 'IE',
      couponCode: null,
    });

    expect(email.body).not.toContain('Discount');
    expect(email.body).toContain('Total paid: €578.52');
    expect(email.body).toContain('Delivery country: Ireland');
  });
});

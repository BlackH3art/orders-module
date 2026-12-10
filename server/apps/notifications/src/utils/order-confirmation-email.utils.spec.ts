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
  subtotalMinor: 89800,
  discountMinor: 8980,
  vatMinor: 16164,
  totalMinor: 96984,
  lines: [
    {
      productName: 'Oak dining table',
      quantity: 2,
      unitPriceMinor: 44900,
      subtotalMinor: 89800,
      totalMinor: 96984,
    },
  ],
} as unknown as OrderDetails;

describe('buildOrderConfirmationEmail', () => {
  it('addresses the order email with the order details and totals', () => {
    const email = buildOrderConfirmationEmail(order);

    expect(email.to).toBe('alex@example.com');
    expect(email.subject).toBe('Order ORD-1042 confirmed');
    expect(email.body).toContain('Hi Alex Morgan,');
    expect(email.body).toContain('Items (prices excl. VAT):');
    expect(email.body).toContain(
      '- 2 × Oak dining table (£449.00 each): £898.00',
    );
    expect(email.body).toContain('Subtotal (excl. VAT): £898.00');
    expect(email.body).toContain('Discount (SPRING10, 10%): -£89.80');
    expect(email.body).toContain('VAT (20%): £161.64');
    expect(email.body).toContain('Total paid: £969.84');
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
    expect(email.body).toContain('Total paid: €969.84');
    expect(email.body).toContain('Delivery country: Ireland');
  });
});

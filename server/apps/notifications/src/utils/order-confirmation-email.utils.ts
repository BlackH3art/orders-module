import type { OrderDetails } from '@app/orders';

import { formatMoney } from './money.utils';

import { COUNTRY_NAMES } from '../constants/country-names.constants';
import type { MailMessage } from '../interfaces/mail-message.interface';

/** Plain-text confirmation email with the order details. */
export function buildOrderConfirmationEmail(order: OrderDetails): MailMessage {
  const money = (amountMinor: number) =>
    formatMoney(amountMinor, order.currency);
  const reference = `ORD-${order.number}`;

  const lines = order.lines.map(
    (line) =>
      `- ${line.quantity} × ${line.productName} (${money(line.unitPriceMinor)} each): ${money(line.subtotalMinor)}`,
  );

  const discount = order.couponCode
    ? [
        `Discount (${order.couponCode}, ${order.couponDiscountPercentage}%): -${money(order.discountMinor)}`,
      ]
    : [];

  const body = [
    `Hi ${order.customer.name},`,
    '',
    `Thank you for your order ${reference}. We have received your payment.`,
    '',
    'Items (prices excl. VAT):',
    ...lines,
    '',
    `Subtotal (excl. VAT): ${money(order.subtotalMinor)}`,
    ...discount,
    `VAT (${order.vatRateBps / 100}%): ${money(order.vatMinor)}`,
    `Total paid: ${money(order.totalMinor)}`,
    '',
    `Delivery country: ${COUNTRY_NAMES[order.deliveryCountry]}`,
  ].join('\n');

  return {
    to: order.customerEmail,
    subject: `Order ${reference} confirmed`,
    body,
  };
}

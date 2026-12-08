import type { Currency } from '@app/database';

/** Display only: integer minor units → "£1,234.50". Never use the result for arithmetic. */
export function formatMoney(amountMinor: number, currency: Currency): string {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency }).format(
    amountMinor / 100,
  );
}

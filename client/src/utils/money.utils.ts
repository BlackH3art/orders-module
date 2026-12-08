import type { Currency } from '@api/generated/models/index.ts';

/** Formats an amount in minor units (as returned by the API); never used for maths. */
export const formatMoney = (amountMinor: number, currency: Currency): string => {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency }).format(
    amountMinor / 100,
  );
};

/** VAT rate from basis points (2000 → "20%"). */
export const formatRateBps = (rateBps: number): string => `${rateBps / 100}%`;

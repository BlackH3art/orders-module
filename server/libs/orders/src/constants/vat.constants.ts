import type { Country } from '@app/database';

/** Standard VAT rate per delivery country, in basis points (2000 = 20%). */
export const VAT_RATE_BPS: Record<Country, number> = { GB: 2000, IE: 2300 };

import type { Country, ProductCategory } from '@api/generated/models/index.ts';

export const COUNTRY_LABELS: Record<Country, string> = {
  GB: 'United Kingdom',
  IE: 'Ireland',
};

export const CATEGORY_LABELS: Record<ProductCategory, string> = {
  furniture: 'Furniture',
  electronics: 'Electronics',
};

export const UNCATEGORISED_LABEL = 'Other';

/** Product list filter; `Other` matches products without a category. */
export const CategoryFilter = {
  All: 'all',
  Furniture: 'furniture',
  Electronics: 'electronics',
  Other: 'other',
} as const;
export type CategoryFilter = (typeof CategoryFilter)[keyof typeof CategoryFilter];

import type { FC } from 'react';

import { Tabs, TabsList, TabsTrigger } from '@shadcn/tabs.tsx';

import { CATEGORY_LABELS, UNCATEGORISED_LABEL } from '@constants/labels.constants.ts';
import { CategoryFilter } from '@enums/category-filter.enum.ts';

const FILTERS = [
  { value: CategoryFilter.All, label: 'All' },
  { value: CategoryFilter.Furniture, label: CATEGORY_LABELS.furniture },
  { value: CategoryFilter.Electronics, label: CATEGORY_LABELS.electronics },
  { value: CategoryFilter.Other, label: UNCATEGORISED_LABEL },
] as const;

interface CategoryTabsProps {
  value: CategoryFilter;
  onChange: (value: CategoryFilter) => void;
}

export const CategoryTabs: FC<CategoryTabsProps> = ({ value, onChange }) => {
  return (
    <Tabs value={value} onValueChange={(next: CategoryFilter) => onChange(next)}>
      <TabsList>
        {FILTERS.map((filter) => (
          <TabsTrigger key={filter.value} value={filter.value} className="px-3">
            {filter.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
};

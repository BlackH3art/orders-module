import type { FC } from 'react';

import { Button } from '@shadcn/button.tsx';

interface OrdersPaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
}

export const OrdersPagination: FC<OrdersPaginationProps> = ({
  page,
  pageSize,
  total,
  onPageChange,
}) => {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));

  if (pageCount === 1) return null;

  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <span className="text-muted-foreground">
        Page {page} of {pageCount} · {total} orders
      </span>
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={page >= pageCount}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
};

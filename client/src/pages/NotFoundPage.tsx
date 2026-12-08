import type { FC } from 'react';
import { Link } from 'react-router';

import { Button } from '@shadcn/button.tsx';
import { Paths } from '@router/paths.ts';

export const NotFoundPage: FC = () => {
  return (
    <div className="flex flex-col items-start gap-4">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="text-muted-foreground">This page doesn't exist.</p>
      <Button nativeButton={false} render={<Link to={Paths.Products} />}>
        Back to products
      </Button>
    </div>
  );
};

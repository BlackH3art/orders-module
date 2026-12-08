import type { FC } from 'react';
import { isRouteErrorResponse, Link, useRouteError } from 'react-router';

import { Button } from '@shadcn/button.tsx';
import { Paths } from '@router/paths.ts';

/** Route error boundary: an error thrown while rendering (or in a loader) lands here. */
export const RouteErrorPage: FC = () => {
  const error = useRouteError();
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : 'Unknown error';

  return (
    <main className="mx-auto flex max-w-[1200px] flex-col items-start gap-4 px-6 py-7">
      <h1 className="text-2xl font-semibold">Something went wrong</h1>
      <p className="text-muted-foreground">{message}</p>
      <Button nativeButton={false} render={<Link to={Paths.Products} />}>
        Back to products
      </Button>
    </main>
  );
};

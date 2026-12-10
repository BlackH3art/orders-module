import type { FC, PropsWithChildren, ReactNode } from 'react';

import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@shadcn/card.tsx';

interface CheckoutStepProps {
  step: number;
  title: string;
  action?: ReactNode;
}

/** Numbered checkout card ("1 Customer", "2 Items", …). */
export const CheckoutStep: FC<PropsWithChildren<CheckoutStepProps>> = ({
  step,
  title,
  action,
  children,
}) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-3">
          <span className="flex size-6 items-center justify-center rounded-full bg-muted text-xs tabular-nums">
            {step}
          </span>
          {title}
        </CardTitle>
        {action && <CardAction>{action}</CardAction>}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
};

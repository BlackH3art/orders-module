import type { FC } from 'react';

import type { OrderEvent } from '@api/generated/models/index.ts';
import { Card, CardContent, CardHeader, CardTitle } from '@shadcn/card.tsx';

import { formatDateTime } from '@utils/date.utils.ts';

interface OrderActivityProps {
  events: OrderEvent[];
}

export const OrderActivity: FC<OrderActivityProps> = ({ events }) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Activity</CardTitle>
      </CardHeader>
      <CardContent>
        <ol className="flex flex-col gap-4 border-l border-border pl-4">
          {events.map((event) => (
            <li key={`${event.type}-${event.at}`} className="relative text-sm">
              <span className="absolute top-1.5 -left-[21px] size-2 rounded-full bg-muted-foreground" />
              <p>{event.message}</p>
              <p className="text-xs text-muted-foreground">{formatDateTime(event.at)}</p>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
};

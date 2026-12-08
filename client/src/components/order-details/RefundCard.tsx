import type { FC } from 'react';

import type { Currency, RefundSummary } from '@api/generated/models/index.ts';
import { Badge } from '@shadcn/badge.tsx';
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@shadcn/card.tsx';

import { REFUND_STATUS_BADGES } from '@constants/status.constants.ts';
import { formatDateTime } from '@utils/date.utils.ts';
import { formatMoney } from '@utils/money.utils.ts';

const DESCRIPTIONS: Record<RefundSummary['status'], string> = {
  pending: 'The refund is being processed in the background.',
  succeeded: 'The full amount was refunded.',
  failed: "The payment provider couldn't process the refund. Our support team will follow up.",
};

interface RefundCardProps {
  refund: RefundSummary;
  currency: Currency;
}

export const RefundCard: FC<RefundCardProps> = ({ refund, currency }) => {
  const badge = REFUND_STATUS_BADGES[refund.status];

  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>Refund</CardTitle>
        <CardAction>
          <Badge variant="outline" className={badge.tone}>
            {badge.label}
          </Badge>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-1 text-sm">
        <p className="font-medium tabular-nums">{formatMoney(refund.amountMinor, currency)}</p>
        <p className="text-muted-foreground">{DESCRIPTIONS[refund.status]}</p>
        <p className="text-xs text-muted-foreground">
          Requested {formatDateTime(refund.requestedAt)}
          {refund.processedAt && ` · processed ${formatDateTime(refund.processedAt)}`}
        </p>
      </CardContent>
    </Card>
  );
};

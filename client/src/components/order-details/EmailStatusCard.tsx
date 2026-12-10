import type { FC } from 'react';

import type { NotificationStatus } from '@api/generated/models/index.ts';
import { Badge } from '@shadcn/badge.tsx';
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@shadcn/card.tsx';

import { EMAIL_STATUS_BADGES } from '@constants/status.constants.ts';

interface EmailStatusCardProps {
  emailStatus: NotificationStatus | null;
}

export const EmailStatusCard: FC<EmailStatusCardProps> = ({ emailStatus }) => {
  const badge = EMAIL_STATUS_BADGES[emailStatus ?? 'queued'];

  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>Confirmation email</CardTitle>
        <CardAction>
          <Badge variant="outline" className={badge.tone}>
            {badge.label}
          </Badge>
        </CardAction>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">
          Sent in the background. If sending fails, it retries and your payment is unaffected.
        </p>
      </CardContent>
    </Card>
  );
};

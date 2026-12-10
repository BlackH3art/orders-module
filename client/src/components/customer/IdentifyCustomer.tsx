import { useState, type FC, type FormEvent } from 'react';
import { CircleAlert } from 'lucide-react';

import { Alert, AlertDescription, AlertTitle } from '@shadcn/alert.tsx';
import { Badge } from '@shadcn/badge.tsx';
import { Button } from '@shadcn/button.tsx';
import { Input } from '@shadcn/input.tsx';
import { Label } from '@shadcn/label.tsx';

import { BADGE_TONES } from '@constants/badge.constants.ts';
import { COUNTRY_LABELS } from '@constants/labels.constants.ts';
import { useCustomer } from '@hooks/useCustomer.ts';
import { useCustomerStore } from '@stores/customer.store.ts';

/** "Who's ordering?": there is no auth, the email identifies the customer. */
export const IdentifyCustomer: FC = () => {
  const { email, customer, isLoading, notFound, error } = useCustomer();
  const setEmail = useCustomerStore((state) => state.setEmail);
  const [draft, setDraft] = useState(email ?? '');
  const [editing, setEditing] = useState(false);

  const showForm = editing || customer === undefined;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setEmail(draft);
    setEditing(false);
  };

  if (!showForm) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm">
          <p className="flex items-center gap-2 font-medium">
            {customer.name}
            <Badge variant="outline" className={BADGE_TONES.success}>
              Customer found
            </Badge>
          </p>
          <p className="text-muted-foreground">
            {customer.email} · {COUNTRY_LABELS[customer.deliveryCountry]} ·{' '}
            {customer.orderCurrency}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
          Change
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <form onSubmit={handleSubmit} className="flex flex-col gap-2">
        <Label htmlFor="customer-email">Who's ordering?</Label>
        <div className="flex gap-2">
          <Input
            id="customer-email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@example.com"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          <Button type="submit" disabled={isLoading}>
            {isLoading ? 'Looking up…' : 'Continue'}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Enter your email to see prices in your currency.
        </p>
      </form>

      {notFound && (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>No customer uses this email</AlertTitle>
          <AlertDescription>Check the address and try again.</AlertDescription>
        </Alert>
      )}

      {error && !notFound && (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>Couldn't look up the customer</AlertTitle>
          <AlertDescription>Please try again in a moment.</AlertDescription>
        </Alert>
      )}
    </div>
  );
};

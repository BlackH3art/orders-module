import { useState, type FC, type FormEvent } from 'react';
import { Search } from 'lucide-react';

import type { PaymentStatus } from '@api/generated/models/index.ts';
import { Button } from '@shadcn/button.tsx';
import { Input } from '@shadcn/input.tsx';
import { Tabs, TabsList, TabsTrigger } from '@shadcn/tabs.tsx';

import { PAYMENT_STATUS_FILTERS } from '@constants/orders.constants.ts';


interface OrdersFiltersProps {
  email: string;
  paymentStatus: PaymentStatus | undefined;
  onEmailChange: (email: string) => void;
  onPaymentStatusChange: (paymentStatus: PaymentStatus | undefined) => void;
}

export const OrdersFilters: FC<OrdersFiltersProps> = ({
  email,
  paymentStatus,
  onEmailChange,
  onPaymentStatusChange,
}) => {
  const ALL = 'all';
  
  const [draft, setDraft] = useState(email);
  
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onEmailChange(draft.trim().toLowerCase());
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <form onSubmit={handleSubmit} className="flex w-full max-w-sm gap-2">
        <Input
          type="email"
          required
          aria-label="Customer email"
          placeholder="Customer email"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
        <Button type="submit" variant="outline">
          <Search />
          Search
        </Button>
      </form>

      <Tabs
        value={paymentStatus ?? ALL}
        onValueChange={(value: string) =>
          onPaymentStatusChange(value === ALL ? undefined : (value as PaymentStatus))
        }
      >
        <TabsList className="flex-wrap">
          {PAYMENT_STATUS_FILTERS.map((filter) => (
            <TabsTrigger key={filter.label} value={filter.value ?? ALL} className="px-3">
              {filter.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    </div>
  );
};

import type { FC } from 'react';

import { useCustomer } from '@hooks/useCustomer.ts';

/** Header line: who is ordering, in which country and currency. */
export const CustomerStatus: FC = () => {
  const { customer } = useCustomer();

  if (!customer) return null;

  return (
    <p className="hidden text-sm text-muted-foreground md:block">
      Ordering as <span className="text-foreground">{customer.email}</span> ·{' '}
      {customer.deliveryCountry} · {customer.orderCurrency}
    </p>
  );
};

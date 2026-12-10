import { useSearchParams } from 'react-router';

import type { PaymentStatus } from '@api/generated/models/index.ts';

import { useCustomerStore } from '@stores/customer.store.ts';
import { isPaymentStatus } from '@utils/status.utils.ts';

interface OrdersFilters {
  email: string;
  paymentStatus: PaymentStatus | undefined;
  page: number;
}

export const useOrdersFilters = () => {
  const [params, setParams] = useSearchParams();
  const customerEmail = useCustomerStore((state) => state.email);

  const paymentStatus = params.get('paymentStatus');
  const filters: OrdersFilters = {
    email: params.get('email') ?? customerEmail ?? '',
    paymentStatus: isPaymentStatus(paymentStatus) ? paymentStatus : undefined,
    page: Math.max(1, Number(params.get('page')) || 1),
  };

  const setFilters = (next: Partial<OrdersFilters>) => {
    const merged = { ...filters, page: 1, ...next };
    const query = new URLSearchParams();

    if (merged.email) query.set('email', merged.email);
    if (merged.paymentStatus) query.set('paymentStatus', merged.paymentStatus);
    if (merged.page > 1) query.set('page', String(merged.page));

    setParams(query);
  };

  return { filters, setFilters };
};

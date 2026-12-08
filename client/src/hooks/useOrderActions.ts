import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import {
  getGetOrderQueryKey,
  getListOrdersQueryKey,
} from '@api/generated/endpoints/orders/orders.ts';
import { usePayOrder } from '@api/generated/endpoints/payments/payments.ts';
import { useRefundOrder } from '@api/generated/endpoints/refunds/refunds.ts';
import type { Order, PaymentAttemptOutcome } from '@api/generated/models/index.ts';

import { formatMoney } from '@utils/money.utils.ts';
import { getApiError } from '@utils/api-error.utils.ts';

export const useOrderActions = (orderId: string) => {
  const queryClient = useQueryClient();

  const showOrder = (order: Order) => {
    queryClient.setQueryData(getGetOrderQueryKey(orderId), order);
    void queryClient.invalidateQueries({ queryKey: getListOrdersQueryKey() });
  };

  const handleError = (error: unknown) => {
    toast.error(getApiError(error)?.message ?? 'Something went wrong, please try again');
    void queryClient.invalidateQueries({ queryKey: getGetOrderQueryKey(orderId) });
  };

  const payment = usePayOrder({
    mutation: {
      onSuccess: ({ attempt, order }) => {
        showOrder(order);

        if (attempt.outcome === 'succeeded') {
          toast.success(`Payment of ${formatMoney(attempt.amountMinor, attempt.currency)} succeeded`);
        } else {
          toast.error('Payment failed. You can try again before the order expires.');
        }
      },
      onError: handleError,
    },
  });

  const refund = useRefundOrder({
    mutation: {
      onSuccess: ({ order }) => {
        showOrder(order);
        toast.success('Refund requested');
      },
      onError: handleError,
    },
  });

  const pay = (outcome: PaymentAttemptOutcome) => {
    payment.mutate({
      id: orderId,
      data: { outcome },
      headers: { 'Idempotency-Key': crypto.randomUUID() },
    });
  };

  const requestRefund = () => refund.mutate({ id: orderId });

  return {
    pay,
    requestRefund,
    isPending: payment.isPending || refund.isPending,
  };
};

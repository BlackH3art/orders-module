import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { generatePath, useNavigate } from 'react-router';
import { toast } from 'sonner';

import {
  getGetOrderQueryKey,
  getQuoteOrderQueryKey,
  useCreateOrder,
} from '@api/generated/endpoints/orders/orders.ts';
import { getListProductsQueryKey } from '@api/generated/endpoints/products/products.ts';
import type { OrderRequest } from '@api/generated/models/index.ts';

import { Paths } from '@router/paths.ts';
import { useCartStore } from '@stores/cart.store.ts';
import { getApiError } from '@utils/api-error.utils.ts';

/**
 * Places the order with one Idempotency-Key per checkout attempt: a double click or a
 * retry after a lost response returns the same order. On success the cart is cleared
 * and the customer lands on the order page.
 */
export const usePlaceOrder = () => {
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const clearCart = useCartStore((state) => state.clear);

  const mutation = useCreateOrder({
    mutation: {
      onSuccess: (order) => {
        queryClient.setQueryData(getGetOrderQueryKey(order.id), order);
        void queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
        setIdempotencyKey(crypto.randomUUID());
        clearCart();
        toast.success(`Order ${order.reference} placed`);
        void navigate(generatePath(Paths.OrderDetails, { id: order.id }));
      },
      onError: (error) => {
        // Stock or prices may have changed since the quote: refresh both.
        void queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
        void queryClient.invalidateQueries({ queryKey: getQuoteOrderQueryKey().slice(0, 2) });
        toast.error(getApiError(error)?.message ?? "Couldn't place the order");
      },
    },
  });

  const placeOrder = (request: OrderRequest) => {
    mutation.mutate({ data: request, headers: { 'Idempotency-Key': idempotencyKey } });
  };

  return { placeOrder, isPending: mutation.isPending, error: mutation.error };
};

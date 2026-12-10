import { keepPreviousData } from '@tanstack/react-query';

import { useQuoteOrder } from '@api/generated/endpoints/orders/orders.ts';

import { QUOTE_DEBOUNCE_MS } from '@constants/cart.constants.ts';
import { useCartStore } from '@stores/cart.store.ts';
import { useCustomer } from './useCustomer.ts';
import { useDebouncedValue } from './useDebouncedValue.ts';

export const useCartQuote = (couponCode?: string) => {
  const { email, customer } = useCustomer();
  const items = useCartStore((state) => state.items);
  const debouncedItems = useDebouncedValue(items, QUOTE_DEBOUNCE_MS);

  return useQuoteOrder(
    { email: email ?? '', items: debouncedItems, couponCode },
    {
      query: {
        enabled: customer !== undefined && debouncedItems.length > 0,
        placeholderData: keepPreviousData,
      },
    },
  );
};

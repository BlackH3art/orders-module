import { useLookupCustomer } from '@api/generated/endpoints/customers/customers.ts';
import { ErrorCode } from '@api/generated/models/index.ts';

import { useCustomerStore } from '@stores/customer.store.ts';
import { hasErrorCode } from '@utils/api-error.utils.ts';

export const useCustomer = () => {
  const email = useCustomerStore((state) => state.email);
  const lookup = useLookupCustomer(
    { email: email ?? '' },
    { query: { enabled: email !== null, staleTime: 5 * 60_000 } },
  );

  return {
    email,
    customer: lookup.data,
    isLoading: lookup.isLoading,
    notFound: hasErrorCode(lookup.error, ErrorCode.CUSTOMER_NOT_FOUND),
    error: lookup.error,
  };
};

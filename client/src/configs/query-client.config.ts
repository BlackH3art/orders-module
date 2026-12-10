import type { QueryClientConfig } from '@tanstack/react-query';

import { isClientError } from '@utils/api-error.utils.ts';

export const queryClientConfig: QueryClientConfig = {
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (failureCount, error) => !isClientError(error) && failureCount < 1,
    },
    mutations: {
      retry: false,
    },
  },
};

import { QueryClient } from '@tanstack/react-query';

import { queryClientConfig } from '@configs/query-client.config.ts';

export const queryClient = new QueryClient(queryClientConfig);

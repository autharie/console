import { QueryClient } from '@tanstack/react-query'

import { isApiError } from './api-error'

const MAX_RETRIES = 1

const retryUnlessClientError = (failureCount: number, error: unknown) =>
  !(isApiError(error) && error.status >= 400 && error.status < 500) && failureCount < MAX_RETRIES

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: retryUnlessClientError, staleTime: 30_000 },
    mutations: { retry: false },
  },
})

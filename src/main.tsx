import { StrictMode } from 'react'
import ReactDOM from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from '@tanstack/react-router'
import { router } from './router'
import './index.css'
import { ThemeProvider } from './components/theme-provider'
import { THEME_STORAGE_KEY } from './store/session'
import { isApiError } from './api/api-error'

const MAX_RETRIES = 1

const retryUnlessClientError = (failureCount: number, error: unknown) =>
  !(isApiError(error) && error.status >= 400 && error.status < 500) && failureCount < MAX_RETRIES

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: retryUnlessClientError, staleTime: 30_000 },
    mutations: { retry: false },
  },
})

ReactDOM.createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme='system' storageKey={THEME_STORAGE_KEY}>
        <RouterProvider router={router} />
      </ThemeProvider>
    </QueryClientProvider>
  </StrictMode>
)

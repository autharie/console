import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Schemas } from '@/api/api.client'
import { billingDb } from './mock/billing.db'
import { respond } from './mock/respond'

export const billingKeys = {
  account: ['billing', 'account'] as const,
  statements: ['billing', 'statements'] as const,
  estimate: ['billing', 'estimate'] as const,
}

export const useGetBillingAccount = () =>
  useQuery({ queryKey: billingKeys.account, queryFn: () => respond(billingDb.account) })

export const useGetStatements = () =>
  useQuery({ queryKey: billingKeys.statements, queryFn: () => respond(billingDb.statements) })

export const useGetEstimate = () =>
  useQuery({ queryKey: billingKeys.estimate, queryFn: () => respond(billingDb.estimate) })

export const usePutBillingAccount = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (request: Partial<Schemas.BillingAccountResponse>) => {
      billingDb.account = { ...billingDb.account, ...request }
      return respond(billingDb.account)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: billingKeys.account }),
  })
}

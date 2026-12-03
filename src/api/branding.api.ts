import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import type { LoginSettings } from '@/domain/branding/types'

import * as db from './mock/branding.db'

export const brandingKeys = {
  login: ['branding', 'login'] as const,
  domains: ['branding', 'domains'] as const,
}

export const useLoginSettings = () =>
  useQuery({ queryKey: brandingKeys.login, queryFn: db.getLogin })

export const useDomains = () =>
  useQuery({ queryKey: brandingKeys.domains, queryFn: db.listDomains })

export const useSaveLogin = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (settings: LoginSettings) => db.saveLogin(settings),
    onSuccess: () => client.invalidateQueries({ queryKey: brandingKeys.login }),
  })
}

export const useAddDomain = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: db.addDomain,
    onSuccess: () => client.invalidateQueries({ queryKey: brandingKeys.domains }),
  })
}

export const useVerifyDomain = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: db.verifyDomain,
    onSuccess: () => client.invalidateQueries({ queryKey: brandingKeys.domains }),
  })
}

export const useRemoveDomain = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: db.removeDomain,
    onSuccess: () => client.invalidateQueries({ queryKey: brandingKeys.domains }),
  })
}

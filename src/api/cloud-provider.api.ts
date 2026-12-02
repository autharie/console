import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Schemas } from '@/api/api.client'
import { cloudProvidersDb } from './mock/cloud-providers.db'
import { nextId, respond } from './mock/respond'

export const cloudProviderKeys = {
  credentials: ['cloud-providers', 'credentials'] as const,
  offers: ['cloud-providers', 'offers'] as const,
}

export const useGetCredentials = () =>
  useQuery({
    queryKey: cloudProviderKeys.credentials,
    queryFn: () => respond(cloudProvidersDb.credentials),
  })

export const useGetProviderOffers = () =>
  useQuery({
    queryKey: cloudProviderKeys.offers,
    queryFn: () => respond(cloudProvidersDb.offers),
  })

export const useRegisterCredential = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (request: Schemas.RegisterCloudCredentialRequest) => {
      const credential: Schemas.CloudCredentialResponse = {
        id: nextId('cred', cloudProvidersDb.credentials),
        label: request.label,
        provider: request.provider,
        created_at: new Date().toISOString(),
        scope_checked_at: new Date().toISOString(),
      }
      cloudProvidersDb.credentials = [...cloudProvidersDb.credentials, credential]
      return respond(credential)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: cloudProviderKeys.credentials }),
  })
}

export const useDeleteCredential = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (credentialId: string) => {
      cloudProvidersDb.credentials = cloudProvidersDb.credentials.filter(
        (entry) => entry.id !== credentialId
      )
      return respond(null)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: cloudProviderKeys.credentials }),
  })
}

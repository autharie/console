import { useMutation, useQuery } from '@tanstack/react-query'
import type { Schemas } from '@/api/api.client'
import { platformKeys, useRefreshPlatform } from './platform.api'
import {
  applyMoveRelease,
  applyPublishRelease,
  applyWidenRollout,
  platformDb,
} from './mock/platform.db'
import { respond } from './mock/respond'

type Kind = Schemas.DeploymentKind

export const releaseKeys = {
  of: (kind: Kind) => [...platformKeys.all, 'releases', kind] as const,
}

export const useGetPlatformReleases = (kind: Kind) =>
  useQuery({ queryKey: releaseKeys.of(kind), queryFn: () => respond(platformDb.releases[kind]) })

export const useMoveRelease = () => {
  const refresh = useRefreshPlatform()

  return useMutation({
    mutationFn: async (request: { kind: Kind; version: string; status: Schemas.ReleaseStatus }) => {
      applyMoveRelease(request.kind, request.version, request.status)
      return respond(null)
    },
    onSuccess: refresh,
  })
}

export const useWidenRollout = () => {
  const refresh = useRefreshPlatform()

  return useMutation({
    mutationFn: async (request: { kind: Kind; version: string }) => {
      applyWidenRollout(request.kind, request.version)
      return respond(null)
    },
    onSuccess: refresh,
  })
}

export const usePublishRelease = () => {
  const refresh = useRefreshPlatform()

  return useMutation({
    mutationFn: async (request: { kind: Kind; release: Schemas.PublishReleaseRequest }) => {
      applyPublishRelease(request.kind, request.release)
      return respond(null)
    },
    onSuccess: refresh,
  })
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useParams } from '@tanstack/react-router'

import { parsePortalImages, toPortalImage } from '@/domain/auth-pages/adapters/portal-image'
import type { Schemas } from '@/api/api.client'

import { createApi, request } from './http'

export const portalImageKeys = {
  all: ['portal-images'] as const,
  list: (orgId: string, deploymentId: string) => ['portal-images', orgId, deploymentId] as const,
}

const IMAGES_PATH = '/organisations/{organisation_id}/deployments/{deployment_id}/portal-images'
const IMAGE_PATH = `${IMAGES_PATH}/{image_id}`

type Scope = { orgId: string; deploymentId: string }

const useScope = (): Scope => {
  const params = useParams({ strict: false })
  return { orgId: params.orgId ?? '', deploymentId: params.deploymentId ?? '' }
}

const pathOf = ({ orgId, deploymentId }: Scope) => ({
  organisation_id: orgId,
  deployment_id: deploymentId,
})

export const usePortalImages = () => {
  const scope = useScope()
  return useQuery({
    queryKey: portalImageKeys.list(scope.orgId, scope.deploymentId),
    enabled: scope.orgId !== '' && scope.deploymentId !== '',
    queryFn: async ({ signal }) =>
      parsePortalImages(await createApi(signal).get(IMAGES_PATH, { path: pathOf(scope) })),
  })
}

export const useUploadPortalImage = () => {
  const client = useQueryClient()
  const scope = useScope()
  return useMutation({
    mutationFn: async (file: File) =>
      toPortalImage(
        await request<Schemas.PortalImage>('post', IMAGES_PATH, {
          path: pathOf(scope),
          body: file,
        })
      ),
    onSuccess: () =>
      client.invalidateQueries({ queryKey: portalImageKeys.list(scope.orgId, scope.deploymentId) }),
  })
}

export const useDeletePortalImage = () => {
  const client = useQueryClient()
  const scope = useScope()
  return useMutation({
    mutationFn: async (imageId: string) => {
      await createApi().delete(IMAGE_PATH, { path: { ...pathOf(scope), image_id: imageId } })
    },
    onSuccess: () =>
      client.invalidateQueries({ queryKey: portalImageKeys.list(scope.orgId, scope.deploymentId) }),
  })
}

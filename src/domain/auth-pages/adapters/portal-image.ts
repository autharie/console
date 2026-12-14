import type { Schemas } from '@/api/api.client'

export const MAX_PORTAL_IMAGES = 50

export type PortalImage = {
  id: string
  url: string
  contentType: Schemas.PortalImage['content_type']
  sizeBytes: number
  createdAt: string
}

export const toPortalImage = (image: Schemas.PortalImage): PortalImage => ({
  id: image.id,
  url: image.url,
  contentType: image.content_type,
  sizeBytes: image.size_bytes,
  createdAt: image.created_at,
})

export const parsePortalImages = (response: Schemas.PortalImagesResponse): PortalImage[] =>
  response.data.map(toPortalImage)

export const libraryIsFull = (count: number): boolean => count >= MAX_PORTAL_IMAGES

export const LIBRARY_FULL_REASON = `The library holds ${MAX_PORTAL_IMAGES} images. Delete one to upload another.`

export const imageInUse = (image: Pick<PortalImage, 'url'>, source: string | undefined): boolean =>
  source !== undefined && source !== '' && image.url === source

export const DELETE_IMAGE_BODY = 'Pages that use it will show a broken image.'
